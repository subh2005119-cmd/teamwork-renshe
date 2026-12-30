import {
  isNewsTopicKey,
  NEWS_TOPICS,
  NewsTopicKey,
  RENSHE_NEWS_ARTICLES,
} from '@/data/renshe-news';
import { Header } from '@/layouts/next-header';
import { Routes } from '@/routes';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Newspaper,
  Tag,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';

const TOPIC_KEYS: NewsTopicKey[] = ['social', 'medical', 'employment'];

const TOPIC_TAG_CLASS: Record<NewsTopicKey, string> = {
  social: 'border border-[#b9daf8] bg-[#e5f2ff] text-[#1558a0]',
  medical: 'border border-[#ade3d5] bg-[#dff7f0] text-[#0f766e]',
  employment: 'border border-[#cfc6fb] bg-[#ece8ff] text-[#5b47b0]',
};

export default function NewsPage() {
  const { topic: rawTopic } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeTopic: NewsTopicKey = isNewsTopicKey(rawTopic)
    ? rawTopic
    : 'social';
  const topicMeta = NEWS_TOPICS[activeTopic];

  const articles = useMemo(
    () => RENSHE_NEWS_ARTICLES.filter((item) => item.topic === activeTopic),
    [activeTopic],
  );

  const selectedArticleId = searchParams.get('article') || articles[0]?.id;
  const activeArticle =
    articles.find((item) => item.id === selectedArticleId) || articles[0];
  const hasExplicitArticle = Boolean(searchParams.get('article'));
  const [mobileView, setMobileView] = useState<'list' | 'detail'>(() =>
    hasExplicitArticle ? 'detail' : 'list',
  );
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setMobileView(searchParams.get('article') ? 'detail' : 'list');
    mainRef.current?.scrollTo({ top: 0 });
  }, [activeTopic, searchParams]);

  const handleSelectTopic = (nextTopic: NewsTopicKey) => {
    setMobileView('list');
    navigate(`/news/${nextTopic}`);
  };

  const handleSelectArticle = (articleId: string) => {
    setMobileView('detail');
    setSearchParams({ article: articleId });
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBackToList = () => {
    setMobileView('list');
    if (searchParams.get('article')) {
      setSearchParams({});
    }
    mainRef.current?.scrollTo({ top: 0 });
  };

  return (
    <section className="gov-app flex h-full min-h-0 flex-col">
      <Header />
      <main
        ref={mainRef}
        className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 overflow-auto px-3 py-3.5 sm:gap-4 sm:px-6 sm:py-5"
      >
        <div className="gov-surface flex flex-wrap items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 sm:gap-3 sm:px-5 sm:py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {TOPIC_KEYS.map((key) => {
              const meta = NEWS_TOPICS[key];
              const selected = key === activeTopic;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectTopic(key)}
                  className="gov-entry-tab"
                >
                  <Newspaper className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => navigate(Routes.Root)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-white px-4 py-2 text-xs font-semibold text-[#1558a0] transition hover:bg-[#eaf3fb]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>返回大厅</span>
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
          <aside
            className={`gov-surface flex-col gap-3 rounded-2xl p-3.5 sm:p-4 lg:col-span-5 ${
              mobileView === 'detail' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <div className="border-b border-[var(--gov-border)] pb-3">
              <h1 className="text-base font-bold text-[var(--gov-text)]">
                {topicMeta.label}
              </h1>
              <p className="mt-1 text-xs text-[var(--gov-muted)]">
                {topicMeta.subtitle}
              </p>
            </div>
            <div className="space-y-2.5">
              {articles.map((article) => {
                const isSelected = activeArticle?.id === article.id;
                return (
                  <button
                    key={article.id}
                    type="button"
                    onClick={() => handleSelectArticle(article.id)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-[#2979c2] bg-[#ecf5fd] shadow-sm'
                        : 'border-[var(--gov-border)] bg-white hover:border-[#8dbce8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold ${TOPIC_TAG_CLASS[activeTopic]}`}
                      >
                        {article.tag}
                      </span>
                      <span className="flex items-center gap-1 text-[var(--gov-muted)]">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {article.date}
                      </span>
                    </div>
                    <h2 className="mt-2 text-sm font-bold leading-snug text-[var(--gov-text)]">
                      {article.title}
                    </h2>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--gov-muted)]">
                      {article.summary}
                    </p>
                    <div className="mt-2 flex items-center justify-end text-xs font-medium text-[#1558a0]">
                      <span>阅读详情</span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          <article
            className={`gov-surface rounded-2xl p-4 sm:p-8 lg:col-span-7 ${
              mobileView === 'list' ? 'hidden lg:block' : 'block'
            }`}
          >
            <div className="mb-4 flex items-center justify-between border-b border-[var(--gov-border)] pb-3 lg:hidden">
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--gov-border)] bg-[#f4f9fd] px-3 py-1.5 text-xs font-semibold text-[#1558a0] hover:bg-[#dceeff]"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>返回资讯列表</span>
              </button>
              <span className="text-xs text-[var(--gov-muted)]">
                {topicMeta.shortLabel}
              </span>
            </div>
            {activeArticle ? (
              <div className="space-y-5">
                <div className="border-b border-[var(--gov-border)] pb-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold ${TOPIC_TAG_CLASS[activeTopic]}`}
                    >
                      <Tag className="h-3 w-3" aria-hidden="true" />
                      {topicMeta.shortLabel} · {activeArticle.tag}
                    </span>
                    <span className="text-[var(--gov-muted)]">
                      发布日期：{activeArticle.date}
                    </span>
                    <span className="text-[var(--gov-muted)]">
                      来源：{activeArticle.source}
                    </span>
                  </div>
                  <h2 className="mt-3 text-xl font-bold leading-snug text-[var(--gov-text)] sm:text-2xl">
                    {activeArticle.title}
                  </h2>
                </div>

                <div className="rounded-xl border border-[#c4daee] bg-[#f4f9fd] p-4 text-sm leading-relaxed text-[#2c4763]">
                  <span className="font-semibold text-[#1558a0]">摘要：</span>
                  {activeArticle.summary}
                </div>

                <div className="space-y-4 text-sm leading-7 text-[var(--gov-text)] sm:text-base sm:leading-8">
                  {activeArticle.paragraphs.map((paragraph, idx) => (
                    <p key={idx} className="indent-7">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </div>
            ) : (
              <p className="py-12 text-center text-sm text-[var(--gov-muted)]">
                暂无该专题资讯。
              </p>
            )}
          </article>
        </div>
      </main>
    </section>
  );
}
