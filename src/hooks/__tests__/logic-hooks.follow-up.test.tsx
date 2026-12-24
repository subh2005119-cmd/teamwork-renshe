/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { MessageType } from '@/constants/chat';
import { FollowUpOption, IMessage } from '@/interfaces/database/chat';
import { act, renderHook } from '@testing-library/react';
import { useSelectDerivedMessages } from '../logic-hooks';

jest.mock('eventsource-parser/stream', () => ({}));

const oldOptions: FollowUpOption[] = [
  { id: 'old', label: '旧申请材料', question: '旧回答需要哪些申请材料？' },
];
const newOptions: FollowUpOption[] = [
  { id: 'new', label: '新办理流程', question: '新回答对应的办理流程是什么？' },
];

function renderRegeneration(options: FollowUpOption[]) {
  const originalQuestion: IMessage = {
    id: 'original-question',
    role: MessageType.User,
    content: '灵活就业人员怎么参加社保？',
    conversationId: 'conversation-one',
  };
  const originalAnswer: IMessage = {
    id: originalQuestion.id,
    role: MessageType.Assistant,
    content: '旧回答正文',
    conversationId: 'conversation-one',
    final: true,
    follow_up_options: options,
  };
  const { result } = renderHook(() => useSelectDerivedMessages());
  act(() => {
    result.current.setDerivedMessages([originalQuestion, originalAnswer]);
  });
  act(() => {
    result.current.removeMessagesAfterCurrentMessage(originalQuestion.id);
  });
  return { result, originalQuestion };
}

describe('regenerated answers reset follow-up metadata', () => {
  it.each([
    { description: 'old server choices', options: oldOptions },
    { description: 'an old empty array', options: [] },
  ])(
    'clears $description before a new answer without recommendations arrives',
    ({ options }) => {
      const { result, originalQuestion } = renderRegeneration(options);

      expect(result.current.derivedMessages[1]).toMatchObject({
        content: '',
        final: false,
      });
      expect(
        result.current.derivedMessages[1].follow_up_options,
      ).toBeUndefined();

      act(() => {
        result.current.addNewestAnswer({
          id: 'regenerated-answer',
          answer: '重新生成的新正文',
          final: true,
        });
      });

      expect(result.current.derivedMessages).toEqual([
        originalQuestion,
        expect.objectContaining({
          id: 'regenerated-answer',
          role: MessageType.Assistant,
          content: '重新生成的新正文',
          final: true,
        }),
      ]);
      expect(
        result.current.derivedMessages[1].follow_up_options,
      ).toBeUndefined();
    },
  );

  it('preserves new server choices from the final regenerated frame', () => {
    const { result, originalQuestion } = renderRegeneration(oldOptions);

    act(() => {
      result.current.addNewestAnswer({
        id: 'regenerated-answer',
        answer: '重新生成的新正文',
        final: true,
        follow_up_options: newOptions,
      });
    });

    expect(result.current.derivedMessages).toEqual([
      originalQuestion,
      expect.objectContaining({
        id: 'regenerated-answer',
        role: MessageType.Assistant,
        content: '重新生成的新正文',
        final: true,
        follow_up_options: newOptions,
      }),
    ]);
  });
});
