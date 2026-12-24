import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { DEMO_EMAIL, DEMO_TOKEN } from './identity';

export { DEMO_EMAIL, DEMO_TOKEN } from './identity';

const DEMO_USER_ID = 'demo-renshe-user';
const DEMO_TENANT_ID = 'demo-renshe-tenant';
const date = '2026-12-07 09:00:00';
const timestamp = Date.parse('2026-12-07T09:00:00+08:00');
const dates = {
  create_date: date,
  create_time: timestamp,
  update_date: date,
  update_time: timestamp,
};
const reference = { chunks: [], doc_aggs: [], total: 0 };
const businessCategories = [
  { code: 'social_security', name: '社保' },
  { code: 'medical', name: '医保' },
  { code: 'employment', name: '就业' },
].map((category, index) => ({
  ...dates,
  ...category,
  id: `demo-business-${category.code}`,
  sort_order: index + 1,
  enabled: true,
  daily_quota: 0,
  remark: `${category.name}业务的本地演示分类`,
}));

type FollowUp = { id: string; label: string; question: string };
type DemoMessage = {
  id: string;
  role: 'assistant' | 'user';
  content: string;
  final?: boolean;
  follow_up_options?: FollowUp[];
};
type DemoConversation = typeof dates & {
  id: string;
  dialog_id: string;
  name: string;
  avatar: string;
  message: DemoMessage[];
  reference: (typeof reference)[];
};
type Payload = Record<string, unknown>;

const followUps: Record<string, FollowUp[]> = {
  social: [
    {
      id: 'social-materials',
      label: '办理要准备什么？',
      question: '社保业务办理前，需要先确认哪些条件、准备哪些材料？',
    },
    {
      id: 'social-process',
      label: '看看办理步骤',
      question: '请用步骤说明社保业务的咨询和办理流程。',
    },
    {
      id: 'social-channel',
      label: '去哪里咨询办理？',
      question: '我可以通过哪些官方渠道咨询和办理社保业务？',
    },
  ],
  medical: [
    {
      id: 'medical-materials',
      label: '医保办理材料',
      question: '咨询医保业务时，需要先准备哪些个人信息和材料？',
    },
    {
      id: 'medical-place',
      label: '异地业务怎么咨询？',
      question: '如果我在异地，需要向哪个医保经办机构确认办理要求？',
    },
    {
      id: 'medical-process',
      label: '看看办理步骤',
      question: '请用步骤列出医保业务的咨询办理流程。',
    },
  ],
  job: [
    {
      id: 'job-materials',
      label: '就业登记准备什么？',
      question: '咨询就业登记前，需要准备哪些信息和材料？',
    },
    {
      id: 'job-training',
      label: '了解培训服务',
      question: '我想了解职业培训服务，应该如何向当地经办机构咨询？',
    },
    {
      id: 'job-channel',
      label: '查找官方服务渠道',
      question: '如何查找当地公共就业服务机构的官方联系方式？',
    },
  ],
};

function topicFor(question: string, dialogId: string) {
  if (/医保|医疗|异地/.test(question)) return 'medical';
  if (/社保|养老|参保|社会保险/.test(question)) return 'social';
  if (/就业|失业|培训|求职/.test(question)) return 'job';
  if (dialogId.includes('medical')) return 'medical';
  if (dialogId.includes('job')) return 'job';
  return 'social';
}

