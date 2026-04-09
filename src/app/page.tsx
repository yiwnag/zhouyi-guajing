import Link from "next/link";

import { LeadForm } from "@/components/lead-form";
import { GUIDE_ARTICLES, QUICK_FAQ } from "@/lib/zhouyi";

export default function Home() {
  return (
    <div className="pb-24">
      <section className="relative overflow-hidden px-6 pb-18 pt-6 md:px-8 md:pb-24 md:pt-10">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:min-h-[calc(72svh-5rem)] lg:grid-cols-[0.94fr_1.06fr]">
          <div className="fade-rise relative z-10 grid max-w-2xl gap-6 lg:py-8">
            <span className="inline-flex w-fit rounded-full border border-[var(--line)] bg-white/85 px-4 py-2 text-[13px] uppercase tracking-[0.22em] text-[var(--ink-strong)] backdrop-blur">
              大衍起卦 · 顾问式结果页
            </span>

            <div className="grid gap-4">
              <p className="font-serif-display text-6xl leading-[0.95] tracking-[0.04em] text-[var(--ink-deep)] md:text-8xl">
                周易卦境
              </p>
              <h1 className="max-w-xl font-serif-display text-3xl leading-tight text-[var(--ink-strong)] md:text-5xl">
                用更清楚的方式，问一件此刻真正重要的事。
              </h1>
            </div>

            <p className="max-w-xl text-[17px] leading-8 text-[var(--ink-strong)] md:text-[19px]">
              完整模拟大衍起卦，也支持快速模式。先看本卦与变卦，再用更贴近现实的语言，把趋势落到你下一步真正能做的选择里。
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Link
                href="/qigua"
                className="inline-flex h-12 min-w-36 items-center justify-center rounded-full bg-[var(--accent)] px-7 text-[15px] font-semibold text-[var(--ink-deep)] shadow-[0_10px_30px_rgba(90,62,31,0.18)] transition hover:translate-y-[-1px] hover:brightness-105"
              >
                进入起卦
              </Link>
              <Link
                href="/learn"
                className="inline-flex h-12 items-center justify-center rounded-full border border-[var(--line)] bg-white/90 px-6 text-[15px] font-medium text-[var(--ink-deep)] backdrop-blur transition hover:bg-white"
              >
                先看起卦说明
              </Link>
            </div>
          </div>

          <div className="relative flex items-center justify-center lg:justify-end">
            <div className="hero-orb absolute left-1/2 top-1/2 h-[30rem] w-[30rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(214,176,122,0.95),rgba(214,176,122,0.22)_36%,rgba(248,244,236,0)_68%)] blur-2xl" />
            <div className="ink-grid absolute inset-0 opacity-50" />
            <div className="fade-rise relative grid w-full max-w-xl gap-4 rounded-[2.4rem] border border-white/35 bg-[linear-gradient(160deg,rgba(33,24,16,0.96),rgba(49,37,27,0.92))] p-7 text-white shadow-[0_40px_120px_rgba(28,21,15,0.28)]">
              <div className="flex items-start justify-between">
                <div className="grid gap-2">
                  <span className="text-[13px] uppercase tracking-[0.22em] text-[var(--sand)]">
                    今日问势
                  </span>
                  <p className="font-serif-display text-3xl">先问方向，再谈答案</p>
                </div>
                <span className="text-4xl text-[var(--accent)]">☯</span>
              </div>

              <div className="grid gap-3 rounded-[1.6rem] border border-white/10 bg-white/6 p-5">
                <p className="text-[15px] leading-7 text-white/88">
                  适合提问合作、关系、工作选择、行动时机与节奏判断。结果会先给你白话总结，再展开动爻与变化结构。
                </p>
                <div className="grid gap-2 text-[15px] text-white/84 md:grid-cols-2">
                  <p>完整模拟：保留每一变的节奏</p>
                  <p>快速模式：更轻，但结果结构一致</p>
                  <p>AI 追问：绑定本次卦象继续解释</p>
                  <p>人工深解：直接提交咨询意向</p>
                </div>
              </div>

              <div className="flex flex-col gap-3 border-t border-white/10 pt-4 text-[15px] text-white/86 sm:flex-row sm:items-center sm:justify-between">
                <span>不是神秘感堆叠，而是更有边界的趋势理解。</span>
                <Link href="/about" className="text-[var(--sand)]">
                  查看方法边界
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="px-6 py-16 md:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3">
          {[
            ["先收心", "完整模拟模式保留大衍的步骤感，让提问从散乱慢慢变得清楚。"],
            ["先看结构", "结果页先给白话总结，再展开本卦、变卦与动爻。"],
            ["再做决定", "如果你想结合现实背景继续看，可以直接提交人工深解。"],
          ].map(([title, body]) => (
            <article
              key={title}
              className="grid gap-3 rounded-[1.8rem] border border-[var(--line)] bg-white/82 p-6 backdrop-blur"
            >
              <p className="text-[13px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
                Step
              </p>
              <h2 className="font-serif-display text-2xl text-[var(--ink-deep)]">
                {title}
              </h2>
              <p className="text-[15px] leading-7 text-[var(--ink-strong)]">{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="px-6 py-16 md:px-8">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_0.9fr]">
          <div className="grid gap-5">
            <p className="text-[13px] uppercase tracking-[0.22em] text-[var(--ink-faint)]">
              Learn The Method
            </p>
            <h2 className="max-w-xl font-serif-display text-4xl leading-tight text-[var(--ink-deep)]">
              先弄懂规则边界，解读才不会变成空泛鸡汤。
            </h2>
            <div className="grid gap-4">
              {GUIDE_ARTICLES.map((article) => (
                <article
                  key={article.slug}
                  className="grid gap-2 rounded-[1.6rem] border border-[var(--line)] bg-[var(--paper-alt)] p-5"
                >
                  <h3 className="font-serif-display text-2xl text-[var(--ink-deep)]">
                    {article.title}
                  </h3>
                  <p className="text-[15px] leading-7 text-[var(--ink-strong)]">
                    {article.summary}
                  </p>
                  <p className="text-[13px] uppercase tracking-[0.18em] text-[var(--ink-faint)]">
                    {article.audience}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-4 rounded-[2rem] bg-[var(--ink-deep)] p-7 text-white">
            <div className="grid gap-2">
              <p className="text-[13px] uppercase tracking-[0.22em] text-[var(--sand)]">
                FAQ
              </p>
              <h2 className="font-serif-display text-3xl">起卦前先知道这几件事</h2>
            </div>
            {QUICK_FAQ.map((item) => (
              <div key={item.question} className="grid gap-2 border-t border-white/10 pt-4">
                <p className="text-[17px] font-medium">{item.question}</p>
                <p className="text-[15px] leading-7 text-white/86">{item.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16 md:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 rounded-[2.4rem] bg-[linear-gradient(180deg,#2f2219,#201711)] px-6 py-8 text-white shadow-[0_40px_120px_rgba(30,21,15,0.28)] md:grid-cols-[0.95fr_1.05fr] md:px-8">
          <div className="grid gap-4">
            <p className="text-[13px] uppercase tracking-[0.22em] text-[var(--sand)]">
              Human Reading
            </p>
            <h2 className="max-w-md font-serif-display text-4xl leading-tight">
              如果你想把结果和真实处境一起看，我们可以继续往下聊。
            </h2>
            <p className="max-w-md text-[15px] leading-7 text-white/86">
              留下你的联系方式和问题背景，我们会按你当前最在意的议题做人工深解，帮助你把卦象真正落到行动层。
            </p>
          </div>
          <LeadForm source="home" />
        </div>
      </section>
    </div>
  );
}
