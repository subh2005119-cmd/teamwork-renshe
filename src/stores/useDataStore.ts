import { create } from 'zustand';
import type {
  ChatSession,
  ConsultationRecord,
  PolicyFileItem,
  PolicyItem,
  TeamMember,
  TopicKey,
} from '../types';
import {
  INITIAL_FILES,
  INITIAL_POLICIES,
  INITIAL_RECORDS,
  INITIAL_TEAM,
  buildLocalRagAnswer,
} from '../data/topicFaqs';
import { formatNowTime, generateRecordCode, maskSensitiveText } from '../utils/privacy';

const DATA_STORAGE_KEY = 'renshe_business_data_v1';

const INITIAL_SESSIONS: ChatSession[] = [
  {
    id: 'sess-init-1',
    title: '灵活就业退休办理与养老金咨询',
    topic: 'social',
    createdAt: '2026-12-01 10:42',
    messages: [
      {
        id: 'm-1',
        role: 'user',
        text: '我今年58岁灵活就业交满15年，手机号138****5201，明年退休大概怎么办理？',
        timestamp: '2026-12-01 10:42',
        inputMode: 'voice',
      },
      {
        id: 'm-2',
        role: 'assistant',
        text: '根据邢台市现行政策，灵活就业人员达到法定退休年龄且累计缴费满规定年限的，请提前 1 个月携带身份证、社保卡及人事档案至社区便民服务站或政务大厅人社窗口核验办理退休审批。',
        timestamp: '2026-12-01 10:42',
        citation: {
          docId: 'pol-4',
          docTitle: '邢台市企业职工退休审批及待遇核定便民指引',
          docNo: '邢人社办〔2026〕5号',
          clause: '第二条',
          status: 'active',
          excerpt: '临近法定退休年龄的参保人员，可提前 1 个月携带身份证、社保卡及档案材料至所属社区服务站进行预审。',
        },
        recordId: 'rec-1',
        followUpPrompt: '请问您接下来还需要了解什么？',
        followUps: [
          { action: 'calc', label: '核验法定退休年龄与最低缴费年限', calcTab: 'retire' },
          { action: 'print', label: '打印本次咨询单带去窗口办理' },
          { action: 'close', label: '暂时不需要，谢谢' },
        ],
      },
    ],
  },
  {
    id: 'sess-init-2',
    title: '石家庄住院异地就医备案咨询',
    topic: 'medical',
    createdAt: '2026-12-01 09:15',
    messages: [
      {
        id: 'm-3',
        role: 'user',
        text: '去石家庄住院看病，医保怎么备案才能直接结算？',
        timestamp: '2026-12-01 09:15',
        inputMode: 'text',
      },
      {
        id: 'm-4',
        role: 'assistant',
        text: '参保人可通过“国家医保服务平台”APP、“河北智慧医保”小程序或携带身份证/社保卡到社区便民服务窗口办理异地就医备案，实行承诺制即时生效，持卡或医保码即可在就医地直接结算。',
        timestamp: '2026-12-01 09:15',
        citation: {
          docId: 'pol-2',
          docTitle: '邢台市跨省及省内异地就医直接结算经办规程',
          docNo: '邢医保发〔2025〕21号',
          clause: '第二章第五条',
          status: 'active',
          excerpt: '参保人员可通过国家医保服务平台APP、河北智慧医保小程序或社区医保便民窗口办理异地就医备案。',
        },
        recordId: 'rec-2',
        followUpPrompt: '请问您接下来还需要了解什么？',
        followUps: [
          { action: 'ask', label: '我想进一步了解门诊与住院报销比例' },
          { action: 'print', label: '打印本次咨询单' },
        ],
      },
    ],
  },
];

interface PersistedSlice {
  policies: PolicyItem[];
  files: PolicyFileItem[];
  records: ConsultationRecord[];
  sessions: ChatSession[];
  team: TeamMember[];
  printedCount: number;
}