function makeAnswer(question: string, topic: string) {
  const business =
    { social: '社保', medical: '医保', job: '就业' }[topic] || '人社';
  const prefix =
    '**本地演示回答**：以下为预设交互示例，不构成政策依据；实际条件、材料和流程请向当地经办机构确认。\n\n';
  if (/表格/.test(question)) {
    return `${prefix}| 咨询事项 | 待确认条件 | 需向经办机构确认的材料 |\n| --- | --- | --- |\n| ${business}业务 | 参保地、业务类型及申请人情况 | 身份证明、业务申请材料及是否支持电子证照 |\n| 办理渠道 | 是否支持线上或代办 | 官方办理入口、地址和预约要求 |\n\n这是演示表格，没有调用真实模型或政策知识库。`;
  }
  if (/材料|准备/.test(question)) {
    return `${prefix}关于${business}业务的材料，可以先准备一份**咨询清单**：\n\n1. 说明拟办理的业务、参保地或服务地。\n2. 向官方经办机构核实本人适用的条件。\n3. 请工作人员确认材料名称、原件或复印件、电子证照要求。\n4. 记录办理入口、办理地点和咨询联系方式。\n\n下方的“猜你想问”可以继续发送后续问题。材料清单须以实际办事指南为准。`;
  }
  if (/步骤|流程|怎么.*办/.test(question)) {
    return `${prefix}${business}业务可以按以下咨询顺序进行：\n\n1. **确认事项**：明确业务类型、办理地区和个人情况。\n2. **核对指南**：从当地政府或经办机构官网查阅最新指南。\n3. **确认材料**：核实材料清单、受理方式和预约要求。\n4. **按官方入口办理**：提交后通过官方渠道查看进度。\n\n这段回答用于测试消息、表格和后续提问的交互；尚未接入真实政策检索。`;
  }
  if (/渠道|哪里|机构|联系/.test(question)) {
    return `${prefix}咨询${business}业务时，可以从**当地政府门户网站、主管部门官网或官方政务服务平台**查找办事指南和经办机构信息。\n\n请核对网站归属、业务办理地区、受理事项和最新联系方式；不要依据此演示确定具体窗口地址或办理标准。\n\n你可以点击下方选项继续了解办理步骤或咨询材料。`;
  }
  return `${prefix}你正在咨询**${business}相关服务**。我们可以继续按“办理条件 → 所需材料 → 办理流程 → 官方渠道”的顺序梳理咨询内容。\n\n请先明确你要办理的具体事项和所在地区，再向当地经办机构核实适用要求。\n\n你可以点击下方“猜你想问”，体验连续提问；也可以自行输入问题、停止生成，或在侧栏切换咨询记录。`;
}

function makeDialogs() {
  return [
    [
      'social',
      'social_security',
      '社保政策咨询助手',
      '社保参保、养老和办事材料的交互演示',
    ],
    [
      'medical',
      'medical',
      '医保便民服务助手',
      '医保业务咨询与办理流程的交互演示',
    ],
    [
      'job',
      'employment',
      '就业服务咨询助手',
      '就业登记、职业培训服务的交互演示',
    ],
  ].map(([topic, business_type, name, description]) => ({
    ...dates,
    id: `demo-${topic}-assistant`,
    dialog_id: `demo-${topic}-assistant`,
    name,
    id_card_number: '',
    business_type,
    business_type_name:
      businessCategories.find((item) => item.code === business_type)?.name ||
      '',
    description: `${description}（本地模拟数据）`,
    icon: '',
    avatar: '',
    tenant_id: DEMO_TENANT_ID,
    kb_ids: ['demo-policy-kb'],
    kb_names: ['人社政策咨询示例库'],
    language: 'Chinese',
    llm_id: 'demo-only-preset-model',
    llm_setting: { temperature: 0.2, top_p: 0.8 },
    llm_setting_type: 'Precise',
    prompt_type: 'simple',
    prompt_config: {
      prologue: `你好，我是${name}。这是本地演示环境，回答为预设示例。请发送一个问题，体验回答后的“猜你想问”。`,
      system: '本地演示，不连接真实模型。',
      parameters: [],
      empty_response: '本地演示没有真实检索结果。',
      quote: false,
      keyword: false,
      refine_multiturn: false,
      use_kg: false,
      tts: false,
    },
    status: '1',
    vector_similarity_weight: 0.3,
    similarity_threshold: 0.2,
    top_k: 4,
    top_n: 4,
    meta_data_filter: { method: 'disabled', manual: [] },
  }));
}

