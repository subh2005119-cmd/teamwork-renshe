import axios from 'axios';

const DEMO_EMAIL = 'demo@renshe.local';
const DEMO_TOKEN = 'renshe-static-demo-token';
const DEMO_AUTH = `Bearer ${DEMO_TOKEN}`;
const ROLE_STORAGE_KEY = 'renshe_demo_role';
const DEMO_USER_ID = 'demo-renshe-user';
const DEMO_TENANT_ID = 'demo-renshe-tenant';

const nowIso = () => new Date().toISOString();
const nowDate = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
};

const baseDate = '2026-12-20 09:00:00';
const baseTs = Date.parse('2026-12-20T09:00:00+08:00');
const dates = {
  create_date: baseDate,
  create_time: baseTs,
  update_date: baseDate,
  update_time: baseTs,
};
const emptyRef = { chunks: [], doc_aggs: [], total: 0 };

const businessCategories = [
  { code: 'social_security', name: '社保', sort_order: 1, daily_quota: 0 },
  { code: 'medical', name: '医保', sort_order: 2, daily_quota: 0 },
  { code: 'employment', name: '就业', sort_order: 3, daily_quota: 0 },
].map((cat) => ({
  ...dates,
  ...cat,
  id: `demo-business-${cat.code}`,
  enabled: true,
  remark: `${cat.name}业务演示分类`,
}));

const followUps: Record<
  string,
  Array<{ id: string; label: string; question: string }>
> = {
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

function topicFor(question: string, dialogIdOrType: string) {
  if (/医保|医疗|异地/.test(question)) return 'medical';
  if (/社保|养老|参保|退休|社会保险/.test(question)) return 'social';
  if (/就业|失业|培训|求职|4050|创业/.test(question)) return 'job';
  if (/medical/.test(dialogIdOrType)) return 'medical';
  if (/employment|job/.test(dialogIdOrType)) return 'job';
  return 'social';
}

function makeAnswer(question: string, topic: string) {
  const business =
    { social: '社保', medical: '医保', job: '就业' }[topic] || '人社';
  const prefix =
    '**在线预览演示回答**：当前为静态体验环境，以下回答用于展示对话流与交互效果，实际政策标准请以当地人社/医保经办机构最新规定为准。\n\n';
  if (/材料|准备/.test(question)) {
    return `${prefix}办理**${business}业务**通常建议准备以下基础材料：\n\n1. **身份证明**：本人有效居民身份证或社会保障卡原件（他人代办需同时携带代办人证件）。\n2. **业务申请单**：可点击下方输入框右侧的 **「生成表格」**，一键生成带您个人信息的标准制式《业务申请单》并在线补填打印。\n3. **佐证材料**：根据具体事项补充户口簿、参保凭证、劳动关系证明或银行卡信息。\n\n您可以点击下方「猜你想问」继续了解办理流程。`;
  }
  if (/步骤|流程|怎么.*办|转回来|认定|申领|备案/.test(question)) {
    return `${prefix}**${business}业务**建议按以下 4 步顺序办理：\n\n1. **核对适用条件**：确认本人参保地、缴费状态与业务适用范围。\n2. **准备申请材料**：点击底部 **「生成表格」** 或顶部 **「业务材料管理」** 查看对应官方制式申请单及申请材料目录。\n3. **线上或窗口提交**：通过官方政务服务平台或社区人社便民服务站提交申请。\n4. **查询办理进度**：受理后可通过原申报渠道或 12333 热线查询进度。\n\n欢迎点击下方「猜你想问」继续咨询细节。`;
  }
  return `${prefix}您正在咨询**${business}相关政策与办事服务**。\n\n- 如需查阅具体申报表与材料清单，可点击顶部 **「业务材料管理」** 或底部 **「生成表格」**；\n- 如需继续细化了解办理条件、材料或流程，可直接点击下方 **「猜你想问」**，或在下方输入您的具体问题。`;
}

function jsonResponse(data: unknown, code = 0, message = '', status = 200) {
  return new Response(JSON.stringify({ code, message, data }), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Renshe-Demo': 'static-pages',
    },
  });
}

function randomId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getSavedRole(): 'admin' | 'user' {
  return localStorage.getItem(ROLE_STORAGE_KEY) === 'user' ? 'user' : 'admin';
}

