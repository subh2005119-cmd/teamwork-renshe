export type ChatEntryKey = 'general' | 'medical_social' | 'employment';

export interface ChatEntryMeta {
  key: ChatEntryKey;
  label: string;
  shortDesc: string;
  welcomeTitle: string;
  questions: Array<{ label: string; tag: string; question: string }>;
}

export const CHAT_ENTRY_META: Record<ChatEntryKey, ChatEntryMeta> = {
  general: {
    key: 'general',
    label: '人社智能问答',
    shortDesc:
      '综合覆盖社保、医保、就业与跨领域政策咨询，支持语音与文字提问',
    welcomeTitle: '人社智能问答',
    questions: [
      {
        label: '从外省回本地上班，养老保险关系怎么转回来？',
        tag: '社保',
        question: '我从外省回本地上班，养老保险关系怎么转回来？',
      },
      {
        label: '大龄失业人员（4050）怎样申请就业困难人员认定？',
        tag: '就业',
        question: '我今年46岁已办失业登记，怎样申请就业困难人员认定？',
      },
      {
        label: '外地住院医保怎么办理异地就医直接结算备案？',
        tag: '医保',
        question: '外地住院医保怎么备案直接结算？',
      },
      {
        label: '离职后失业金申领、养老转移和医保衔接怎么一起办？',
        tag: '跨领域',
        question: '离职后失业金申领、养老转移和医保衔接怎么一起办？',
      },
    ],
  },
  medical_social: {
    key: 'medical_social',
    label: '医保 / 社保咨询',
    shortDesc:
      '专注社保参保缴费、退休办理、养老关系转移及医保异地备案与报销',
    welcomeTitle: '医保 / 社保咨询',
    questions: [
      {
        label: '灵活就业人员养老保险怎么选档缴费？',
        tag: '社保缴费',
        question: '灵活就业养老保险怎么选档缴费？',
      },
      {
        label: '办理退休需要满足什么条件、准备哪些材料和表格？',
        tag: '退休办理',
        question: '办理退休需要满足什么条件、准备哪些材料和表格？',
      },
      {
        label: '外地住院医保怎么办理异地就医直接结算备案？',
        tag: '异地医保',
        question: '外地住院医保怎么备案直接结算？',
      },
      {
        label: '职工医保个人账户家庭共济怎么绑定给家人使用？',
        tag: '家庭共济',
        question: '医保个人账户家庭共济如何绑定？',
      },
    ],
  },
  employment: {
    key: 'employment',
    label: '就业业务咨询',
    shortDesc:
      '专注失业登记、失业保险金申领、就业困难人员认定与灵活就业补贴',
    welcomeTitle: '就业业务咨询',
    questions: [
      {
        label: '就业困难人员认定怎么申请？',
        tag: '就业认定',
        question: '就业困难人员认定怎么申请？',
      },
      {
        label: '非本人意愿离职后，失业保险金怎么申领？',
        tag: '失业金',
        question: '非本人意愿离职后，失业保险金怎么申领？',
      },
      {
        label: '灵活就业 4050 社保补贴申请条件与表格有哪些？',
        tag: '社保补贴',
        question: '灵活就业 4050 社保补贴怎么申请，需要什么表格？',
      },
      {
        label: '免费职业技能培训如何报名？',
        tag: '职业培训',
        question: '免费职业技能培训如何报名？',
      },
    ],
  },
};

const DIALOG_ENTRIES_KEY = 'renshe_dialog_entries_v1';
const USER_DIALOGS_KEY = 'renshe_user_dialogs_v1';

export function isChatEntryKey(value?: string | null): value is ChatEntryKey {
  return (
    value === 'general' || value === 'medical_social' || value === 'employment'
  );
}

export function resolveEntryFromBusinessType(
  businessType?: string,
  businessTypeName?: string,
): ChatEntryKey {
  const raw = `${businessType || ''} ${businessTypeName || ''}`.toLowerCase();
  if (/employment|job|就业|失业|培训/.test(raw)) return 'employment';
  if (/medical|social|pension|retire|医保|医疗|社保|养老|退休/.test(raw)) {
    return 'medical_social';
  }
  return 'general';
}

/**
 * 规则：
 * - 若从主页「人社智能问答」(general) 进入，无论弹窗勾选社保/医保/就业哪一项，
 *   跳转后都固定进入「人社智能问答 + 业务材料管理」。
 * - 若从主页「医保 / 社保咨询」或「就业业务咨询」（或管理员直接创建）进入，
 *   按弹窗实际勾选的业务类型进入对应咨询页 + 业务材料管理。
 */
export function resolvePostCreateEntry(
  sourceEntry: ChatEntryKey | undefined,
  selectedBusinessType?: string,
): ChatEntryKey {
  if (sourceEntry === 'general') {
    return 'general';
  }
  return resolveEntryFromBusinessType(selectedBusinessType);
}

export function saveDialogEntry(dialogId: string, entry: ChatEntryKey) {
  if (!dialogId) return;
  try {
    const raw = localStorage.getItem(DIALOG_ENTRIES_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, ChatEntryKey>) : {};
    map[dialogId] = entry;
    localStorage.setItem(DIALOG_ENTRIES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function readDialogEntry(dialogId?: string): ChatEntryKey | undefined {
  if (!dialogId) return undefined;
  try {
    const raw = localStorage.getItem(DIALOG_ENTRIES_KEY);
    if (!raw) return undefined;
    const map = JSON.parse(raw) as Record<string, string>;
    const candidate = map[dialogId];
    return isChatEntryKey(candidate) ? candidate : undefined;
  } catch {
    return undefined;
  }
}

function getAccountScopeKey(email?: string): string {
  if (email) return email;
  try {
    const raw = localStorage.getItem('userInfo');
    if (raw) {
      const parsed = JSON.parse(raw) as { email?: string };
      if (parsed.email) return parsed.email;
    }
  } catch {
    // Ignore
  }
  return 'default';
}

export function recordUserDialog(
  dialogId: string,
  meta: { name: string; businessTypeName?: string; entry: ChatEntryKey },
  email?: string,
) {
  if (!dialogId) return;
  try {
    const scope = getAccountScopeKey(email);
    const raw = localStorage.getItem(USER_DIALOGS_KEY);
    const all = raw
      ? (JSON.parse(raw) as Record<
          string,
          Array<{
            id: string;
            name: string;
            businessTypeName?: string;
            entry: ChatEntryKey;
            updatedAt: number;
          }>
        >)
      : {};
    const list = (all[scope] || []).filter((item) => item.id !== dialogId);
    list.unshift({
      id: dialogId,
      name: meta.name,
      businessTypeName: meta.businessTypeName,
      entry: meta.entry,
      updatedAt: Date.now(),
    });
    all[scope] = list.slice(0, 30);
    localStorage.setItem(USER_DIALOGS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

export function readUserDialogs(email?: string) {
  try {
    const scope = getAccountScopeKey(email);
    const raw = localStorage.getItem(USER_DIALOGS_KEY);
    if (!raw) return [];
    const all = JSON.parse(raw) as Record<
      string,
      Array<{
        id: string;
        name: string;
        businessTypeName?: string;
        entry: ChatEntryKey;
        updatedAt: number;
      }>
    >;
    return all[scope] || [];
  } catch {
    return [];
  }
}