function makeKnowledgeBases() {
  return [
    [
      'demo-policy-kb',
      '人社政策咨询示例库',
      '社保、医保、就业咨询页面的本地样例。',
    ],
    [
      'demo-materials-kb',
      '办事材料与流程示例库',
      '用于预览知识库卡片和文档列表；不包含真实政策文件。',
    ],
  ].map(([id, name, description]) => ({
    ...dates,
    id,
    name,
    description,
    avatar: '',
    created_by: DEMO_USER_ID,
    tenant_id: DEMO_TENANT_ID,
    nickname: '本地演示管理员',
    doc_num: 2,
    chunk_num: 6,
    token_num: 1200,
    size: 8192,
    parser_id: 'naive',
    parser_config: {
      chunk_token_num: 512,
      delimiter: '\n',
      raptor: { use_raptor: false },
      graphrag: { use_graphrag: false },
      built_in_metadata: [],
    },
    pipeline_id: '',
    pipeline_name: '',
    pipeline_avatar: '',
    permission: 'me',
    status: '1',
    embd_id: 'demo-only-embedding',
    similarity_threshold: 0.2,
    vector_similarity_weight: 0.3,
    operator_permission: 0,
    connectors: [],
    graphrag_task_finish_at: '',
    graphrag_task_id: '',
  }));
}

function makeDocuments() {
  return [
    ['demo-social-guide', 'demo-policy-kb', '社保业务咨询清单（演示）.txt'],
    ['demo-medical-guide', 'demo-policy-kb', '医保咨询流程（演示）.txt'],
    ['demo-materials-guide', 'demo-materials-kb', '办事材料核对示例.txt'],
    ['demo-service-guide', 'demo-materials-kb', '官方服务渠道核对示例.txt'],
  ].map(([id, kb_id, name]) => ({
    ...dates,
    id,
    kb_id,
    name,
    created_by: DEMO_USER_ID,
    nickname: '本地演示管理员',
    location: id,
    type: 'doc',
    suffix: 'txt',
    source_type: 'local',
    size: 4096,
    chunk_num: 3,
    token_num: 600,
    parser_id: 'naive',
    pipeline_id: '',
    pipeline_name: '',
    parser_config: {
      chunk_token_num: 512,
      layout_recognize: 'Plain Text',
      pages: [[1, 1]],
    },
    status: '1',
    run: '3',
    progress: 1,
    progress_msg: '本地演示样例，无真实上传或解析任务。',
    process_begin_at: date,
    process_duration: 0,
    thumbnail: '',
    meta_fields: {},
  }));
}

function json(
  response: ServerResponse,
  data: unknown,
  code = 0,
  message = '',
  status = 200,
) {
  if (response.destroyed || response.writableEnded) return;
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Renshe-Demo': 'local-only',
  });
  response.end(JSON.stringify({ code, message, data }));
}

async function readBody(request: IncomingMessage): Promise<Payload> {
  let body = '';
  for await (const chunk of request) {
    body += chunk.toString();
    if (Buffer.byteLength(body) > 1024 * 1024)
      throw new Error('请求体超过本地演示的 1 MB 限制。');
  }
  if (!body.trim()) return {};
  const result: unknown = JSON.parse(body);
  if (!result || typeof result !== 'object' || Array.isArray(result))
    throw new Error('演示接口需要 JSON 对象。');
  return result as Payload;
}

function page<T extends { name: string }>(items: T[], params: Payload) {
  const keyword = String(params.keywords || '').toLowerCase();
  const filtered = items.filter((item) =>
    item.name.toLowerCase().includes(keyword),
  );
  const size = Math.max(1, Math.min(Number(params.page_size) || 100, 100));
  const current = Math.max(1, Number(params.page) || 1);
  return {
    list: filtered.slice((current - 1) * size, current * size),
    total: filtered.length,
  };
}

