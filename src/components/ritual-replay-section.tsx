import type { DivinationReading } from "@/lib/divination";

function ritualLineLabel(value: number) {
  if (value === 6) return "老阴";
  if (value === 7) return "少阳";
  if (value === 8) return "少阴";
  if (value === 9) return "老阳";
  return "待定";
}

export function RitualReplaySection({
  reading,
}: {
  reading: DivinationReading;
}) {
  const groupedSteps = reading.ritualSteps.reduce(
    (accumulator, step) => {
      const current = accumulator.get(step.lineIndex) ?? [];
      current.push(step);
      accumulator.set(step.lineIndex, current);
      return accumulator;
    },
    new Map<number, typeof reading.ritualSteps>(),
  );

  return (
    <section className="grid gap-5 rounded-[2rem] border border-[var(--line)] bg-[var(--paper-alt)] p-6">
      <div className="grid gap-2">
        <p className="text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)]">
          Ritual Replay
        </p>
        <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
          这一卦是怎样一步步成形的
        </h2>
        <p className="max-w-3xl text-sm leading-7 text-[var(--ink-strong)]">
          完整模拟模式会保留六爻共十八次分策。你现在看到的不只是过程记录，
          还可以直接看出每一爻如何经过三变，最终落成老阴、少阳、少阴或老阳。
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from(groupedSteps.entries()).map(([lineIndex, steps]) => {
          const finalValue = reading.lineValues[lineIndex - 1];
          const finalSummary =
            steps[2] != null
              ? `第三变后余策为 ${steps[2].stalksAfter}，除以四得到 ${finalValue}，所以这一爻最终成 ${ritualLineLabel(finalValue)}。`
              : `这一爻最终成 ${ritualLineLabel(finalValue)}。`;

          return (
            <article
              key={lineIndex}
              className="grid gap-3 rounded-[1.6rem] border border-[var(--line)] bg-white p-5"
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-serif-display text-2xl text-[var(--ink-deep)]">
                  第{lineIndex}爻
                </h3>
                <span className="rounded-full bg-[var(--paper-alt)] px-3 py-1 text-sm text-[var(--ink-strong)]">
                  {ritualLineLabel(finalValue)}
                </span>
              </div>

              <div className="rounded-[1.2rem] border border-[var(--line)] bg-[var(--paper-alt)] p-4 text-sm leading-7 text-[var(--ink-strong)]">
                {finalSummary}
              </div>

              <div className="grid gap-3">
                {steps.map((step) => (
                  <div
                    key={`${step.lineIndex}-${step.changeIndex}`}
                    className="rounded-[1.2rem] bg-[var(--paper)] p-4 text-sm leading-7 text-[var(--ink-strong)]"
                  >
                    <p className="font-medium text-[var(--ink-deep)]">
                      第{step.changeIndex}变
                    </p>
                    <p>
                      左手 {step.handLeft}，右手 {step.handRight}，挂一后左右余数合计{" "}
                      {step.remainder}，本变后余策 {step.stalksAfter}。
                    </p>
                    <p>{step.note}</p>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