function syncRoleLocalStorage(role: 'admin' | 'user') {
  localStorage.setItem(ROLE_STORAGE_KEY, role);
  localStorage.setItem('Authorization', DEMO_AUTH);
  localStorage.setItem('Token', DEMO_TOKEN);
  localStorage.setItem('token', DEMO_TOKEN);
  localStorage.setItem('lng', 'zh');
  if (!localStorage.getItem('renshe-ui-theme')) {
    localStorage.setItem('renshe-ui-theme', 'light');
  }
  localStorage.setItem(
    'userInfo',
    JSON.stringify({
      name: role === 'admin' ? '演示管理员' : '社区居民',
      email: DEMO_EMAIL,
      avatar: '',
      system_role: role,
    }),
  );
}

function mountStaticDemoBar() {
  if (document.getElementById('renshe-static-demo-bar')) return;

  const style = document.createElement('style');
  style.textContent = `
    body.renshe-demo {
      --renshe-demo-bar-height: 40px;
      padding-top: var(--renshe-demo-bar-height);
      box-sizing: border-box;
    }
    .renshe-demo-bar {
      position: fixed;
      inset: 0 0 auto;
      z-index: 1100;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      height: var(--renshe-demo-bar-height);
      padding: 0 16px;
      border-bottom: 1px solid #ead59f;
      background: #fff6dc;
      color: #6a450c;
      font: 13px/1.3 system-ui, 'PingFang SC', 'Microsoft YaHei', sans-serif;
    }
    .renshe-demo-bar > span {
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .renshe-demo-bar > div { display: flex; flex-shrink: 0; gap: 14px; align-items: center; }
    .renshe-demo-bar button {
      padding: 4px 0;
      color: inherit;
      font-weight: 600;
      text-decoration: underline;
      text-underline-offset: 3px;
      background: transparent;
      border: 0;
      cursor: pointer;
      white-space: nowrap;
    }
    @media print { .renshe-demo-bar { display: none !important; } body.renshe-demo { padding-top: 0 !important; } }
    @media (max-width: 640px) {
      .renshe-demo-bar { padding: 0 10px; font-size: 12px; gap: 6px; }
      .renshe-demo-bar > div { gap: 10px; }
      .renshe-demo-bar-detail { display: none; }
    }
    @media (max-width: 480px) {
      .renshe-demo-bar-role-prefix { display: none; }
    }
  `;
  document.head.appendChild(style);

  const bar = document.createElement('aside');
  bar.id = 'renshe-static-demo-bar';
  bar.className = 'renshe-demo-bar no-print';
  const role = getSavedRole();
  const roleTarget =
    role === 'admin' ? '管理员 → 普通用户' : '普通用户 → 管理员';

  bar.innerHTML = `
    <span><strong>在线预览</strong><span class="renshe-demo-bar-detail"> · 模拟数据 · 支持双角色切换与制式表格预览打印</span></span>
    <div>
      <button type="button" data-static-role><span class="renshe-demo-bar-role-prefix">切换角色：</span>${roleTarget}</button>
      <button type="button" data-static-home>回到大厅</button>
    </div>
  `;

  document.body.classList.add('renshe-demo');
  document.body.appendChild(bar);

  bar.querySelector('[data-static-role]')?.addEventListener('click', () => {
    const nextRole = getSavedRole() === 'admin' ? 'user' : 'admin';
    syncRoleLocalStorage(nextRole);
    window.location.hash = '#/';
    window.location.reload();
  });

  bar.querySelector('[data-static-home]')?.addEventListener('click', () => {
    window.location.hash = '#/';
  });
}

