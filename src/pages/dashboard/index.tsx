import {
  IconChatBadge,
  IconGuideBadge,
  IconPrintBadge,
  IconSocialTopic,
} from '@/components/renshe/service-icons';
import {
  NewsTopicKey,
  RENSHE_NEWS_ARTICLES,
} from '@/data/renshe-news';
import { Header } from '@/layouts/next-header';
import { Routes } from '@/routes';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';

const NEWS_TOPIC_STYLES: Record<
  NewsTopicKey,
  {
    shortTitle: string;
    topBar: string;
    barColor: string;
    dotColor: string;
    tagClass: string;
  }
> = {
  social: {
    shortTitle: '社保资讯',
    topBar: 'from-[#2979c2] to-[#4a9fe0]',
    barColor: 'bg-[#2979c2]',
    dotColor: 'bg-[#2979c2]',
    tagClass: 'border border-[#b9daf8] bg-[#e5f2ff] text-[#1558a0]',
  },
  medical: {
    shortTitle: '医保资讯',
    topBar: 'from-[#0f8a7e] to-[#2eb8a6]',
    barColor: 'bg-[#0f8a7e]',
    dotColor: 'bg-[#0f8a7e]',
    tagClass: 'border border-[#ade3d5] bg-[#dff7f0] text-[#0f766e]',
  },
  employment: {
    shortTitle: '就业资讯',
    topBar: 'from-[#5648b8] to-[#7c6ee0]',
    barColor: 'bg-[#5648b8]',
    dotColor: 'bg-[#5b47b0]',
    tagClass: 'border border-[#cfc6fb] bg-[#ece8ff] text-[#5b47b0]',
  },
};

const NEWS_TOPIC_ORDER: NewsTopicKey[] = ['social', 'medical', 'employment'];

const CORE_SERVICES = [
  {
    key: 'general',
    title: '人社智能问答',
    badge: '综合入口',
    description: '社保医保就业政策一站式解答',
    tags: ['语音提问', '政策依据'],
    actionLabel: '进入问答',
    topAccent: 'from-[#2979c2] to-[#56a8ea]',
    Icon: IconChatBadge,
    type: 'chat' as const,
    entry: 'general' as const,
  },
  {
    key: 'medical_social',
    title: '医保 / 社保咨询',
    badge: '专项服务',
    description: '参保缴费、退休与异地就医咨询',
    tags: ['社保退休', '医保备案'],
    actionLabel: '进入咨询',
    topAccent: 'from-[#1f75cb] to-[#3b9ae1]',
    Icon: IconSocialTopic,
    type: 'chat' as const,
    entry: 'medical_social' as const,
  },
  {
    key: 'employment',
    title: '就业业务咨询',
    badge: '专项服务',
    description: '失业金申领、4050认定与补贴',
    tags: ['失业保障', '就业补贴'],
    actionLabel: '进入咨询',
    topAccent: 'from-[#168f78] to-[#38b79f]',
    Icon: IconGuideBadge,
    type: 'chat' as const,
    entry: 'employment' as const,
  },
  {
    key: 'materials',
    title: '业务材料管理',
    badge: '自助填报',
    description: '官方制式申请单在线填报打印',
    tags: ['制式表样', '一键打印'],
    actionLabel: '查看材料',
    topAccent: 'from-[#5b47b0] to-[#8370dc]',
    Icon: IconPrintBadge,
    type: 'link' as const,
    to: Routes.Materials,
  },
];

