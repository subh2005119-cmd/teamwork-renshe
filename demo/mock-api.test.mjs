import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { after, before, test } from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import ts from 'typescript';

// Compile in memory so the checks use the middleware that Vite actually loads.
const [source, identitySource] = await Promise.all([
  readFile(new URL('./mock-api.ts', import.meta.url), 'utf8'),
  readFile(new URL('./identity.ts', import.meta.url), 'utf8'),
]);
const compile = (text) =>
  ts.transpileModule(text, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
const moduleUrl = (text) =>
  `data:text/javascript;base64,${Buffer.from(text).toString('base64')}`;
const identityUrl = moduleUrl(compile(identitySource));
const compiled = compile(source).replace(
  /(['"])\.\/identity\1/g,
  JSON.stringify(identityUrl),
);
const { createDemoMiddleware, DEMO_EMAIL, DEMO_TOKEN } = await import(
  moduleUrl(compiled)
);

const middleware = createDemoMiddleware();
let fallthroughCount = 0;
const server = createServer((request, response) => {
  middleware(request, response, () => {
    fallthroughCount += 1;
    response.writeHead(418);
    response.end('non-api');
  });
});
let base;
const authorization = { Authorization: `Bearer ${DEMO_TOKEN}` };

before(async () => {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

function request(path, body, headers = authorization) {
  return fetch(`${base}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      ...headers,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

async function createConversation(id, dialogId = 'demo-social-assistant') {
  const response = await request('/v1/conversation/set', {
    conversation_id: id,
    dialog_id: dialogId,
    is_new: true,
    name: '本地功能验收',
  });
  const payload = await response.json();
  assert.equal(payload.code, 0);
  return payload.data;
}

function events(text) {
  return text
    .split('\n\n')
    .filter(Boolean)
    .map((event) => {
      assert.ok(event.startsWith('data: '));
      return JSON.parse(event.slice(6));
    });
}

test('login accepts only the explicit local demo identity and returns the frontend auth contract', async () => {
  const rejected = await request(
    '/v1/user/login',
    { email: 'real@example.com', password: 'not-a-real-secret' },
    {},
  );
  const rejectedPayload = await rejected.json();
  assert.notEqual(rejectedPayload.code, 0);
  assert.match(rejectedPayload.message, /演示账号/);
  assert.equal(rejected.headers.get('Authorization'), null);

  const response = await request(
    '/v1/user/login',
    { email: DEMO_EMAIL, password: 'demo-rsa-placeholder' },
    {},
  );
  const payload = await response.json();
  assert.equal(payload.code, 0);
  assert.equal(response.headers.get('Authorization'), `Bearer ${DEMO_TOKEN}`);
  assert.equal(payload.data.access_token, DEMO_TOKEN);
  assert.equal(payload.data.system_role, 'admin');
  assert.equal(payload.data.is_superuser, false);
});

test('API requests never fall through, and unrelated frontend resources do', async () => {
  const countBefore = fallthroughCount;
  for (const path of ['/v1/unknown', '/api/v1/unknown']) {
    const response = await request(path);
    assert.equal(response.status, 404);
    const payload = await response.json();
    assert.equal(payload.code, 501);
    assert.match(payload.message, /本地演示/);
  }
  const denied = await request('/v1/user/info', undefined, {});
  assert.equal(denied.status, 403);
  assert.equal(fallthroughCount, countBefore);
  const resource = await request('/src/main.tsx');
  assert.equal(resource.status, 418);
  assert.equal(fallthroughCount, countBefore + 1);
});

test('assistant, dataset, document, file and profile routes return the real page shapes', async () => {
  const dialogPayload = await (await request('/v1/dialog/next', {})).json();
  assert.equal(dialogPayload.data.total, 3);
  const dialogId = dialogPayload.data.dialogs[0].id;
  const dialog = await (
    await request(`/v1/dialog/get?dialogId=${dialogId}`)
  ).json();
  assert.match(dialog.data.prompt_config.prologue, /本地演示/);
  assert.equal(dialog.data.prompt_config.tts, false);
  const tenant = await (await request('/v1/user/tenant_info')).json();
  assert.ok(tenant.data.llm_id && tenant.data.embd_id);
  const profile = await (await request('/v1/user/info')).json();
  assert.equal(profile.data.email, DEMO_EMAIL);
  const kbs = await (await request('/v1/kb/list', {})).json();
  assert.equal(kbs.data.total, 2);
  const docs = await (
    await request(`/v1/document/list?kb_id=${kbs.data.kbs[0].id}`, {})
  ).json();
  assert.equal(docs.data.total, 2);
  assert.ok(
    docs.data.docs.every((doc) => doc.progress === 1 && doc.run === '3'),
  );
  const files = await (await request('/v1/file/list')).json();
  assert.equal(files.data.total, 4);
  assert.equal(files.data.parent_folder.type, 'folder');
  assert.ok(files.data.files.every((file) => Array.isArray(file.kbs_info)));
  const search = await (
    await request('/v1/kb/list?keywords=不会匹配的词', {})
  ).json();
  assert.deepEqual(search.data, { kbs: [], total: 0 });
});

test('a streamed answer ends with follow-up options and saves a continuous second question', async () => {
  const conversation = await createConversation('demo-test-follow-up');
  // The temporary frontend prologue uses the conversation ID. A different ID
  // would append a duplicate prologue when the real hook hydrates history.
  assert.equal(conversation.message.length, 1);
  assert.equal(conversation.message[0].role, 'assistant');
  assert.equal(conversation.message[0].id, conversation.id);
  const firstQuestion = {
    id: 'first-turn',
    role: 'user',
    content: '社保业务办理前要准备什么？',
  };
  const response = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [...conversation.message, firstQuestion],
  });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Content-Type'), /^text\/event-stream/);
  const frames = events(await response.text());
  const answerFrames = frames.filter((frame) => typeof frame.data === 'object');
  assert.ok(answerFrames.length > 2);
  assert.equal(frames.at(-1).data, true);
  const finalFrame = answerFrames.at(-1).data;
  assert.equal(finalFrame.answer, '');
  assert.equal(finalFrame.final, true);
  assert.equal(finalFrame.id, firstQuestion.id);
  assert.equal(finalFrame.follow_up_options.length, 3);
  assert.match(
    answerFrames.map((frame) => frame.data.answer).join(''),
    /本地演示回答/,
  );
  assert.match(answerFrames.map((frame) => frame.data.answer).join(''), /材料/);

  const stored = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  const assistant = stored.data.message.at(-1);
  assert.equal(stored.data.message.length, 3);
  assert.deepEqual(
    stored.data.message.map(({ id, role }) => ({ id, role })),
    [
      { id: conversation.id, role: 'assistant' },
      { id: firstQuestion.id, role: 'user' },
      { id: firstQuestion.id, role: 'assistant' },
    ],
  );
  assert.equal(assistant.final, true);
  assert.deepEqual(assistant.follow_up_options, finalFrame.follow_up_options);
  // The real client removes final/follow_up_options before sending history.
  const sanitized = stored.data.message.map(({ id, role, content }) => ({
    id,
    role,
    content,
  }));
  const option = finalFrame.follow_up_options[1];
  const second = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [
      ...sanitized,
      { id: 'second-turn', role: 'user', content: option.question },
    ],
  });
  const secondFrames = events(await second.text());
  assert.equal(secondFrames.at(-2).data.final, true);
  const continued = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  assert.equal(continued.data.message.length, stored.data.message.length + 2);
  assert.equal(continued.data.message.at(-2).content, option.question);
  assert.match(continued.data.message.at(-1).content, /咨询顺序/);
  assert.deepEqual(
    continued.data.message[2].follow_up_options,
    finalFrame.follow_up_options,
  );
  const listed = await (
    await request('/v1/conversation/list?dialog_id=demo-social-assistant')
  ).json();
  assert.ok(listed.data.some((item) => item.id === conversation.id));
});

test('flexible-employment pension questions stay in the social-insurance topic', async () => {
  const conversation = await createConversation('demo-test-flexible-pension');
  const response = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [
      ...conversation.message,
      {
        id: 'pension-turn',
        role: 'user',
        content: '灵活就业养老保险怎么选档缴费？',
      },
    ],
  });
  const frames = events(await response.text());
  const answerFrames = frames.filter((frame) => typeof frame.data === 'object');
  const answer = answerFrames.map((frame) => frame.data.answer).join('');
  assert.match(answer, /社保相关服务/);
  assert.doesNotMatch(answer, /就业相关服务/);
  assert.ok(
    answerFrames
      .at(-1)
      .data.follow_up_options.every((option) =>
        option.id.startsWith('social-'),
      ),
  );
  const stored = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  assert.equal(
    stored.data.message.filter(
      (message) => message.content === conversation.message[0].content,
    ).length,
    1,
  );
  assert.equal(stored.data.message[0].id, conversation.id);
  assert.equal(stored.data.message.at(-1).id, 'pension-turn');
});

test('simulated failure returns HTTP 503 without persisting a fake completed answer, then a retry works', async () => {
  const conversation = await createConversation('demo-test-failure');
  const response = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [
      ...conversation.message,
      { id: 'failed-turn', role: 'user', content: '请模拟失败' },
    ],
  });
  assert.equal(response.status, 503);
  const failure = await response.json();
  assert.equal(failure.code, 503);
  assert.match(failure.message, /主动触发/);
  const history = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  assert.equal(history.data.message.length, 1);
  const retried = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [
      ...history.data.message,
      { id: 'recovered-turn', role: 'user', content: '社保办理流程' },
    ],
  });
  assert.equal(retried.status, 200);
  assert.equal(events(await retried.text()).at(-2).data.final, true);
});

test('closing a stream stops its timer and leaves the stored answer incomplete', async () => {
  const conversation = await createConversation('demo-test-cancel');
  const response = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [
      ...conversation.message,
      { id: 'cancelled-turn', role: 'user', content: '医保业务需要准备什么？' },
    ],
  });
  const reader = response.body.getReader();
  const first = await reader.read();
  assert.ok(!first.done && first.value.length > 0);
  await reader.cancel();
  await wait(160);
  const beforeWait = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  const assistant = beforeWait.data.message.at(-1);
  assert.equal(assistant.final, false);
  assert.equal(assistant.follow_up_options, undefined);
  await wait(250);
  const afterWait = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  assert.equal(afterWait.data.message.at(-1).content, assistant.content);
});

test('unsupported upload and document operations return clear local demo errors', async () => {
  const multipart = await fetch(`${base}/v1/document/upload`, {
    method: 'POST',
    headers: {
      ...authorization,
      'Content-Type': 'multipart/form-data; boundary=demo',
    },
    body: '--demo--',
  });
  const uploadPayload = await multipart.json();
  assert.equal(uploadPayload.code, 501);
  assert.match(uploadPayload.message, /本地演示未提供上传/);
  const download = await request('/v1/document/get/demo-social-guide');
  assert.equal(download.status, 501);
  assert.match((await download.json()).message, /没有真实文档/);
  const mutation = await request('/v1/kb/create', {
    name: '不会创建真实知识库',
  });
  assert.notEqual((await mutation.json()).code, 0);
});

test('thumb feedback clearly reports that the local demo did not save feedback', async () => {
  const conversation = await createConversation('demo-test-feedback');
  const before = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  for (const thumbup of [true, false]) {
    const response = await request('/v1/conversation/thumbup', {
      conversation_id: conversation.id,
      message_id: conversation.message[0].id,
      thumbup,
    });
    const payload = await response.json();
    assert.equal(payload.code, 501);
    assert.equal(payload.message, '本地演示未提供赞踩反馈，未保存任何数据');
    assert.equal(payload.data, null);
  }
  const after = await (
    await request(`/v1/conversation/get?conversationId=${conversation.id}`)
  ).json();
  assert.deepEqual(after, before);
});

test('profile edits persist only supported local fields and reject credentials or avatars', async () => {
  const saved = await request('/v1/user/setting', {
    nickname: '验收用演示昵称',
    timezone: 'Asia/Shanghai',
  });
  assert.equal((await saved.json()).code, 0);
  const profile = await (await request('/v1/user/info')).json();
  assert.equal(profile.data.nickname, '验收用演示昵称');
  assert.equal(profile.data.email, DEMO_EMAIL);
  for (const body of [
    { new_password: 'demo-placeholder' },
    { avatar: 'https://example.com/avatar.png' },
  ]) {
    const rejected = await (await request('/v1/user/setting', body)).json();
    assert.equal(rejected.code, 501);
    assert.match(rejected.message, /仅支持修改昵称和时区/);
  }
});

test('business categories expose selectable local types and unsupported business writes stay local', async () => {
  const countBefore = fallthroughCount;
  const response = await request(
    '/v1/business/categories?include_disabled=false',
  );
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.code, 0);
  assert.deepEqual(
    payload.data.map(({ code, name }) => ({ code, name })),
    [
      { code: 'social_security', name: '社保' },
      { code: 'medical', name: '医保' },
      { code: 'employment', name: '就业' },
    ],
  );
  assert.ok(payload.data.every((item) => item.id && item.enabled));
  assert.ok(payload.data.every((item) => Number.isInteger(item.sort_order)));
  assert.ok(payload.data.every((item) => item.daily_quota === 0));
  const rejected = await request('/v1/business/categories', { name: '不保存' });
  assert.equal((await rejected.json()).code, 501);
  const stats = await request('/v1/business/stats/overview');
  assert.equal((await stats.json()).code, 501);
  assert.equal(fallthroughCount, countBefore);
});

test('business type filtering combines with keywords and pagination before counting results', async () => {
  const social = await (
    await request('/v1/dialog/next', { business_types: ['social_security'] })
  ).json();
  assert.equal(social.data.total, 1);
  assert.equal(social.data.dialogs[0].id, 'demo-social-assistant');
  assert.equal(social.data.dialogs[0].business_type_name, '社保');

  const page = await (
    await request('/v1/dialog/next?page=2&page_size=1', {
      business_types: ['social_security', 'employment'],
    })
  ).json();
  assert.equal(page.data.total, 2);
  assert.deepEqual(
    page.data.dialogs.map((item) => item.id),
    ['demo-job-assistant'],
  );
  const searched = await (
    await request('/v1/dialog/next?keywords=就业', {
      business_types: ['social_security', 'employment'],
    })
  ).json();
  assert.equal(searched.data.total, 1);
  assert.equal(searched.data.dialogs[0].business_type, 'employment');
  for (const businessType of ['unknown', '__uncategorized__']) {
    const empty = await (
      await request('/v1/dialog/next', { business_types: [businessType] })
    ).json();
    assert.deepEqual(empty.data, { dialogs: [], total: 0 });
  }
});

test('creating and renaming a classified assistant preserves the local chat contract', async () => {
  const countBefore = fallthroughCount;
  const rejected = await (
    await request('/v1/dialog/set', {
      name: '无效业务',
      business_type: 'not-a-category',
    })
  ).json();
  assert.notEqual(rejected.code, 0);

  const created = await (
    await request('/v1/dialog/set', {
      name: '演示办事人',
      id_card_number: '000000000000000000',
      business_type: 'employment',
      prompt_config: { prologue: '来自创建表单的默认提示', tts: true },
    })
  ).json();
  assert.equal(created.code, 0);
  assert.ok(created.data.id);
  assert.equal(created.data.name, '演示办事人');
  assert.equal(created.data.id_card_number, '000000000000000000');
  assert.equal(created.data.business_type, 'employment');
  assert.equal(created.data.business_type_name, '就业');
  assert.equal(created.data.prompt_config.tts, false);
  assert.match(created.data.prompt_config.prologue, /本地演示/);

  const filtered = await (
    await request('/v1/dialog/next?keywords=演示办事人', {
      business_types: ['employment'],
    })
  ).json();
  assert.equal(filtered.data.total, 1);
  assert.equal(filtered.data.dialogs[0].id, created.data.id);
  const conversation = await createConversation(
    'demo-created-assistant',
    created.data.id,
  );
  assert.equal(
    conversation.message[0].content,
    created.data.prompt_config.prologue,
  );
  const answer = await request('/v1/conversation/completion', {
    conversation_id: conversation.id,
    messages: [
      ...conversation.message,
      { id: 'created-assistant-turn', role: 'user', content: '请介绍服务内容' },
    ],
  });
  const answerText = events(await answer.text())
    .filter((frame) => typeof frame.data === 'object')
    .map((frame) => frame.data.answer)
    .join('');
  assert.match(answerText, /就业相关服务/);

  const renamed = await (
    await request('/v1/dialog/set', {
      dialog_id: created.data.id,
      name: '更名后的演示办事人',
      business_type: 'medical',
    })
  ).json();
  assert.equal(renamed.code, 0);
  const stored = await (
    await request(`/v1/dialog/get?dialogId=${created.data.id}`)
  ).json();
  assert.equal(stored.data.name, '更名后的演示办事人');
  assert.equal(stored.data.business_type_name, '医保');
  assert.equal(stored.data.id_card_number, '000000000000000000');
  assert.equal(fallthroughCount, countBefore);
});
