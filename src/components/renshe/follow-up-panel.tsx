import { FollowUpOption } from '@/interfaces/database/chat';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FollowUpPanelProps {
  options: FollowUpOption[];
  disabled?: boolean;
  disabledReason?: string;
  onSelect(option: FollowUpOption): Promise<boolean> | boolean;
}

export function FollowUpPanel({
  options,
  disabled = false,
  disabledReason,
  onSelect,
}: FollowUpPanelProps) {
  const [dismissed, setDismissed] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const selectionLocked = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const handleSelect = async (option: FollowUpOption) => {
    if (disabled || selectionLocked.current) return;
    selectionLocked.current = true;
    setPending(true);
    setError('');
    try {
      const sent = await onSelect(option);
      if (mounted.current) {
        if (sent) setDismissed(true);
        else setError('问题未能发送，请重试。');
      }
    } catch {
      if (mounted.current) setError('问题未能发送，请重试。');
    } finally {
      selectionLocked.current = false;
      if (mounted.current) setPending(false);
    }
  };

  if (dismissed || options.length === 0) return null;

  return (
    <section
      aria-label="猜你想问"
      className="mt-4 rounded-2xl border border-border-button p-4"
    >
      <h3 className="flex items-center gap-2 text-sm font-semibold text-text-primary">
        <MessageCircle className="size-4" aria-hidden="true" />
        猜你想问
      </h3>
      <p className="mb-3 mt-1 text-xs text-text-secondary">
        选择一个问题，继续咨询
      </p>
      <div className="space-y-2">
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="gov-question-option"
            disabled={disabled || pending}
            onClick={() => handleSelect(option)}
          >
            <span>{option.label}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </button>
        ))}
      </div>
      {pending && (
        <p role="status" className="mt-3 text-xs text-text-secondary">
          正在发送，请稍候…
        </p>
      )}
      {disabled && disabledReason && (
        <p className="mt-3 text-xs text-text-secondary">{disabledReason}</p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-xs text-red-600">
          {error}
        </p>
      )}
      <button
        type="button"
        className="mt-3 text-xs text-text-secondary underline-offset-4 hover:underline disabled:opacity-50"
        disabled={disabled || pending}
        onClick={() => setDismissed(true)}
      >
        暂不选择
      </button>
    </section>
  );
}
