import { create } from 'zustand';
import type { UserAccount } from '../types';

const STORAGE_KEY = 'renshe_auth_user_v1';
const ACCOUNTS_KEY = 'renshe_registered_accounts_v1';

const DEFAULT_ACCOUNTS: UserAccount[] = [
  {
    id: 'u-admin-1',
    name: '张明',
    account: '13831908866',
    phone: '13831908866',
    email: 'zhangming@xingtai-hrss.gov.cn',
    stationName: '清风社区便民服务站',
    role: 'admin',
    password: 'Password123',
  },
];

function loadRegisteredAccounts(): UserAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return DEFAULT_ACCOUNTS;
    const parsed = JSON.parse(raw) as UserAccount[];
    return parsed.length ? parsed : DEFAULT_ACCOUNTS;
  } catch {
    return DEFAULT_ACCOUNTS;
  }
}

function loadSavedUser(): UserAccount | null {
  try {
    const localRaw = localStorage.getItem(STORAGE_KEY);
    if (localRaw) return JSON.parse(localRaw) as UserAccount;
    const sessRaw = sessionStorage.getItem(STORAGE_KEY);
    if (sessRaw) return JSON.parse(sessRaw) as UserAccount;
    return null;
  } catch {
    return null;
  }
}

interface AuthState {
  user: UserAccount | null;
  accounts: UserAccount[];
  login: (params: {
    loginType: 'phone' | 'email';
    account: string;
    password: string;
    remember: boolean;
  }) => { ok: boolean; error?: string };
  register: (params: {
    name: string;
    account: string;
    password: string;
    stationName: string;
  }) => { ok: boolean; error?: string };
  loginAsGuest: () => void;
  loginByQrCode: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: loadSavedUser(),
  accounts: loadRegisteredAccounts(),

  login: ({ loginType, account, password, remember }) => {
    const trimmed = account.trim();
    if (!trimmed || !password.trim()) {
      return { ok: false, error: '请输入完整的账号和密码' };
    }
    const found = get().accounts.find((u) =>
      loginType === 'email'
        ? u.email?.toLowerCase() === trimmed.toLowerCase() || u.account.toLowerCase() === trimmed.toLowerCase()
        : u.phone === trimmed || u.account === trimmed
    );

    if (!found) {
      return { ok: false, error: '该账号尚未注册，请核对输入或点击下方「注册新账号」' };
    }
    if (found.password && found.password !== password) {
      return { ok: false, error: '登录密码不正确，请重新输入（演示账号密码为 Password123）' };
    }

    const safeUser: UserAccount = { ...found, password: undefined };
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (remember) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    } else {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    }
    set({ user: safeUser });
    return { ok: true };
  },

  register: ({ name, account, password, stationName }) => {
    const trimmedAcc = account.trim();
    const trimmedName = name.trim();
    const existing = get().accounts.find(
      (u) => u.account.toLowerCase() === trimmedAcc.toLowerCase() || u.email?.toLowerCase() === trimmedAcc.toLowerCase() || u.phone === trimmedAcc
    );
    if (existing) {
      return { ok: false, error: '该手机号或邮箱已注册，请直接返回登录' };
    }

    const isEmail = trimmedAcc.includes('@');
    const newAccount: UserAccount = {
      id: `u-${Date.now()}`,
      name: trimmedName,
      account: trimmedAcc,
      email: isEmail ? trimmedAcc : undefined,
      phone: isEmail ? undefined : trimmedAcc,
      stationName: stationName.trim() || '清风社区便民服务站',
      role: 'staff',
      password,
    };

    const nextAccounts = [...get().accounts, newAccount];
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(nextAccounts));

    const safeUser: UserAccount = { ...newAccount, password: undefined };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeUser));
    set({ accounts: nextAccounts, user: safeUser });
    return { ok: true };
  },

  loginAsGuest: () => {
    const guestUser: UserAccount = {
      id: 'u-guest',
      name: '社区居民（访客）',
      account: 'guest',
      stationName: '社区便民自助服务',
      role: 'guest',
    };
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(guestUser));
    set({ user: guestUser });
  },

  loginByQrCode: () => {
    const demoStaff: UserAccount = { ...DEFAULT_ACCOUNTS[0], password: undefined };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(demoStaff));
    set({ user: demoStaff });
  },

  logout: () => {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    set({ user: null });
  },
}));