function formatShortDate(dateStr: string) {
  return dateStr.length >= 10 ? dateStr.slice(5) : dateStr;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [hasCheckedAuth, setHasCheckedAuth] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('Token')) {
      navigate('/login', { replace: true });
      return;
    }
    setHasCheckedAuth(true);
  }, [navigate]);

  if (!hasCheckedAuth) {
    return (
      <div
        className="gov-app flex min-h-screen items-center justify-center"
        role="status"
      >
        正在加载服务大厅…
      </div>
    );
  }

  return (
    <main className="gov-app h-full overflow-auto">
      <Header />

      {/* 政务蓝迎宾横幅：去搜索框、放大主标题、等比高清底图 + 轻微隐形装饰 */}
      <section className="gov-blue-bg relative shrink-0 overflow-hidden border-t border-white/15 text-white">
        <div className="gov-bg-layer" aria-hidden="true" />
        <div className="gov-bg-hero-decor" aria-hidden="true" />
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
          viewBox="0 0 1440 320"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <circle
            cx="160"
            cy="160"
            r="150"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <circle
            cx="160"
            cy="160"
            r="108"
            fill="none"
            stroke="white"
            strokeDasharray="6 8"
            strokeWidth="1.2"
          />
          <circle
            cx="1280"
            cy="150"
            r="175"
            fill="none"
            stroke="white"
            strokeWidth="1.5"
          />
          <circle
            cx="1280"
            cy="150"
            r="125"
            fill="none"
            stroke="white"
            strokeDasharray="5 9"
            strokeWidth="1.2"
          />
          <path
            d="M0 270 Q360 210 720 255 T1440 235"
            fill="none"
            stroke="white"
            strokeWidth="1.4"
          />
        </svg>

        <div className="relative z-10 mx-auto max-w-6xl px-4 py-8 text-center sm:px-6 sm:py-14">
          <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-white/25 bg-white/12 px-3.5 py-1.5 text-xs font-medium tracking-wider text-blue-50 backdrop-blur-sm sm:px-4">
            <span>社区人社便民服务平台</span>
            <span aria-hidden="true">·</span>
            <span>社保 · 医保 · 就业一站式服务</span>
          </div>
          <h1 className="mt-3.5 text-2xl font-bold tracking-wider text-white drop-shadow-sm sm:mt-4 sm:text-4xl lg:text-[2.6rem]">
            欢迎进入社区人社便民服务大厅
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-blue-100 sm:mt-3.5 sm:text-[15px]">
            为您提供政策智能问答、医保与社保专项咨询、就业创业指导及官方制式业务申请单在线填报打印
          </p>
        </div>
      </section>

      <div className="gov-page space-y-7 py-5 sm:space-y-9 sm:py-9">
        {/* 中部核心便民服务：纯白卡片 + 图标标题横排 + 15字内短介绍 + 2个关键词标签 + 底部浅蓝入口条 */}
        <section aria-labelledby="core-services">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="core-services"
              className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0e2a47]"
            >
              <span className="h-5 w-1.5 rounded-full bg-[#1f75cb]" />
              核心便民服务
            </h2>
            <span className="text-xs text-[#54718f]">
              请选择您需要办理或咨询的服务入口
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CORE_SERVICES.map((item) => {
              const Icon = item.Icon;
              const cardInner = (
                <>
                  <div
                    className={`h-1 w-full bg-gradient-to-r ${item.topAccent}`}
                    aria-hidden="true"
                  />
                  <div className="flex flex-1 flex-col justify-between p-5 sm:p-5">
                    <div>
                      <div className="flex items-center gap-3.5">
                        <div className="shrink-0">
                          <Icon />
                        </div>
                        <div className="min-w-0 flex-1">
                          <span className="inline-block rounded-md bg-[#eef5fc] px-2 py-0.5 text-[11px] font-semibold text-[#1f6bb8]">
                            {item.badge}
                          </span>
                          <span className="mt-1 block truncate text-[18px] font-bold leading-snug tracking-tight text-[#0e2a47] transition-colors group-hover:text-[#1558a0]">
                            {item.title}
                          </span>
                        </div>
                      </div>

                      <p className="mt-4 text-[14.5px] leading-[1.6] text-[#3a5673]">
                        {item.description}
                      </p>

                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-[#d6e7f7] bg-[#f4f9fe] px-2.5 py-0.5 text-xs font-medium text-[#2c5c8a]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between rounded-xl bg-[#edf5fd] px-4 py-2.5 text-sm font-semibold text-[#1558a0] transition-colors group-hover:bg-[#1f75cb] group-hover:text-white">
                      <span>{item.actionLabel}</span>
                      <ArrowRight
                        className="size-4 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </>
              );

              const sharedClass =
                'group flex flex-col overflow-hidden rounded-2xl border border-[#cde0f2] bg-white text-left shadow-[0_6px_18px_rgba(21,101,192,0.07)] transition-all duration-200 hover:-translate-y-1 hover:border-[#5aa4e6] hover:shadow-[0_14px_28px_rgba(21,101,192,0.14)]';

              if (item.type === 'link') {
                return (
                  <Link key={item.key} to={item.to} className={sharedClass}>
                    {cardInner}
                  </Link>
                );
              }

              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    navigate(Routes.Chats, { state: { entry: item.entry } })
                  }
                  className={sharedClass}
                >
                  {cardInner}
                </button>
              );
            })}
          </div>
        </section>

        {/* 风格 1：纯白三栏 + 一行清爽栏头（无截断省略号）+ 焦点头条 + 极简分割线列表 */}
        <section aria-labelledby="policy-news">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <h2
              id="policy-news"
              className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-[#0e2a47]"
            >
              <span className="h-5 w-1.5 rounded-full bg-[#1f75cb]" />
              人社专题资讯
            </h2>
            <span className="text-xs text-[#54718f]">
              点击资讯标题查看政策动态详情
            </span>
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            {NEWS_TOPIC_ORDER.map((topicKey) => {
              const style = NEWS_TOPIC_STYLES[topicKey];
              const list = RENSHE_NEWS_ARTICLES.filter(
                (item) => item.topic === topicKey,
              ).slice(0, 3);
              const [leadArticle, ...restArticles] = list;

              return (
                <div
                  key={topicKey}
                  className="flex flex-col overflow-hidden rounded-2xl border border-[#cde0f2] bg-white shadow-[0_6px_18px_rgba(21,101,192,0.06)]"
                >
                  <div
                    className={`h-1 w-full bg-gradient-to-r ${style.topBar}`}
                    aria-hidden="true"
                  />

                  <div className="flex flex-1 flex-col p-5 sm:p-6">
                    {/* 一行清爽栏头：去图案，改用彩色细竖条 + 加粗栏目名 */}
                    <div className="flex items-center justify-between gap-3 border-b border-[#e6eff8] pb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`h-[18px] w-1 shrink-0 rounded-full ${style.barColor}`}
                          aria-hidden="true"
                        />
                        <h3 className="text-[17px] font-bold tracking-tight text-[#0e2a47]">
                          {style.shortTitle}
                        </h3>
                      </div>
                      <Link
                        to={`/news/${topicKey}`}
                        className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-[#1f6bb8] transition hover:text-[#124a85]"
                      >
                        <span>更多</span>
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>

                    {/* 焦点头条：三栏统一带框线的主题色标签 */}
                    {leadArticle && (
                      <Link
                        to={`/news/${topicKey}?article=${leadArticle.id}`}
                        className="group mt-4 block rounded-xl bg-[#f6fafe] p-3.5 transition hover:bg-[#edf5fd]"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className={`rounded-md px-2 py-0.5 font-semibold ${style.tagClass}`}
                          >
                            {leadArticle.tag}
                          </span>
                          <span className="font-mono tabular-nums text-[#647f9a]">
                            {leadArticle.date}
                          </span>
                        </div>
                        <h4 className="mt-2 line-clamp-2 text-[15px] font-bold leading-snug text-[#0e2a47] transition-colors group-hover:text-[#1558a0]">
                          {leadArticle.title}
                        </h4>
                        <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-[#4f6c8a]">
                          {leadArticle.summary}
                        </p>
                      </Link>
                    )}

                    {/* 极简分割线列表（告别盒套盒） */}
                    <ul className="mt-3 divide-y divide-[#ebf2f9]">
                      {restArticles.map((article) => (
                        <li key={article.id}>
                          <Link
                            to={`/news/${topicKey}?article=${article.id}`}
                            className="group flex items-baseline justify-between gap-3 py-3 transition hover:text-[#1558a0]"
                          >
                            <span className="flex min-w-0 flex-1 items-start gap-2">
                              <span
                                className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${style.dotColor}`}
                                aria-hidden="true"
                              />
                              <span className="line-clamp-2 text-[14px] font-medium leading-[1.55] text-[#1e3a57] transition-colors group-hover:text-[#1558a0]">
                                {article.title}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-xs tabular-nums text-[#7b93ab]">
                              {formatShortDate(article.date)}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <p className="pt-1 text-center text-xs leading-relaxed text-[#5c7894]">
          咨询答复与专题资讯供参考，请结合引用的政策原文及当地经办机构的最新规定办理业务。
        </p>
      </div>
    </main>
  );
}
