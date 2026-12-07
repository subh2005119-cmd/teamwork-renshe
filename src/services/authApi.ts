import JSEncrypt from 'jsencrypt';

/**
 * 后端接口适配层：
 * 默认 VITE_USE_REAL_API=false 时运行完整的本地高保真交互闭环；
 * 设为 true 时无缝对接 123.57.49.20:8001（支持原 RAGFlow RSA 加密邮箱登录与 RAG 流式检索）。
 */
export const USE_REAL_API = import.meta.env.VITE_USE_REAL_API === 'true';

// 预留 RAGFlow RSA 公钥加密封装（对接 123.57.49.20:8001 /v1/user/login 时启用）
export function encryptPasswordForBackend(plainPassword: string, publicKey?: string): string {
  if (!publicKey) return plainPassword;
  const encryptor = new JSEncrypt();
  encryptor.setPublicKey(publicKey);
  return encryptor.encrypt(plainPassword) || plainPassword;
}

export async function loginWithBackend(payload: {
  loginType: 'phone' | 'email';
  account: string;
  password: string;
}) {
  if (!USE_REAL_API) return null;
  const body =
    payload.loginType === 'email'
      ? { email: payload.account, password: encryptPasswordForBackend(payload.password, import.meta.env.VITE_RSA_PUBKEY) }
      : { account: payload.account, password: payload.password };

  const res = await fetch('/v1/user/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error('后端登录接口连接失败，请检查账号密码或服务状态');
  return res.json();
}
