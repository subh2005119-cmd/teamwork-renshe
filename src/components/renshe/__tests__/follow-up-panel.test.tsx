/* eslint-disable check-file/folder-naming-convention -- Jest test discovery uses __tests__. */
/* eslint-env jest */
import { FollowUpOption } from '@/interfaces/database/chat';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { FollowUpPanel } from '../follow-up-panel';

const choices: FollowUpOption[] = [
  {
    id: 'payment',
    label: '我想进一步了解缴费标准',
    question: '请进一步介绍缴费标准。',
  },
  {
    id: 'materials',
    label: '需要准备哪些材料？',
    question: '请列出需要准备的材料。',
  },
];

describe('follow-up panel', () => {
  it('shows plain text choices and passes the complete selected option to the caller', async () => {
    const onSelect = jest.fn(() => true);
    render(<FollowUpPanel options={choices} onSelect={onSelect} />);
    expect(
      screen.getByRole('heading', { name: '猜你想问' }),
    ).toBeInTheDocument();
    expect(screen.getByText('选择一个问题，继续咨询')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: choices[0].label }));
    expect(onSelect).toHaveBeenCalledWith(choices[0]);
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: '猜你想问' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('locks synchronously against repeated clicks while sending and prevents other selections', async () => {
    let finish: (result: boolean) => void = () => undefined;
    const pending = new Promise<boolean>((resolve) => {
      finish = resolve;
    });
    const onSelect = jest.fn(() => pending);
    render(<FollowUpPanel options={choices} onSelect={onSelect} />);
    const first = screen.getByRole('button', { name: choices[0].label });
    act(() => {
      fireEvent.click(first);
      fireEvent.click(first);
    });
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(first).toBeDisabled();
    expect(
      screen.getByRole('button', { name: choices[1].label }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: '暂不选择' })).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('正在发送');
    await act(async () => finish(true));
    expect(
      screen.queryByRole('region', { name: '猜你想问' }),
    ).not.toBeInTheDocument();
  });

  it('honours the caller disabled state and explains it without sending', () => {
    const onSelect = jest.fn(() => true);
    render(
      <FollowUpPanel
        options={choices}
        disabled
        disabledReason="正在回答，请稍候"
        onSelect={onSelect}
      />,
    );
    const first = screen.getByRole('button', { name: choices[0].label });
    expect(first).toBeDisabled();
    fireEvent.click(first);
    expect(onSelect).not.toHaveBeenCalled();
    expect(screen.getByText('正在回答，请稍候')).toBeInTheDocument();
  });

  it('shows a retry message and re-enables choices when selection returns false', async () => {
    const onSelect = jest
      .fn()
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);
    render(<FollowUpPanel options={choices} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: choices[0].label }));
    expect(await screen.findByRole('alert')).toHaveTextContent('请重试');
    expect(
      screen.getByRole('button', { name: choices[0].label }),
    ).toBeEnabled();
    fireEvent.click(screen.getByRole('button', { name: choices[0].label }));
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: '猜你想问' }),
      ).not.toBeInTheDocument(),
    );
    expect(onSelect).toHaveBeenCalledTimes(2);
  });

  it('handles a rejected selection without an unhandled rejection and allows retry', async () => {
    const onSelect = jest
      .fn()
      .mockRejectedValueOnce(new Error('unavailable'))
      .mockResolvedValueOnce(true);
    render(<FollowUpPanel options={choices} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole('button', { name: choices[1].label }));
    expect(await screen.findByRole('alert')).toHaveTextContent('请重试');
    fireEvent.click(screen.getByRole('button', { name: choices[1].label }));
    await waitFor(() =>
      expect(
        screen.queryByRole('region', { name: '猜你想问' }),
      ).not.toBeInTheDocument(),
    );
  });

  it('dismisses only this panel instance and never sends for the defer action', () => {
    const onSelect = jest.fn(() => true);
    const { rerender } = render(
      <FollowUpPanel
        key="conversation:first"
        options={choices}
        onSelect={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '暂不选择' }));
    expect(
      screen.queryByRole('region', { name: '猜你想问' }),
    ).not.toBeInTheDocument();
    rerender(
      <FollowUpPanel
        key="conversation:first"
        options={choices}
        onSelect={onSelect}
      />,
    );
    expect(
      screen.queryByRole('region', { name: '猜你想问' }),
    ).not.toBeInTheDocument();
    rerender(
      <FollowUpPanel
        key="conversation:second"
        options={choices}
        onSelect={onSelect}
      />,
    );
    expect(
      screen.getByRole('region', { name: '猜你想问' }),
    ).toBeInTheDocument();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('renders server labels as text rather than HTML', () => {
    const label = '<img src=x onerror="alert(1)">';
    const { container } = render(
      <FollowUpPanel
        options={[{ ...choices[0], label }]}
        onSelect={() => true}
      />,
    );
    expect(screen.getByRole('button', { name: label })).toHaveTextContent(
      label,
    );
    expect(container.querySelector('img')).toBeNull();
  });

  it('does not render an empty choice list', () => {
    render(<FollowUpPanel options={[]} onSelect={() => true} />);
    expect(
      screen.queryByRole('region', { name: '猜你想问' }),
    ).not.toBeInTheDocument();
  });
});