/** Standalone demo API. No route can reach the project's real backend. */
export function createDemoMiddleware() {
  const dialogs = makeDialogs();
  const knowledgeBases = makeKnowledgeBases();
  const documents = makeDocuments();
  const conversations = new Map<string, DemoConversation>();
  const user = {
    ...dates,
    id: DEMO_USER_ID,
    email: DEMO_EMAIL,
    nickname: '本地演示管理员',
    access_token: DEMO_TOKEN,
    avatar: '',
    system_role: 'admin',
    is_superuser: false,
    is_active: '1',
    is_authenticated: '1',
    is_anonymous: '0',
    status: '1',
    color_schema: 'light',
    language: 'Chinese',
    timezone: 'Asia/Shanghai',
    last_login_time: date,
    login_channel: 'local-demo',
    password: '',
  };
  const tenant = {
    tenant_id: DEMO_TENANT_ID,
    name: '本地演示空间',
    role: 'owner',
    llm_id: 'demo-only-preset-model',
    embd_id: 'demo-only-embedding',
    asr_id: '',
    img2txt_id: '',
    tts_id: '',
    rerank_id: '',
    parser_ids: 'naive:通用文档',
  };
  const rootFolder = {
    ...dates,
    id: 'demo-root-folder',
    name: '本地演示文件',
    type: 'folder',
    parent_id: '',
    created_by: DEMO_USER_ID,
    tenant_id: DEMO_TENANT_ID,
    size: 0,
    location: '',
    source_type: 'local',
  };
  const files = documents.map((document) => ({
    ...document,
    tenant_id: DEMO_TENANT_ID,
    parent_id: rootFolder.id,
    kbs_info: [
      {
        kb_id: document.kb_id,
        kb_name:
          knowledgeBases.find((kb) => kb.id === document.kb_id)?.name || '',
      },
    ],
    has_child_folder: false,
  }));

  function streamAnswer(
    request: IncomingMessage,
    response: ServerResponse,
    body: Payload,
  ) {
    const conversation = conversations.get(String(body.conversation_id || ''));
    const incoming = Array.isArray(body.messages) ? body.messages : [];
    const messages = incoming.filter(
      (message): message is DemoMessage =>
        !!message &&
        typeof message === 'object' &&
        typeof message.content === 'string' &&
        (message.role === 'user' || message.role === 'assistant'),
    );
    const question = messages
      .filter((message) => message.role === 'user')
      .at(-1);
    if (!conversation || !question) {
      json(response, null, 400, '请先创建本地演示会话并输入一个问题。', 400);
      return;
    }
    if (question.content.includes('模拟失败')) {
      json(
        response,
        null,
        503,
        '这是主动触发的本地模拟失败，请修改问题后重试。',
        503,
      );
      return;
    }

    // Keep server-owned completion metadata when the client sends sanitized history.
    conversation.message = messages.map((message) => {
      const stored = conversation.message.find(
        (item) => item.id === message.id && item.role === message.role,
      );
      return {
        id: message.id || randomUUID(),
        role: message.role,
        content: message.content,
        ...(stored?.final !== undefined ? { final: stored.final } : {}),
        ...(stored?.follow_up_options
          ? { follow_up_options: stored.follow_up_options }
          : {}),
      };
    });
    const id = question.id || randomUUID();
    const dialog = dialogs.find((item) => item.id === conversation.dialog_id);
    const topic = topicFor(
      question.content,
      dialog?.business_type === 'employment'
        ? 'job'
        : dialog?.business_type || conversation.dialog_id,
    );
    const answer = makeAnswer(question.content, topic);
    const assistant: DemoMessage = {
      id,
      role: 'assistant',
      content: '',
      final: false,
    };
    conversation.message.push(assistant);
    conversation.update_date = new Date().toISOString();
    conversation.update_time = Date.now();
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-store',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'X-Renshe-Demo': 'local-only',
    });
    response.flushHeaders();
    let offset = 0;
    let closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cleanup = () => {
      closed = true;
      if (timer) clearTimeout(timer);
      request.off('aborted', cleanup);
      response.off('close', cleanup);
    };
    const write = (data: unknown) => {
      if (closed || response.destroyed || response.writableEnded) return false;
      return response.write(
        `data: ${JSON.stringify({ code: 0, message: '', data })}\n\n`,
      );
    };
    const tick = () => {
      if (closed || response.destroyed || response.writableEnded)
        return cleanup();
      const delta = answer.slice(offset, offset + 20);
      offset += delta.length;
      assistant.content += delta;
      write({
        id,
        session_id: conversation.id,
        answer: delta,
        final: false,
        reference,
      });
      if (offset < answer.length) {
        timer = setTimeout(tick, 90);
        return;
      }
      assistant.final = true;
      assistant.follow_up_options = followUps[topic];
      write({
        id,
        session_id: conversation.id,
        answer: '',
        final: true,
        follow_up_options: assistant.follow_up_options,
        reference,
      });
      write(true);
      cleanup();
      response.end();
    };
    request.on('aborted', cleanup);
    response.on('close', cleanup);
    timer = setTimeout(tick, 180);
  }

  return function demoMiddleware(
    request: IncomingMessage,
    response: ServerResponse,
    next: (error?: unknown) => void,
  ) {
    const url = new URL(request.url || '/', 'http://local-demo.invalid');
    const path = url.pathname;
    if (!/^\/(?:v1|api)(?:\/|$)/.test(path)) return next();
    if (request.method === 'OPTIONS') {
      response.writeHead(204, { 'X-Renshe-Demo': 'local-only' });
      response.end();
      return;
    }
    void (async () => {
      const publicRoute = [
        '/v1/user/login',
        '/v1/user/login/channels',
        '/v1/system/config',
        '/v1/system/version',
      ].includes(path);
      if (
        !publicRoute &&
        request.headers.authorization !== `Bearer ${DEMO_TOKEN}`
      ) {
        json(
          response,
          null,
          403,
          `仅供本地演示，请使用 ${DEMO_EMAIL} 进入演示。`,
          403,
        );
        request.resume();
        return;
      }
      if (request.headers['content-type']?.includes('multipart/')) {
        json(
          response,
          null,
          501,
          '本地演示未提供上传、录音识别或文件解析，请使用文字提问和现有样例。',
        );
        request.resume();
        return;
      }
      const body = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(
        request.method || '',
      )
        ? await readBody(request)
        : {};
      const params: Payload = {
        ...Object.fromEntries(url.searchParams),
        ...body,
      };
      const value = (...names: string[]) =>
        String(
          names
            .map((name) => params[name])
            .find((item) => item !== undefined && item !== null) || '',
        );

      if (path === '/v1/user/login') {
        if (
          request.method !== 'POST' ||
          body.email !== DEMO_EMAIL ||
          typeof body.password !== 'string' ||
          !body.password
        ) {
          json(
            response,
            null,
            400,
            `本地演示仅接受演示账号 ${DEMO_EMAIL}，请勿输入真实账号密码。`,
          );
          return;
        }
        response.setHeader('Authorization', `Bearer ${DEMO_TOKEN}`);
        json(response, user);
      } else if (path === '/v1/user/login/channels') {
        json(response, []);
      } else if (path === '/v1/system/config') {
        json(response, { registerEnabled: 0, demo: true });
      } else if (path === '/v1/system/version') {
        json(response, 'renshe-local-demo');
      } else if (path === '/v1/user/logout') {
        json(response, true);
      } else if (path === '/v1/user/info') {
        json(response, user);
      } else if (path === '/v1/demo/role' && request.method === 'POST') {
        const nextRole = body.role === 'user' ? 'user' : 'admin';
        user.system_role = nextRole;
        user.nickname = nextRole === 'admin' ? '本地演示管理员' : '社区居民';
        json(response, user);
      } else if (path === '/v1/user/tenant_info') {
        json(response, tenant);
      } else if (path === '/v1/user/setting') {
        if (body.password || body.new_password || body.avatar !== undefined) {
          json(
            response,
            null,
            501,
            '本地演示仅支持修改昵称和时区，未提供密码或头像修改；改动只保存在演示进程内。',
          );
        } else {
          if (typeof body.nickname === 'string' && body.nickname.trim())
            user.nickname = body.nickname.trim().slice(0, 80);
          if (typeof body.timezone === 'string')
            user.timezone = body.timezone.slice(0, 80);
          json(response, user);
        }
      } else if (path === '/v1/tenant/list') {
        json(response, [
          {
            ...tenant,
            email: DEMO_EMAIL,
            nickname: user.nickname,
            avatar: '',
            update_date: date,
          },
        ]);
      } else if (/^\/v1\/tenant\/[^/]+\/user\/list$/.test(path)) {
        json(response, [
          { ...user, user_id: user.id, role: 'owner', delta_seconds: 0 },
        ]);
      } else if (
        path === '/v1/business/categories' &&
        request.method === 'GET'
      ) {
        json(response, businessCategories);
      } else if (path === '/v1/dialog/next' || path === '/v1/dialog/list') {
        const selectedTypes = Array.isArray(params.business_types)
          ? params.business_types.filter(
              (item) => typeof item === 'string' && item,
            )
          : value('business_type')
            ? [value('business_type')]
            : [];
        const result = page(
          dialogs.filter(
            (item) =>
              selectedTypes.length === 0 ||
              selectedTypes.includes(item.business_type || '__uncategorized__'),
          ),
          params,
        );
        json(response, { dialogs: result.list, total: result.total });
      } else if (path === '/v1/dialog/set' && request.method === 'POST') {
        const dialogId = value('dialog_id', 'dialogId');
        const existing = dialogs.find((item) => item.id === dialogId);
        if (dialogId && !existing) {
          json(response, null, 404, '本地演示助手不存在。');
          return;
        }
        const name = value('name').trim() || existing?.name || '';
        const businessType =
          body.business_type === undefined
            ? existing?.business_type || ''
            : value('business_type').trim();
        const category = businessCategories.find(
          (item) => item.code === businessType,
        );
        if (!name || (businessType && !category)) {
          json(response, null, 400, '请填写姓名并选择有效的本地演示业务类型。');
          return;
        }
        // New assistants retain the local reply/voice settings even though the
        // real create form submits its production prompt and model defaults.
        const template =
          existing ||
          dialogs.find((item) => item.business_type === businessType) ||
          dialogs[0];
        const id = existing?.id || `demo-${randomUUID()}`;
        const dialog = {
          ...template,
          id,
          dialog_id: id,
          name: name.slice(0, 80),
          id_card_number:
            typeof body.id_card_number === 'string'
              ? body.id_card_number.slice(0, 18)
              : existing?.id_card_number || '',
          business_type: businessType,
          business_type_name: category?.name || '',
          create_time: existing?.create_time || Date.now(),
          create_date: existing?.create_date || new Date().toISOString(),
          update_time: Date.now(),
          update_date: new Date().toISOString(),
        };
        if (existing) Object.assign(existing, dialog);
        else dialogs.push(dialog);
        json(response, dialog);
      } else if (path === '/v1/dialog/get') {
        const dialog = dialogs.find(
          (item) => item.id === value('dialog_id', 'dialogId', 'id'),
        );
        json(
          response,
          dialog || null,
          dialog ? 0 : 404,
          dialog ? '' : '本地演示助手不存在。',
        );
      } else if (path === '/v1/conversation/list') {
        const list = [...conversations.values()]
          .filter((item) => item.dialog_id === value('dialog_id', 'dialogId'))
          .sort((a, b) => b.update_time - a.update_time);
        json(response, page(list, params).list);
      } else if (path === '/v1/conversation/get') {
        const conversation = conversations.get(
          value('conversation_id', 'conversationId', 'id'),
        );
        json(
          response,
          conversation || null,
          conversation ? 0 : 404,
          conversation ? '' : '本地演示会话不存在或服务已重启，请新建咨询。',
        );
      } else if (path === '/v1/conversation/set') {
        const id = value('conversation_id', 'conversationId') || randomUUID();
        const existing = conversations.get(id);
        if (existing) {
          if (typeof body.name === 'string' && body.name.trim())
            existing.name = body.name.trim().slice(0, 80);
          existing.update_time = Date.now();
          json(response, existing);
          return;
        }
        const dialog = dialogs.find(
          (item) => item.id === value('dialog_id', 'dialogId'),
        );
        if (!dialog) {
          json(response, null, 404, '请先选择一个本地演示助手。');
          return;
        }
        const conversation: DemoConversation = {
          ...dates,
          id,
          dialog_id: dialog.id,
          avatar: '',
          name: value('name').slice(0, 80) || '新的本地演示咨询',
          create_time: Date.now(),
          update_time: Date.now(),
          message: [
            {
              id,
              role: 'assistant',
              content: dialog.prompt_config.prologue,
            },
          ],
          reference: [],
        };
        conversations.set(id, conversation);
        json(response, conversation);
      } else if (path === '/v1/conversation/completion') {
        streamAnswer(request, response, body);
      } else if (path === '/v1/conversation/rm') {
        const ids = params.conversation_ids || params.conversationIds;
        if (Array.isArray(ids))
          ids.forEach((id) => conversations.delete(String(id)));
        json(response, true);
      } else if (path === '/v1/conversation/delete_msg') {
        const conversation = conversations.get(
          value('conversation_id', 'conversationId'),
        );
        if (conversation)
          conversation.message = conversation.message.filter(
            (item) => item.id !== value('message_id', 'messageId'),
          );
        json(response, true);
      } else if (path === '/v1/conversation/thumbup') {
        json(response, null, 501, '本地演示未提供赞踩反馈，未保存任何数据');
      } else if (path === '/v1/conversation/related_questions') {
        json(
          response,
          followUps.social.map((item) => item.question),
        );
      } else if (path === '/v1/kb/list') {
        const result = page(knowledgeBases, params);
        json(response, { kbs: result.list, total: result.total });
      } else if (path === '/v1/kb/detail' || path === '/v1/kb/basic_info') {
        const kb = knowledgeBases.find(
          (item) => item.id === value('kb_id', 'id'),
        );
        json(
          response,
          kb || null,
          kb ? 0 : 404,
          kb ? '' : '本地演示知识库不存在。',
        );
      } else if (path === '/v1/document/list') {
        const result = page(
          documents.filter((item) => item.kb_id === value('kb_id')),
          params,
        );
        json(response, { docs: result.list, total: result.total });
      } else if (path === '/v1/document/filter') {
        const count = documents.filter(
          (item) => item.kb_id === value('kb_id'),
        ).length;
        json(response, {
          run_status: { 3: count },
          suffix: { txt: count },
          metadata: {},
        });
      } else if (
        path === '/v1/document/thumbnails' ||
        path === '/v1/kb/get_meta'
      ) {
        json(response, {});
      } else if (
        path === '/v1/kb/tags' ||
        /^\/v1\/kb\/[^/]+\/tags$/.test(path)
      ) {
        json(response, []);
      } else if (path === '/v1/document/metadata/summary') {
        json(response, {});
      } else if (path === '/v1/file/list') {
        const folderId = value('parent_id', 'parentId');
        const result = page(
          !folderId || folderId === rootFolder.id ? files : [],
          params,
        );
        json(response, {
          files: result.list,
          parent_folder: rootFolder,
          total: result.total,
        });
      } else if (path === '/v1/file/all_parent_folder') {
        json(response, { parent_folders: [] });
      } else if (path === '/v1/llm/list') {
        json(response, {
          'Local Demo': [
            {
              llm_name: 'demo-only-preset-model',
              model_type: 'chat',
              available: true,
            },
          ],
        });
      } else if (path === '/v1/llm/factories') {
        json(response, []);
      } else if (path === '/v1/llm/my_llms') {
        json(response, {});
      } else if (
        /^\/v1\/(?:document\/(?:get|download)|file\/get)(?:\/|$)/.test(path)
      ) {
        json(
          response,
          null,
          501,
          '本地演示仅提供文件列表样例，没有真实文档可供预览或下载。',
          501,
        );
      } else {
        json(
          response,
          null,
          501,
          '该操作尚未在本地演示中提供；请使用咨询、猜你想问、知识库和文件列表、个人资料进行验收。',
          404,
        );
      }
    })().catch((error: unknown) => {
      if (!response.headersSent)
        json(
          response,
          null,
          400,
          error instanceof Error ? error.message : '本地演示请求无效。',
          400,
        );
      else if (!response.writableEnded) response.end();
    });
  };
}
