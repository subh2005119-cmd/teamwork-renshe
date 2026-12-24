/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { MessageType } from '@/constants/chat';
import { FollowUpOption, IMessage } from '@/interfaces/database/chat';
import { sanitizeMessagesForRequest } from '@/utils/chat';
import {
  buildFollowUpOptions,
  selectFollowUpAnswer,
} from '../follow-up-questions';

const user = (
  content = '我想了解社保参保条件',
  conversationId = 'current',
): IMessage => ({
  id: 'round-one',
  role: MessageType.User,
  content,
  conversationId,
});

const assistant = (overrides: Partial<IMessage> = {}): IMessage => ({
  id: 'round-one',
  role: MessageType.Assistant,
  content: '可以先核对参保条件，再准备申请材料。',
  conversationId: 'current',
  ...overrides,
});

const option = (
  id: string,
  question = `进一步介绍问题${id}？`,
): FollowUpOption => ({
  id,
  label: `继续了解${id}`,
  question,
});

describe('follow-up answer selection', () => {
  it('selects only the last assistant and gathers user questions in this conversation', () => {
    const latest = assistant({ id: 'round-two', final: true });
    expect(
      selectFollowUpAnswer(
        [
          user('历史问题', 'other'),
          user(),
          assistant(),
          user('缴费标准怎么查？'),
          latest,
        ],
        'current',
      ),
    ).toEqual({
      message: latest,
      userQuestions: ['我想了解社保参保条件', '缴费标准怎么查？'],
    });
  });

  it.each([
    '',
    '   ',
    '<think>正在分析用户情况</think>',
    '<think>尚未结束的推理',
    '<div> </div>',
    '**ERROR**: 模型不可用',
    'ERROR: 请求失败',
    '先核对参保条件。**ERROR**: ERROR_CONNECTION - network disconnected',
  ])(
    'does not revive an older answer when the latest answer is invalid: %p',
    (content) => {
      expect(
        selectFollowUpAnswer(
          [user(), assistant(), assistant({ id: 'newest', content })],
          'current',
        ),
      ).toBeUndefined();
    },
  );

  it('requires an earlier user question and a completed answer', () => {
    expect(selectFollowUpAnswer([assistant()], 'current')).toBeUndefined();
    expect(
      selectFollowUpAnswer([user(), assistant({ final: false })], 'current'),
    ).toBeUndefined();
    expect(
      selectFollowUpAnswer([user(), assistant(), user('新问题')], 'current'),
    ).toBeUndefined();
    expect(selectFollowUpAnswer([user(), assistant()], '')).toBeUndefined();
  });

  it('accepts old history without conversationId only after that history is loaded for this conversation', () => {
    const history = [user(), assistant()].map((message) => {
      const copy = { ...message };
      delete copy.conversationId;
      return copy;
    });
    expect(selectFollowUpAnswer(history, 'current', 'current')?.message).toBe(
      history[1],
    );
    expect(selectFollowUpAnswer(history, 'current', 'other')).toBeUndefined();
    expect(selectFollowUpAnswer(history, 'current')).toBeUndefined();
  });

  it('never accepts an explicit foreign conversation even if the loaded history id matches', () => {
    expect(
      selectFollowUpAnswer(
        [user(), assistant({ conversationId: 'other' })],
        'current',
        'current',
      ),
    ).toBeUndefined();
    expect(
      selectFollowUpAnswer(
        [user('其他会话的问题', 'other'), assistant()],
        'current',
      ),
    ).toBeUndefined();
  });

  it('keeps valid content after hidden reasoning without rejecting ordinary error-related advice', () => {
    const message = assistant({
      content: '<think>内部推理</think>缴费信息错误时，可以先核对身份信息。',
    });
    expect(selectFollowUpAnswer([user(), message], 'current')?.message).toBe(
      message,
    );
  });
});

