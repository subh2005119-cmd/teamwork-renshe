/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { readChatHandoff } from '../topics';

describe('chat handoff boundary', () => {
  it.each([null, undefined, '', 42, true])(
    'ignores non-object navigation state %p',
    (state) => {
      expect(readChatHandoff(state)).toEqual({});
    },
  );

  it('preserves the question as plain text and accepts a supported topic', () => {
    const draft = '我想咨询医保报销，家庭成员信息需要提交吗？';
    expect(readChatHandoff({ draft, topic: 'medical' })).toEqual({
      draft,
      topic: 'medical',
    });
  });

  it('drops invalid fields without admitting arbitrary route state', () => {
    expect(
      readChatHandoff({
        draft: { message: 'invalid' },
        topic: 'admin',
        role: 'admin',
      }),
    ).toEqual({ draft: undefined, topic: undefined });
  });
});
