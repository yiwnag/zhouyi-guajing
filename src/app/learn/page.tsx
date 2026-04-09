import { GUIDE_ARTICLES, QUICK_FAQ } from "@/lib/zhouyi";

export const metadata = {
  title: "周易入门 | 周易卦境",
};

export default function LearnPage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:px-8 md:py-20">
      <section className="grid gap-4">
        <p className="text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)]">
          Learn
        </p>
        <h1 className="max-w-4xl font-serif-display text-5xl leading-tight text-[var(--ink-deep)]">
          先学会怎么问，再看卦象怎么回答。
        </h1>
        <p className="max-w-3xl text-base leading-8 text-[var(--ink-strong)]">
          这些内容不是为了堆术语，而是帮助你在起卦前建立边界、理解方法，并且让结果真正落回现实行动。
        </p>
      </section>
      <section className="grid gap-5">
        {GUIDE_ARTICLES.map((article) => (
          <article
            key={article.slug}
            className="grid gap-5 rounded-[2rem] border border-[var(--line)] bg-white/84 p-6 shadow-[0_18px_50px_rgba(49,35,24,0.06)]"
          >
            <div className="grid gap-2">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                {article.tags.join(" · ")}
              </p>
              <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
                {article.title}
              </h2>
              <p className="text-sm text-[var(--ink-faint)]">{article.audience}</p>
            </div>
            <div className="grid gap-3 text-sm leading-8 text-[var(--ink-strong)]">
              {article.body.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </article>
        ))}
      </section>
      <section className="grid gap-4 rounded-[2rem] bg-[var(--ink-deep)] p-7 text-white">
        <h2 className="font-serif-display text-3xl">常见问题</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {QUICK_FAQ.map((item) => (
            <article key={item.question} className="grid gap-2 rounded-[1.5rem] bg-white/6 p-5">
              <p className="text-base font-medium">{item.question}</p>
              <p className="text-sm leading-7 text-white/84">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