function loadPersisted(): PersistedSlice {
  try {
    const raw = localStorage.getItem(DATA_STORAGE_KEY);
    if (!raw) {
      return {
        policies: INITIAL_POLICIES,
        files: INITIAL_FILES,
        records: INITIAL_RECORDS,
        sessions: INITIAL_SESSIONS,
        team: INITIAL_TEAM,
        printedCount: 63,
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSlice>;
    return {
      policies: parsed.policies?.length ? parsed.policies : INITIAL_POLICIES,
      files: parsed.files?.length ? parsed.files : INITIAL_FILES,
      records: parsed.records?.length ? parsed.records : INITIAL_RECORDS,
      sessions: parsed.sessions?.length ? parsed.sessions : INITIAL_SESSIONS,
      team: parsed.team?.length ? parsed.team : INITIAL_TEAM,
      printedCount: typeof parsed.printedCount === 'number' ? parsed.printedCount : 63,
    };
  } catch {
    return {
      policies: INITIAL_POLICIES,
      files: INITIAL_FILES,
      records: INITIAL_RECORDS,
      sessions: INITIAL_SESSIONS,
      team: INITIAL_TEAM,
      printedCount: 63,
    };
  }
}

function savePersisted(slice: PersistedSlice) {
  try {
    localStorage.setItem(DATA_STORAGE_KEY, JSON.stringify(slice));
  } catch {
    // ignore storage quota errors
  }
}

interface DataState extends PersistedSlice {
  activeSessionId: string | null;
  activeChatTopic: TopicKey;
  setActiveChatTopic: (topic: TopicKey) => void;
  startNewSession: (topic?: TopicKey) => void;
  selectSession: (sessionId: string) => void;
  askQuestion: (params: {
    question: string;
    topic?: TopicKey;
    inputMode?: 'text' | 'voice' | 'calc';
    stationName?: string;
    startFresh?: boolean;
  }) => { sessionId: string; recordId: string };
  togglePolicyStatus: (policyId: string) => PolicyItem | undefined;
  uploadPolicyFile: (params: {
    fileName: string;
    sizeText: string;
    docNo: string;
    topic: TopicKey;
  }) => { file: PolicyFileItem; policy: PolicyItem };
  deleteRecord: (recordId: string) => void;
  incrementPrintedCount: () => void;
  addTeamMember: (member: Omit<TeamMember, 'id' | 'status'>) => void;
}

const initial = loadPersisted();

export const useDataStore = create<DataState>((set, get) => ({
  ...initial,
  activeSessionId: null,
  activeChatTopic: 'social',

  setActiveChatTopic: (topic) => set({ activeChatTopic: topic }),

  startNewSession: (topic) =>
    set((s) => ({
      activeSessionId: null,
      activeChatTopic: topic || s.activeChatTopic,
    })),

  selectSession: (sessionId) => {
    const found = get().sessions.find((s) => s.id === sessionId);
    if (found) {
      set({ activeSessionId: found.id, activeChatTopic: found.topic });
    }
  },

  askQuestion: ({ question, topic, inputMode = 'text', stationName = '清风社区便民服务站', startFresh = false }) => {
    const state = get();
    const { masked, foundTag } = maskSensitiveText(question.trim());
    const rag = buildLocalRagAnswer(masked, state.policies, topic || state.activeChatTopic);
    const now = formatNowTime();
    const recId = `rec-${Date.now()}`;

    let targetSessionId = startFresh ? null : state.activeSessionId;
    let nextSessions = [...state.sessions];

    if (!targetSessionId || !nextSessions.some((s) => s.id === targetSessionId)) {
      targetSessionId = `sess-${Date.now()}`;
      nextSessions = [
        {
          id: targetSessionId,
          title: masked.slice(0, 22) + (masked.length > 22 ? '…' : ''),
          topic: rag.topic,
          createdAt: now,
          messages: [],
        },
        ...nextSessions,
      ];
    }

    const userMsg = {
      id: `msg-u-${Date.now()}`,
      role: 'user' as const,
      text: masked,
      timestamp: now,
      inputMode,
    };

    const botMsg = {
      id: `msg-a-${Date.now() + 1}`,
      role: 'assistant' as const,
      text: rag.answer,
      timestamp: now,
      citation: rag.matchedPolicy
        ? {
            docId: rag.matchedPolicy.id,
            docTitle: rag.matchedPolicy.title,
            docNo: rag.matchedPolicy.docNo,
            clause: '正文相关条款',
            status: rag.matchedPolicy.status,
            excerpt: rag.matchedPolicy.excerpt,
          }
        : undefined,
      followUpPrompt: rag.followUpPrompt,
      followUps: rag.followUps,
      recordId: recId,
    };

    nextSessions = nextSessions.map((sess) =>
      sess.id === targetSessionId
        ? { ...sess, topic: rag.topic, messages: [...sess.messages, userMsg, botMsg] }
        : sess
    );

    const newRecord: ConsultationRecord = {
      id: recId,
      code: generateRecordCode(),
      sessionId: targetSessionId,
      topic: rag.topic,
      inputMode,
      question: masked,
      answer: rag.answer,
      citationDocNo: rag.matchedPolicy?.docNo,
      citationTitle: rag.matchedPolicy?.title,
      maskedPrivacyTag: foundTag,
      stationName,
      createdAt: now,
    };

    const nextRecords = [newRecord, ...state.records];

    const slice: PersistedSlice = {
      policies: state.policies,
      files: state.files,
      records: nextRecords,
      sessions: nextSessions,
      team: state.team,
      printedCount: state.printedCount,
    };
    savePersisted(slice);

    set({
      sessions: nextSessions,
      records: nextRecords,
      activeSessionId: targetSessionId,
      activeChatTopic: rag.topic,
    });

    return { sessionId: targetSessionId, recordId: recId };
  },

  togglePolicyStatus: (policyId) => {
    const state = get();
    let updated: PolicyItem | undefined;
    const nextPolicies = state.policies.map((p) => {
      if (p.id === policyId) {
        updated = { ...p, status: p.status === 'active' ? 'deprecated' : 'active' };
        return updated;
      }
      return p;
    });
    savePersisted({
      policies: nextPolicies,
      files: state.files,
      records: state.records,
      sessions: state.sessions,
      team: state.team,
      printedCount: state.printedCount,
    });
    set({ policies: nextPolicies });
    return updated;
  },

  uploadPolicyFile: ({ fileName, sizeText, docNo, topic }) => {
    const state = get();
    const topicName = topic === 'medical' ? '医保服务' : topic === 'job' ? '就业创业' : '社保服务';
    const nowDate = formatNowTime().slice(0, 10);
    const polId = `pol-${Date.now()}`;
    const fileId = `file-${Date.now()}`;
    const cleanTitle = fileName.replace(/\.(pdf|docx?|xlsx?|html?|txt)$/i, '');
    const chunks = Math.floor(15 + Math.random() * 28);

    const newPolicy: PolicyItem = {
      id: polId,
      title: cleanTitle,
      docNo: docNo.trim() || `邢人社发〔2026〕${Math.floor(20 + Math.random() * 60)}号`,
      topic,
      topicName,
      chunks,
      status: 'active',
      effectiveDate: nowDate,
      summary: `由官方政策文件《${fileName}》自动解析生成，已同步纳入${topicName}现行有效知识清单。`,
      excerpt: `本文件已由系统完成分段清洗与知识整理，共提取 ${chunks} 条政策条文供智能问答实时引用。`,
      sourceFileId: fileId,
    };

    const newFile: PolicyFileItem = {
      id: fileId,
      fileName,
      docNo: newPolicy.docNo,
      topic,
      topicName,
      sizeText,
      uploadedAt: nowDate,
      chunks,
      status: 'active',
      linkedPolicyId: polId,
    };

    const nextPolicies = [newPolicy, ...state.policies];
    const nextFiles = [newFile, ...state.files];
    savePersisted({
      policies: nextPolicies,
      files: nextFiles,
      records: state.records,
      sessions: state.sessions,
      team: state.team,
      printedCount: state.printedCount,
    });
    set({ policies: nextPolicies, files: nextFiles });
    return { file: newFile, policy: newPolicy };
  },

  deleteRecord: (recordId) => {
    const state = get();
    const nextRecords = state.records.filter((r) => r.id !== recordId);
    savePersisted({
      policies: state.policies,
      files: state.files,
      records: nextRecords,
      sessions: state.sessions,
      team: state.team,
      printedCount: state.printedCount,
    });
    set({ records: nextRecords });
  },

  incrementPrintedCount: () => {
    const state = get();
    const nextCount = state.printedCount + 1;
    savePersisted({
      policies: state.policies,
      files: state.files,
      records: state.records,
      sessions: state.sessions,
      team: state.team,
      printedCount: nextCount,
    });
    set({ printedCount: nextCount });
  },

  addTeamMember: (member) => {
    const state = get();
    const nextTeam: TeamMember[] = [
      ...state.team,
      { ...member, id: `tm-${Date.now()}`, status: '正常' },
    ];
    savePersisted({
      policies: state.policies,
      files: state.files,
      records: state.records,
      sessions: state.sessions,
      team: nextTeam,
      printedCount: state.printedCount,
    });
    set({ team: nextTeam });
  },
}));
