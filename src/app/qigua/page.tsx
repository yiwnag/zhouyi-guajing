import { DivinationExperience } from "@/components/divination-experience";

export const metadata = {
  title: "起卦 | 周易卦境",
};

export default function DivinationPage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:px-8 md:py-20">
      <section className="grid gap-4">
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-faint)]">
          Divination
        </p>
        <h1 className="max-w-4xl font-serif-display text-5xl leading-tight text-[var(--ink-deep)] md:text-6xl">
          大衍起卦，不是急着找答案，而是先让问题沉下来。
        </h1>
        <p className="max-w-3xl text-base leading-8 text-[var(--ink-strong)]">
          完整模拟适合认真问一件事，快速模式适合先看走势；专业板则会进入独立分策界面，由你亲手把散落的棋子分成左右两堆。
        </p>
      </section>
      <DivinationExperience />
    </div>
  );
}
