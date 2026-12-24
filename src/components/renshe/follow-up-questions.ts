import { MessageType } from '@/constants/chat';
import { FollowUpOption, IMessage } from '@/interfaces/database/chat';
import { removeThinkBlocks } from '@/utils/chat';
import { TopicKey } from './topics';

function visibleAnswer(content: string): string {
  return removeThinkBlocks(content)
    .replace(/<[^>]*>/g, '')
    .replace(/&(?:nbsp|#0*160|#x0*a0);/gi, ' ')
    .trim();
}

export function selectFollowUpAnswer(
  messages: IMessage[],
  conversationId: string,
  loadedConversationId?: string,
): { message: IMessage; userQuestions: string[] } | undefined {
  if (!conversationId.trim()) return undefined;

  const belongsToConversation = (message: IMessage) =>
    message.conversationId === undefined
      ? loadedConversationId === conversationId
      : message.conversationId === conversationId;
  const message = messages.at(-1);
  if (
    !message ||
    message.role !== MessageType.Assistant ||
    message.final === false ||
    !belongsToConversation(message)
  ) {
    return undefined;
  }

  const answer = visibleAnswer(message.content);
  if (
    !answer ||
    /^(?:\*\*)?ERROR(?:\*\*)?\s*[:：]/i.test(answer) ||
    /\*\*ERROR\*\*\s*[:：]/i.test(answer)
  ) {
    return undefined;
  }

  const userQuestions = messages
    .slice(0, -1)
    .filter(
      (candidate) =>
        candidate.role === MessageType.User && belongsToConversation(candidate),
    )
    .map((candidate) => candidate.content.trim())
    .filter(Boolean);

  return userQuestions.length ? { message, userQuestions } : undefined;
}

function normalizeQuestion(question: string): string {
  return question
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s?？!！。]+/g, '');
}

function parseOption(value: unknown): FollowUpOption | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const candidate = value as Record<string, unknown>;
  const fields = ['id', 'label', 'question'] as const;
  if (fields.some((field) => typeof candidate[field] !== 'string')) {
    return undefined;
  }

  const id = String(candidate.id).trim();
  const label = String(candidate.label).trim();
  const question = String(candidate.question).trim();
  if (
    !id ||
    id.length > 64 ||
    !label ||
    label.length > 120 ||
    !question ||
    question.length > 500
  ) {
    return undefined;
  }
  return { id, label, question };
}

function classifyTopic(content: string): TopicKey | undefined {
  if (/医保|医疗|就医|报销|门诊|住院|生育|共济/.test(content)) {
    return 'medical';
  }
  if (
    /失业保险|失业金|失业补助|创业|求职|职业培训|技能培训|担保贷款/.test(
      content,
    )
  ) {
    return 'job';
  }
  if (/社保|养老|养老金|退休|社保卡|参保|缴费/.test(content)) {
    return 'social';
  }
  if (/就业|失业|创业|职业|技能|培训|求职|毕业生|担保贷款/.test(content)) {
    return 'job';
  }
  return undefined;
}

const localQuestions: Record<TopicKey | 'general', string[]> = {
  social: [
    '这项社保业务需要满足哪些条件？',
    '需要准备哪些材料，办理步骤是什么？',
    '缴费标准和个人权益记录在哪里查询？',
    '如何联系当地社保经办机构进一步确认？',
  ],
  medical: [
    '这项医保业务需要满足哪些条件？',
    '办理这项医保业务需要准备哪些材料？',
    '具体的办理渠道和步骤是什么？',
    '医保报销进度或办理结果在哪里查询？',
  ],
  job: [
    '这项就业服务的申请条件是什么？',
    '申请时需要准备哪些材料？',
    '具体的办理渠道和步骤是什么？',
    '办理进度和结果可以在哪里查询？',
  ],
  general: [
    '这项业务适用于哪些情况？',
    '办理前需要准备哪些材料？',
    '具体办理步骤和办理渠道是什么？',
    '我还需要补充哪些信息，才能进一步确认？',
  ],
};

export function buildFollowUpOptions(
  message: IMessage,
  userQuestions: string[],
  topic?: TopicKey,
): FollowUpOption[] {
  const rawOptions: unknown = message.follow_up_options;
  if (Array.isArray(rawOptions) && rawOptions.length === 0) return [];

  const serverOptions = Array.isArray(rawOptions)
    ? rawOptions.flatMap((value) => {
        const parsed = parseOption(value);
        return parsed ? [parsed] : [];
      })
    : [];
  const category =
    classifyTopic(userQuestions.at(-1) ?? '') ??
    classifyTopic(visibleAnswer(message.content)) ??
    topic ??
    'general';
  const candidates = serverOptions.length
    ? serverOptions
    : localQuestions[category].map((question, index) => ({
        id: `${category}-${index + 1}`,
        label: question,
        question,
      }));

  const seenIds = new Set<string>();
  const seenQuestions = new Set(userQuestions.map(normalizeQuestion));
  return candidates
    .filter((candidate) => {
      const normalized = normalizeQuestion(candidate.question);
      if (seenIds.has(candidate.id) || seenQuestions.has(normalized)) {
        return false;
      }
      seenIds.add(candidate.id);
      seenQuestions.add(normalized);
      return true;
    })
    .slice(0, 5);
}
