import './demo-runtime.css';
import { DEMO_EMAIL, DEMO_TOKEN } from './identity';

const demoAuthorization = `Bearer ${DEMO_TOKEN}`;
const guide = document.createElement('dialog');
guide.className = 'renshe-demo-guide';
guide.setAttribute('aria-labelledby', 'renshe-demo-title');
guide.innerHTML = `
  <div class="renshe-demo-guide-content">
    <span class="renshe-demo-label">本地体验 · 模拟数据</span>
    <h1 id="renshe-demo-title">现在就试试“猜你想问”</h1>
    <p>无需账号。这里使用实际的服务大厅和聊天页面，回答由本地模拟接口提供。</p>
    <ol>
      <li>进入大厅，点一个热门问题，再选择对应助手。</li>
      <li>检查输入框里的问题，点发送，等待示例回答结束。</li>
      <li>在“猜你想问”里点一项，查看它自动发出完整问题并继续对话。</li>
    </ol>
    <details>
      <summary>还可以怎样测试？</summary>
      <ul>
        <li>先输入草稿：推荐会暂停，清空草稿后恢复。</li>
        <li>点“暂不选择”：仅收起推荐，不会发送问题。</li>
        <li>回答时点停止：不再继续输出，未完成回答不显示推荐。</li>
        <li>发送“模拟失败”：查看错误提示，再发送普通问题恢复。</li>
        <li>试试大字模式、历史会话和刷新页面。</li>
      </ul>
    </details>
    <p class="renshe-demo-note">模型、检索、文件解析和真实登录仍需后端联调。会话只存在本地服务内存中，重启服务会清空。请使用示例问题。</p>
    <div class="renshe-demo-guide-actions">
      <button type="button" data-demo-start>开始体验</button>
      <button type="button" class="renshe-demo-secondary" data-demo-close>继续当前页面</button>
    </div>
  </div>
`;

const bar = document.createElement('aside');
bar.className = 'renshe-demo-bar';
bar.setAttribute('aria-label', '本地模拟环境');

function getSavedRole(): 'admin' | 'user' {
  return localStorage.getItem('renshe_demo_role') === 'user' ? 'user' : 'admin';
}

function renderRoleButtonLabel(role: 'admin' | 'user') {
  return role === 'admin'
    ? '切换角色：管理员 → 普通用户'
    : '切换角色：普通用户 → 管理员';
}

bar.innerHTML = `
  <span><strong>本地体验 · 模拟数据</strong><span class="renshe-demo-bar-detail"> · 回答来自本地示例</span></span>
  <div>
    <button type="button" data-demo-role>${renderRoleButtonLabel(getSavedRole())}</button>
    <button type="button" data-demo-guide>测试说明</button>
    <button type="button" data-demo-home>回到大厅</button>
  </div>
`;

document.body.classList.add('renshe-demo');
document.body.append(bar, guide);

async function syncDemoRole(role: 'admin' | 'user') {
  localStorage.setItem('renshe_demo_role', role);
  localStorage.setItem(
    'userInfo',
    JSON.stringify({
      name: role === 'admin' ? '本地演示工作人员' : '社区居民',
      email: DEMO_EMAIL,
      avatar: '',
      system_role: role,
    }),
  );
  const btn = bar.querySelector('[data-demo-role]');
  if (btn) btn.textContent = renderRoleButtonLabel(role);
  try {
    await fetch('/v1/demo/role', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: demoAuthorization,
      },
      body: JSON.stringify({ role }),
    });
  } catch {
    // Ignore if server is restarting
  }
}

async function startDemo() {
  localStorage.setItem('Authorization', demoAuthorization);
  localStorage.setItem('Token', DEMO_TOKEN);
  localStorage.setItem('token', DEMO_TOKEN);
  localStorage.setItem('lng', 'zh');
  if (!localStorage.getItem('renshe-ui-theme')) {
    localStorage.setItem('renshe-ui-theme', 'light');
  }
  await syncDemoRole(getSavedRole());
  location.assign('/');
}

guide.querySelector('[data-demo-start]')?.addEventListener('click', () => {
  void startDemo();
});
guide
  .querySelector('[data-demo-close]')
  ?.addEventListener('click', () => guide.close());
bar
  .querySelector('[data-demo-guide]')
  ?.addEventListener('click', () => guide.showModal());
bar.querySelector('[data-demo-home]')?.addEventListener('click', () => {
  void startDemo();
});
bar.querySelector('[data-demo-role]')?.addEventListener('click', async () => {
  const nextRole: 'admin' | 'user' = getSavedRole() === 'admin' ? 'user' : 'admin';
  localStorage.setItem('Authorization', demoAuthorization);
  localStorage.setItem('Token', DEMO_TOKEN);
  localStorage.setItem('token', DEMO_TOKEN);
  await syncDemoRole(nextRole);
  location.assign('/');
});

if (localStorage.getItem('Authorization') !== demoAuthorization) {
  guide.showModal();
} else {
  void syncDemoRole(getSavedRole());
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    bar.remove();
    guide.remove();
    document.body.classList.remove('renshe-demo');
  });
}
