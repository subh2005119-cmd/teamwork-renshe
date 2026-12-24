import { ArrowRight, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { TOPICS, TopicKey } from './topics';

export function TopicGuide({
  initialTopic = 'social',
  onSelectQuestion,
  disabled,
}: {
  initialTopic?: TopicKey;
  onSelectQuestion(question: string): void;
  disabled?: boolean;
}) {
  const [topic, setTopic] = useState<TopicKey>(initialTopic);
  return (
    <section className="gov-topic-guide" aria-label="常见业务问题">
      <div className="flex flex-wrap gap-2" role="group" aria-label="业务分类">
        {(Object.keys(TOPICS) as TopicKey[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={topic === key}
            className="gov-topic-tab"
            onClick={() => setTopic(key)}
          >
            {TOPICS[key].label}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-2xl border border-border-button p-4">
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-text-primary">
          <MessageCircle className="size-4" aria-hidden="true" />
          您可以这样问
        </p>
        <div className="space-y-2">
          {TOPICS[topic].questions.map((question) => (
            <button
              key={question}
              type="button"
              disabled={disabled}
              onClick={() => onSelectQuestion(question)}
              className="gov-question-option"
            >
              <span>{question}</span>
              <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
