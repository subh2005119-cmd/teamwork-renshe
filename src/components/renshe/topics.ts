export const TOPICS = {
  social: {
    label: '社保服务',
    description: '参保缴费、退休办理与社保关系转移',
    questions: [
      '灵活就业养老保险怎么选档缴费？',
      '退休办理需要满足什么条件、准备哪些材料？',
      '养老金待遇如何核定？',
      '社保关系如何跨省转移？',
      '社保卡如何申领、挂失和补办？',
    ],
  },
  medical: {
    label: '医保服务',
    description: '异地就医、医保报销与家庭共济',
    questions: [
      '外地住院医保怎么备案直接结算？',
      '门诊与住院医保报销比例是多少？',
      '城乡居民医保缴费标准是什么？',
      '生育津贴需要如何申领？',
      '医保个人账户家庭共济如何绑定？',
    ],
  },
  job: {
    label: '就业创业',
    description: '失业保障、就业补贴与职业技能培训',
    questions: [
      '失业保险金最多能领几个月？',
      '高校毕业生可以申请哪些就业创业补贴？',
      '免费职业技能培训如何报名？',
      '失业登记与就业困难认定怎么办理？',
      '创业担保贷款需要什么条件和材料？',
    ],
  },
} as const;

export type TopicKey = keyof typeof TOPICS;
export type ChatHandoff = { draft?: string; topic?: TopicKey };

export function readChatHandoff(state: unknown): ChatHandoff {
  if (!state || typeof state !== 'object') return {};
  const candidate = state as Record<string, unknown>;
  const topic = candidate.topic;
  return {
    draft: typeof candidate.draft === 'string' ? candidate.draft : undefined,
    topic:
      topic === 'social' || topic === 'medical' || topic === 'job'
        ? topic
        : undefined,
  };
}