export function installStaticDemoRuntime() {
  // Ensure every axios call goes through window.fetch so our interceptor handles it.
  axios.defaults.adapter = 'fetch';

  syncRoleLocalStorage(getSavedRole());
  mountStaticDemoBar();

  const dialogs: any[] = [
    [
      'social',
      'social_security',
      '社保政策咨询助手',
      '社保参保、养老转移和退休办理演示',
    ],
    [
      'medical',
      'medical',
      '医保便民服务助手',
      '医保异地就医备案与报销流程演示',
    ],
    [
      'job',
      'employment',
      '就业服务咨询助手',
      '失业登记、4050 认定与就业补贴演示',
    ],
  ].map(([topic, business_type, name, description]) => ({
    ...dates,
    id: `demo-${topic}-assistant`,
    dialog_id: `demo-${topic}-assistant`,
    name,
    id_card_number: '',
    business_type,
    business_type_name:
      businessCategories.find((c) => c.code === business_type)?.name || '',
    description,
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
      prologue: `你好，我是${name}。当前为在线前端预览环境，你可以直接点击常见咨询问题或输入问题，也可点击下方「生成表格」体验制式业务申请单。`,
      system: '在线前端预览',
      parameters: [],
      empty_response: '',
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

  const knowledgeBases = [
    [
      'demo-policy-kb',
      '人社政策咨询示例库',
      '社保、医保、就业咨询页面的在线预览样例。',
    ],
    [
      'demo-materials-kb',
      '制式业务申请单模板库',
      '收录人社业务申请单字段与办理材料目录样例。',
    ],
  ].map(([id, name, description]) => ({
    ...dates,
    id,
    name,
    description,
    avatar: '',
    created_by: DEMO_USER_ID,
    tenant_id: DEMO_TENANT_ID,
    nickname: '演示管理员',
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
    permission: 'me',
    status: '1',
    embd_id: 'demo-only-embedding',
    similarity_threshold: 0.2,
    vector_similarity_weight: 0.3,
  }));

  const documents = [
    ['demo-social-guide', 'demo-policy-kb', '灵活就业养老参保政策指南（演示）.txt'],
    ['demo-medical-guide', 'demo-policy-kb', '跨省异地就医备案规程（演示）.txt'],
    ['demo-materials-guide', 'demo-materials-kb', '河北省统一制式申请单目录（演示）.txt'],
    ['demo-service-guide', 'demo-materials-kb', '社区便民服务办理指引（演示）.txt'],
  ].map(([id, kb_id, name]) => ({
    ...dates,
    id,
    kb_id,
    name,
    created_by: DEMO_USER_ID,
    nickname: '演示管理员',
    location: id,
    type: 'doc',
    suffix: 'txt',
    source_type: 'local',
    size: 4096,
    chunk_num: 3,
    token_num: 600,
    parser_id: 'naive',
    parser_config: { chunk_token_num: 512, layout_recognize: 'Plain Text', pages: [[1, 1]] },
    status: '1',
    run: '3',
    progress: 1,
    progress_msg: '在线预览演示样例',
    process_begin_at: baseDate,
    process_duration: 0,
    thumbnail: '',
    meta_fields: {},
  }));

  const conversations = new Map<string, any>();

  const tenant = {
    tenant_id: DEMO_TENANT_ID,
    name: '人社便民服务空间',
    role: 'owner',
    llm_id: 'demo-only-preset-model',
    embd_id: 'demo-only-embedding',
    asr_id: '',
    img2txt_id: '',
    tts_id: '',
    rerank_id: '',
    parser_ids: 'naive:通用文档',
  };

  function getUser() {
    const role = getSavedRole();
    return {
      ...dates,
      id: DEMO_USER_ID,
      email: DEMO_EMAIL,
      nickname: role === 'admin' ? '演示管理员' : '社区居民',
      access_token: DEMO_TOKEN,
      avatar: '',
      system_role: role,
      is_superuser: false,
      is_active: '1',
      is_authenticated: '1',
      is_anonymous: '0',
      status: '1',
      color_schema: 'light',
      language: 'Chinese',
      timezone: 'Asia/Shanghai',
      last_login_time: baseDate,
      login_channel: 'static-demo',
      password: '',
    };
  }

  function paginate<T extends { name: string }>(items: T[], params: Record<string, any>) {
    const kw = String(params.keywords || '').toLowerCase();
    const filtered = items.filter((item) => item.name.toLowerCase().includes(kw));
    const size = Math.max(1, Math.min(Number(params.page_size) || 100, 100));
    const current = Math.max(1, Number(params.page) || 1);
    return {
      list: filtered.slice((current - 1) * size, current * size),
      total: filtered.length,
    };
  }

  function buildStatsOverview() {
    const counts = {
      social_security: { dialogs: 14, qa: 42, tokens: 36800, todayD: 2, todayQ: 6 },
      medical: { dialogs: 9, qa: 28, tokens: 24500, todayD: 1, todayQ: 4 },
      employment: { dialogs: 11, qa: 34, tokens: 29400, todayD: 2, todayQ: 5 },
    };
    const byCategory = businessCategories.map((cat) => {
      const c = counts[cat.code as keyof typeof counts] || {
        dialogs: 1,
        qa: 2,
        tokens: 1000,
        todayD: 0,
        todayQ: 0,
      };
      return {
        code: cat.code,
        name: cat.name,
        enabled: true,
        daily_quota: 0,
        dialog_count: c.dialogs,
        today_dialog_count: c.todayD,
        dialog_ratio: Number(((c.dialogs / 34) * 100).toFixed(1)),
        qa_count: c.qa,
        prompt_tokens: Math.round(c.tokens * 0.4),
        completion_tokens: Math.round(c.tokens * 0.6),
        total_tokens: c.tokens,
        today_qa_count: c.todayQ,
        today_tokens: c.todayQ * 820,
        qa_ratio: Number(((c.qa / 104) * 100).toFixed(1)),
        token_ratio: Number(((c.tokens / 90700) * 100).toFixed(1)),
      };
    });
    return {
      summary: {
        total_dialogs: 34,
        total_qa_count: 104,
        total_tokens: 90700,
        today_dialog_count: 5,
        today_qa_count: 15,
        today_tokens: 12300,
        active_category_count: 3,
        top_category: { code: 'social_security', name: '社保', dialog_count: 14, qa_count: 42, total_tokens: 36800 },
        top_dialog_category: { code: 'social_security', name: '社保', dialog_count: 14, qa_count: 42, total_tokens: 36800 },
      },
      by_category: byCategory,
    };
  }

  function buildStatsTrend() {
    const points = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      const label = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const s = 2 + (i % 3);
      const m = 1 + ((i + 1) % 2);
      const e = 1 + (i % 3);
      return {
        date: label,
        dialogs: { date: label, total: s + m + e, social_security: s, medical: m, employment: e },
        qa: { date: label, total: (s + m + e) * 3, social_security: s * 3, medical: m * 3, employment: e * 3 },
        tokens: { date: label, total: (s + m + e) * 2400, social_security: s * 2400, medical: m * 2400, employment: e * 2400 },
      };
    });
    return {
      series: businessCategories.map((c) => ({ code: c.code, name: c.name })),
      points,
    };
  }

  function streamSseAnswer(body: Record<string, any>, signal?: AbortSignal | null) {
    const conv = conversations.get(String(body.conversation_id || ''));
    const incoming = Array.isArray(body.messages) ? body.messages : [];
    const messages = incoming.filter(
      (m: any) => m && typeof m.content === 'string' && (m.role === 'user' || m.role === 'assistant'),
    );
    const question = messages.filter((m: any) => m.role === 'user').at(-1);
    if (!conv || !question) {
      return jsonResponse(null, 400, '请先输入一个问题。', 400);
    }

    conv.message = messages.map((m: any) => ({
      id: m.id || randomId('msg'),
      role: m.role,
      content: m.content,
      ...(m.final !== undefined ? { final: m.final } : {}),
      ...(m.follow_up_options ? { follow_up_options: m.follow_up_options } : {}),
    }));

    const id = question.id || randomId('ans');
    const dialog = dialogs.find((d) => d.id === conv.dialog_id);
    const topic = topicFor(
      question.content,
      dialog?.business_type || conv.dialog_id || '',
    );
    const answerText = makeAnswer(question.content, topic);
    const assistantMsg: any = { id, role: 'assistant', content: '', final: false };
    conv.message.push(assistantMsg);
    conv.update_date = nowDate();
    conv.update_time = Date.now();

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        let offset = 0;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let closed = false;

        const finish = () => {
          if (closed) return;
          closed = true;
          if (timer) clearTimeout(timer);
          try {
            controller.close();
          } catch {
            // Already closed
          }
        };

        signal?.addEventListener('abort', finish, { once: true });

        const emit = (payload: unknown) => {
          if (closed) return;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ code: 0, message: '', data: payload })}\n\n`),
          );
        };

        const tick = () => {
          if (closed) return;
          const delta = answerText.slice(offset, offset + 24);
          offset += delta.length;
          assistantMsg.content += delta;
          emit({
            id,
            session_id: conv.id,
            answer: delta,
            final: false,
            reference: emptyRef,
          });
          if (offset < answerText.length) {
            timer = setTimeout(tick, 55);
            return;
          }
          assistantMsg.final = true;
          assistantMsg.follow_up_options = followUps[topic];
          emit({
            id,
            session_id: conv.id,
            answer: '',
            final: true,
            follow_up_options: assistantMsg.follow_up_options,
            reference: emptyRef,
          });
          emit(true);
          finish();
        };

        timer = setTimeout(tick, 120);
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  }

  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.toString()
          : input.url;
    const urlObj = new URL(rawUrl, window.location.origin);
    const pathname = urlObj.pathname;

    if (pathname.endsWith('/conf.json')) {
      return new Response(JSON.stringify({ appName: 'RenShe' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const apiMatch = pathname.match(/(\/(?:v1|api)\/.*)$/);
    if (!apiMatch) {
      return originalFetch(input, init);
    }

    const path = apiMatch[1];
    const method = (
      init?.method ||
      (input instanceof Request ? input.method : 'GET')
    ).toUpperCase();

    let body: Record<string, any> = {};
    try {
      const rawBody =
        init?.body ??
        (input instanceof Request && method !== 'GET' && method !== 'HEAD'
          ? await input.clone().text()
          : undefined);
      if (typeof rawBody === 'string' && rawBody.trim()) {
        body = JSON.parse(rawBody);
      }
    } catch {
      body = {};
    }

    const params: Record<string, any> = {
      ...Object.fromEntries(urlObj.searchParams),
      ...body,
    };
    const val = (...names: string[]) =>
      String(
        names
          .map((n) => params[n])
          .find((v) => v !== undefined && v !== null) || '',
      );

    if (path === '/v1/user/login') {
      const role = /user|resident|居民/i.test(String(body.email || ''))
        ? 'user'
        : 'admin';
      syncRoleLocalStorage(role);
      return new Response(
        JSON.stringify({ code: 0, message: '', data: getUser() }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            Authorization: DEMO_AUTH,
          },
        },
      );
    }
    if (path === '/v1/user/login/channels') return jsonResponse([]);
    if (path === '/v1/system/config')
      return jsonResponse({ registerEnabled: 0, demo: true });
    if (path === '/v1/system/version') return jsonResponse('renshe-online-preview');
    if (path === '/v1/user/logout') return jsonResponse(true);
    if (path === '/v1/user/info') return jsonResponse(getUser());
    if (path === '/v1/user/tenant_info') return jsonResponse(tenant);
    if (path === '/v1/user/setting') return jsonResponse(getUser());
    if (path === '/v1/tenant/list') {
      const u = getUser();
      return jsonResponse([
        { ...tenant, email: DEMO_EMAIL, nickname: u.nickname, avatar: '', update_date: baseDate },
      ]);
    }
    if (/^\/v1\/tenant\/[^/]+\/user\/list$/.test(path)) {
      const u = getUser();
      return jsonResponse([{ ...u, user_id: u.id, role: 'owner', delta_seconds: 0 }]);
    }
    if (path === '/v1/business/categories') return jsonResponse(businessCategories);
    if (path === '/v1/business/stats/overview') return jsonResponse(buildStatsOverview());
    if (path === '/v1/business/stats/trend') return jsonResponse(buildStatsTrend());
    if (path === '/v1/business/stats/dialogs') {
      return jsonResponse({
        dialogs: dialogs.map((d) => ({
          id: d.id,
          name: d.name,
          id_card_number: d.id_card_number,
          business_type: d.business_type,
          business_type_name: d.business_type_name,
          qa_count: 6,
          total_tokens: 4800,
          create_time: d.create_time,
          update_time: d.update_time,
        })),
        total: dialogs.length,
      });
    }
    if (path === '/v1/business/stats/records') {
      return jsonResponse({ records: [], total: 0 });
    }
    if (path === '/v1/dialog/next' || path === '/v1/dialog/list') {
      const selectedTypes = Array.isArray(params.business_types)
        ? params.business_types.filter((i: unknown) => typeof i === 'string' && i)
        : val('business_type')
          ? [val('business_type')]
          : [];
      const result = paginate(
        dialogs.filter(
          (d) =>
            selectedTypes.length === 0 ||
            selectedTypes.includes(d.business_type || '__uncategorized__'),
        ),
        params,
      );
      return jsonResponse({ dialogs: result.list, total: result.total });
    }
    if (path === '/v1/dialog/set') {
      const dialogId = val('dialog_id', 'dialogId');
      const existing = dialogs.find((d) => d.id === dialogId);
      const name = val('name').trim() || existing?.name || '新咨询';
      const businessType =
        body.business_type === undefined
          ? existing?.business_type || ''
          : val('business_type').trim();
      const cat = businessCategories.find((c) => c.code === businessType);
      const template =
        existing ||
        dialogs.find((d) => d.business_type === businessType) ||
        dialogs[0];
      const id = existing?.id || randomId('demo');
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
        business_type_name: cat?.name || '',
        create_time: existing?.create_time || Date.now(),
        create_date: existing?.create_date || nowIso(),
        update_time: Date.now(),
        update_date: nowIso(),
      };
      if (existing) Object.assign(existing, dialog);
      else dialogs.unshift(dialog);
      return jsonResponse(dialog);
    }
    if (path === '/v1/dialog/get') {
      const dialog = dialogs.find((d) => d.id === val('dialog_id', 'dialogId', 'id'));
      return jsonResponse(dialog || dialogs[0]);
    }
    if (path === '/v1/dialog/rm') {
      const ids: string[] = params.dialog_ids || params.dialogIds || [];
      ids.forEach((idToRemove) => {
        const idx = dialogs.findIndex((d) => d.id === idToRemove);
        if (idx >= 0) dialogs.splice(idx, 1);
      });
      return jsonResponse(true);
    }
    if (path === '/v1/conversation/list') {
      const targetId = val('dialog_id', 'dialogId');
      const list = [...conversations.values()]
        .filter((c) => !targetId || c.dialog_id === targetId)
        .sort((a, b) => b.update_time - a.update_time);
      return jsonResponse(paginate(list, params).list);
    }
    if (path === '/v1/conversation/get') {
      const conv = conversations.get(val('conversation_id', 'conversationId', 'id'));
      return jsonResponse(conv || null, conv ? 0 : 404, conv ? '' : '会话不存在');
    }
    if (path === '/v1/conversation/set') {
      const id = val('conversation_id', 'conversationId') || randomId('conv');
      const existing = conversations.get(id);
      if (existing) {
        if (typeof body.name === 'string' && body.name.trim()) {
          existing.name = body.name.trim().slice(0, 80);
        }
        existing.update_time = Date.now();
        existing.update_date = nowDate();
        return jsonResponse(existing);
      }
      const dialog =
        dialogs.find((d) => d.id === val('dialog_id', 'dialogId')) || dialogs[0];
      const conv = {
        ...dates,
        id,
        dialog_id: dialog.id,
        avatar: '',
        name: val('name').slice(0, 80) || '人社政策咨询',
        create_time: Date.now(),
        create_date: nowDate(),
        update_time: Date.now(),
        update_date: nowDate(),
        message: [
          {
            id,
            role: 'assistant',
            content: dialog.prompt_config.prologue,
          },
        ],
        reference: [],
      };
      conversations.set(id, conv);
      return jsonResponse(conv);
    }
    if (path === '/v1/conversation/completion') {
      return streamSseAnswer(body, init?.signal);
    }
    if (path === '/v1/conversation/rm') {
      const ids = params.conversation_ids || params.conversationIds || [];
      if (Array.isArray(ids)) ids.forEach((cid) => conversations.delete(String(cid)));
      return jsonResponse(true);
    }
    if (path === '/v1/conversation/delete_msg') {
      const conv = conversations.get(val('conversation_id', 'conversationId'));
      if (conv) {
        conv.message = conv.message.filter(
          (m: any) => m.id !== val('message_id', 'messageId'),
        );
      }
      return jsonResponse(true);
    }
    if (path === '/v1/conversation/related_questions') {
      return jsonResponse(followUps.social.map((f) => f.question));
    }
    if (path === '/v1/kb/list') {
      const res = paginate(knowledgeBases, params);
      return jsonResponse({ kbs: res.list, total: res.total });
    }
    if (path === '/v1/kb/detail' || path === '/v1/kb/basic_info') {
      const kb = knowledgeBases.find((k) => k.id === val('kb_id', 'id')) || knowledgeBases[0];
      return jsonResponse(kb);
    }
    if (path === '/v1/document/list') {
      const res = paginate(
        documents.filter((d) => !val('kb_id') || d.kb_id === val('kb_id')),
        params,
      );
      return jsonResponse({ docs: res.list, total: res.total });
    }
    if (path === '/v1/document/filter') {
      const count = documents.filter((d) => !val('kb_id') || d.kb_id === val('kb_id')).length;
      return jsonResponse({ run_status: { 3: count }, suffix: { txt: count }, metadata: {} });
    }
    if (
      path === '/v1/document/thumbnails' ||
      path === '/v1/kb/get_meta' ||
      path === '/v1/document/metadata/summary' ||
      path === '/v1/llm/my_llms'
    ) {
      return jsonResponse({});
    }
    if (path === '/v1/llm/list') {
      return jsonResponse({
        'Local Demo': [{ llm_name: 'demo-only-preset-model', model_type: 'chat', available: true }],
      });
    }
    if (path === '/v1/llm/factories' || path.includes('/tags')) {
      return jsonResponse([]);
    }

    return jsonResponse(null, 0, '');
  };
}