describe('follow-up options', () => {
  it('prefers valid server choices over local templates and preserves separate labels and questions', () => {
    const choices = [option('one', '请介绍参保登记的具体步骤。')];
    expect(
      buildFollowUpOptions(
        assistant({ follow_up_options: choices }),
        [],
        'medical',
      ),
    ).toEqual(choices);
  });

  it('honours an explicit empty server list', () => {
    expect(
      buildFollowUpOptions(assistant({ follow_up_options: [] }), []),
    ).toEqual([]);
  });

  it('filters repeated ids, equivalent questions and questions already asked', () => {
    const choices = [
      option('asked', '缴费标准怎么查？'),
      option('one', '如何办理转移？'),
      option('one', '准备什么材料？'),
      option('duplicate', ' 如何办理转移? '),
      option('two', '在哪里咨询？'),
    ];
    expect(
      buildFollowUpOptions(assistant({ follow_up_options: choices }), [
        ' 缴费标准怎么查? ',
      ]),
    ).toEqual([choices[1], choices[4]]);
  });

  it('does not replace valid server choices with templates when all of them were already asked', () => {
    expect(
      buildFollowUpOptions(
        assistant({ follow_up_options: [option('asked', '在哪里咨询？')] }),
        ['在哪里咨询？'],
      ),
    ).toEqual([]);
  });

  it('limits accepted choices to five', () => {
    const choices = Array.from({ length: 8 }, (_, index) =>
      option(String(index)),
    );
    expect(
      buildFollowUpOptions(assistant({ follow_up_options: choices }), []),
    ).toEqual(choices.slice(0, 5));
  });

  it('validates unknown server structure and lengths, falling back when no valid choice remains', () => {
    const malformed: unknown[] = [
      null,
      'raw question',
      {},
      { id: 'empty', label: '', question: '问题' },
      { id: 42, label: '标题', question: '问题' },
      { id: 'x'.repeat(65), label: '标题', question: '问题' },
      { id: 'long-label', label: '字'.repeat(121), question: '问题' },
      { id: 'long-question', label: '标题', question: '字'.repeat(501) },
    ];
    const message = Object.assign(assistant(), {
      follow_up_options: malformed,
    });
    const result = buildFollowUpOptions(message, ['医保报销怎么办？']);
    expect(result.length).toBeGreaterThanOrEqual(3);
    expect(result.length).toBeLessThanOrEqual(5);
    expect(result.every((choice) => choice.id.startsWith('medical-'))).toBe(
      true,
    );
  });

  it('accepts the documented maximum lengths and trims surrounding whitespace', () => {
    const choice = {
      id: 'x'.repeat(64),
      label: '字'.repeat(120),
      question: '问'.repeat(500),
    };
    expect(
      buildFollowUpOptions(
        assistant({
          follow_up_options: [{ ...choice, label: ` ${choice.label} ` }],
        }),
        [],
      ),
    ).toEqual([choice]);
  });

  it('classifies the most recent user question before the answer or topic hint', () => {
    const result = buildFollowUpOptions(
      assistant(),
      ['我想了解养老金', '异地就医如何报销？'],
      'job',
    );
    expect(result.every((choice) => choice.id.startsWith('medical-'))).toBe(
      true,
    );
  });

  it.each([
    ['失业保险缴费多久才能领取失业金？', 'job'],
    ['失业保险缴费标准', 'job'],
    ['灵活就业人员如何办理参保？', 'social'],
    ['灵活就业人员养老金领取条件', 'social'],
    ['就业补贴申请', 'job'],
  ])(
    'classifies the requested service before general employment wording: %s',
    (question, topic) => {
      const result = buildFollowUpOptions(assistant(), [question]);
      expect(result.length).toBeGreaterThan(0);
      expect(result.every((choice) => choice.id.startsWith(`${topic}-`))).toBe(
        true,
      );
    },
  );

  it('uses answer context, an explicit topic hint, then general questions as fallbacks', () => {
    expect(
      buildFollowUpOptions(assistant({ content: '可以咨询职业培训补贴。' }), [
        '请详细说明',
      ]).every((choice) => choice.id.startsWith('job-')),
    ).toBe(true);
    expect(
      buildFollowUpOptions(
        assistant({ content: '可以继续咨询。' }),
        ['请详细说明'],
        'medical',
      ).every((choice) => choice.id.startsWith('medical-')),
    ).toBe(true);
    expect(
      buildFollowUpOptions(assistant({ content: '可以继续咨询。' }), [
        '请详细说明',
      ]).every((choice) => choice.id.startsWith('general-')),
    ).toBe(true);
  });

  it('does not mutate server input and omits already asked local templates', () => {
    const message = assistant();
    const initial = buildFollowUpOptions(message, []);
    const withoutAsked = buildFollowUpOptions(message, [initial[0].question]);
    expect(
      withoutAsked.some((choice) => choice.question === initial[0].question),
    ).toBe(false);
    expect(message).toEqual(assistant());
  });

  it('removes recommendation metadata from outgoing history while keeping message identity and content', () => {
    const message = assistant({ follow_up_options: [option('one')] });
    const [requestMessage] = sanitizeMessagesForRequest([message]);
    expect(requestMessage).toEqual({
      id: message.id,
      role: message.role,
      content: message.content,
    });
    expect(message.follow_up_options).toEqual([option('one')]);
  });
});
