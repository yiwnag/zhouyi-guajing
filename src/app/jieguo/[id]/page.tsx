import Link from "next/link";
import { notFound } from "next/navigation";

import { AiReadingPanel } from "@/components/ai-reading-panel";
import { FollowupChat } from "@/components/followup-chat";
import { HexagramVisual } from "@/components/hexagram-visual";
import { LeadForm } from "@/components/lead-form";
import { getClassicHexagramText } from "@/lib/classics";
import { type DivinationReading } from "@/lib/divination";
import { getReading } from "@/lib/store";
import { getHexagramMeta } from "@/lib/zhouyi";

export const dynamic = "force-dynamic";

function normalizeText(value: string) {
  return value.replace(/\s+/g, "").replace(/[，。；：、“”‘’（）()《》〈〉【】]/g, "");
}

function uniqueCopy(items: string[]) {
  const seen = new Set<string>();

  return items.filter((item) => {
    const key = normalizeText(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function buildStructurePanels(reading: DivinationReading) {
  const movingCount = reading.movingLines.length;
  const sameTransformation = reading.primaryCode === reading.changedCode;
  const primaryMeta = getHexagramMeta(reading.primaryCode);
  const changedMeta = getHexagramMeta(reading.changedCode);

  const motionPanel =
    movingCount === 0
      ? "这一次没有动爻，说明局势短期内更偏向延续与观察。与其急着翻盘，不如先把边界、节奏和判断标准稳住。"
      : movingCount === 1
        ? `这一次只有第 ${reading.movingLines[0]} 爻发动，变化集中在一个关键点上。重点不在全面推翻原计划，而在抓准那个最影响结果的节点。`
        : movingCount <= 3
          ? `这一次共有 ${movingCount} 条动爻，说明局面正在调整，但变动还算集中。更适合边推进边校准，而不是一口气把所有筹码都压上。`
          : `这一次共有 ${movingCount} 条动爻，说明变数较多、节奏不稳。短期内更适合分阶段推进，多留回旋，不宜只押一种走法。`;

  const transformationPanel = sameTransformation
    ? "本卦与变卦相同，表示主题并没有发生根本改向。真正需要调整的，往往不是外部条件，而是你看这件事的角度、节奏和处理方式。"
    : `本卦由${reading.primaryName}转向${reading.changedName}，说明事情不会停留在当前结构里，而是会逐步过渡到另一种节奏。看结果时不能只看此刻，还要看“接下来会往哪里走”。`;

  const trigramPanel = `本卦上卦为${primaryMeta.upper.name}（${primaryMeta.upper.image}），下卦为${primaryMeta.lower.name}（${primaryMeta.lower.image}）；变卦上卦为${changedMeta.upper.name}，下卦为${changedMeta.lower.name}。这通常意味着事情既受“${primaryMeta.upper.keywords[0]}”影响，也受“${primaryMeta.lower.keywords[1]}”牵引。`;

  return [motionPanel, transformationPanel, trigramPanel];
}

function buildEvidencePanels(reading: DivinationReading) {
  const primaryMeta = getHexagramMeta(reading.primaryCode);
  const changedMeta = getHexagramMeta(reading.changedCode);
  const movingSummary =
    reading.movingLines.length > 0
      ? `本次重点落在第 ${reading.movingLines.join("、")} 爻，这些位置代表局势真正发生变化的节点。`
      : "这次没有动爻，所以判断重点不在某一爻突然翻转，而在整卦六爻呈现出的整体稳定结构。";

  return [
    {
      title: "本卦卦义",
      body: `${reading.primaryName}这一卦的主题是“${primaryMeta.hexagram.theme}”。它说明眼前局势本来的结构与出发点。`,
    },
    {
      title: "上下卦含义",
      body: `上卦 ${primaryMeta.upper.name} 为${primaryMeta.upper.image}，偏向${primaryMeta.upper.keywords.join("、")}；下卦 ${primaryMeta.lower.name} 为${primaryMeta.lower.image}，偏向${primaryMeta.lower.keywords.join("、")}。组合起来，就是这次解读里最核心的卦象语境。`,
    },
    {
      title: "变卦方向",
      body: `${reading.changedName}这一变卦的主题是“${changedMeta.hexagram.theme}”。它不是重复本卦，而是在提示事情接下来可能会往哪种状态过渡。`,
    },
    {
      title: "爻位重点",
      body: movingSummary,
    },
  ];
}

function extractFocusLineNumber(text: string) {
  const match = text.match(/第\s*([1-6])\s*爻/);
  return match ? Number(match[1]) : null;
}

export default async function ReadingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const reading = await getReading(id);

  if (!reading) {
    notFound();
  }

  const primaryMeta = getHexagramMeta(reading.primaryCode);
  const changedMeta = getHexagramMeta(reading.changedCode);
  const primaryClassic = getClassicHexagramText(reading.primaryName);
  const changedClassic = getClassicHexagramText(reading.changedName);
  const movingLineOriginals = reading.movingLines.map((lineNumber) => ({
    lineNumber,
    text: primaryClassic?.lines[lineNumber as 1 | 2 | 3 | 4 | 5 | 6] ?? "",
  }));

  const readyInterpretation =
    reading.aiStatus === "ready" ? reading.aiInterpretation ?? null : null;

  const groupedSteps = reading.ritualSteps.reduce(
    (accumulator, step) => {
      const current = accumulator.get(step.lineIndex) ?? [];
      current.push(step);
      accumulator.set(step.lineIndex, current);
      return accumulator;
    },
    new Map<number, typeof reading.ritualSteps>(),
  );

  const structurePanels = buildStructurePanels(reading);
  const evidencePanels = buildEvidencePanels(reading);
  const lineFocusCards =
    readyInterpretation && readyInterpretation.lineAnalysis.length > 0
      ? reading.movingLines.length > 0
        ? uniqueCopy(readyInterpretation.lineAnalysis).slice(
            0,
            Math.min(reading.movingLines.length, 2),
          )
        : uniqueCopy(readyInterpretation.lineAnalysis).slice(0, 1)
      : [];
  const lineFocusEvidence = lineFocusCards.map((item, index) => {
    const explicitLineNumber = extractFocusLineNumber(item);
    const fallbackLineNumber =
      reading.movingLines.length > 0 ? reading.movingLines[index] ?? null : null;
    const lineNumber = explicitLineNumber ?? fallbackLineNumber;
    const original =
      lineNumber != null
        ? primaryClassic?.lines[lineNumber as 1 | 2 | 3 | 4 | 5 | 6] ?? ""
        : "";

    return {
      item,
      lineNumber,
      original,
      label:
        lineNumber != null
          ? `对应第${lineNumber}爻`
          : "对应整体爻势",
    };
  });

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-6 py-14 md:px-8 md:py-20">
      <section className="grid gap-5 rounded-[2.2rem] bg-[linear-gradient(180deg,#2c2018,#1b130e)] p-7 text-white shadow-[0_34px_120px_rgba(29,20,15,0.25)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid gap-3">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--sand)]">
              Reading
            </p>
            <h1 className="font-serif-display text-4xl md:text-5xl">
              {reading.primaryName}之势，正在向{reading.changedName}变化
            </h1>
            <p className="max-w-3xl text-sm leading-8 text-white/86">
              你提问的是：“{reading.question}”
            </p>
          </div>
          <Link
            href="/qigua"
            className="inline-flex h-11 items-center justify-center rounded-full border border-white/16 px-5 text-sm text-white/88 transition hover:bg-white/8"
          >
            再起一卦
          </Link>
        </div>

        <div className="grid gap-6 rounded-[1.8rem] border border-white/10 bg-white/6 p-6">
          <div className="flex items-center justify-center rounded-[1.5rem] bg-black/14 p-6">
            <HexagramVisual
              lineValues={reading.lineValues}
              upperLabel={primaryMeta.upper.name}
              lowerLabel={primaryMeta.lower.name}
              upperSymbol={primaryMeta.upper.symbol}
              lowerSymbol={primaryMeta.lower.symbol}
            />
          </div>
        </div>
      </section>

      <section className="grid gap-5 rounded-[2rem] bg-[linear-gradient(180deg,#2c2018,#1b130e)] p-6 text-white shadow-[0_24px_80px_rgba(29,20,15,0.18)]">
        <div className="grid gap-2">
          <p className="text-xs uppercase tracking-[0.24em] text-[var(--sand)]">
            AI 主解读
          </p>
          <h2 className="font-serif-display text-3xl">
            围绕你的问题，结合卦象、动爻与原文来解这一卦
          </h2>
        </div>
        <AiReadingPanel
          readingId={reading.id}
          initialInterpretation={readyInterpretation}
          initialStatus={readyInterpretation ? "ready" : "pending"}
        />
      </section>

      {primaryClassic ? (
        <section className="grid gap-5 rounded-[2rem] border border-[var(--line)] bg-[var(--paper-alt)] p-6 shadow-[0_14px_40px_rgba(49,35,24,0.06)]">
          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)]">
              周易原文
            </p>
            <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
              本卦、变卦与动爻原文
            </h2>
            <p className="text-sm leading-7 text-[var(--ink-strong)]">
              这里展示项目内置的固定《周易》卦辞与爻辞原文。AI 负责结合你的提问来解释，原文本身不再由模型临时生成。
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <article className="grid gap-3 rounded-[1.5rem] border border-[var(--line)] bg-white p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                本卦卦辞
              </p>
              <h3 className="font-serif-display text-2xl text-[var(--ink-deep)]">
                {primaryClassic.name}卦
              </h3>
              <blockquote className="border-l-2 border-[var(--accent)] pl-5 font-serif-display text-2xl leading-10 text-[var(--ink-strong)]">
                {primaryClassic.judgment}
              </blockquote>
            </article>

            <article className="grid gap-3 rounded-[1.5rem] border border-[var(--line)] bg-white p-5">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                变卦卦辞
              </p>
              <h3 className="font-serif-display text-2xl text-[var(--ink-deep)]">
                {changedClassic?.name ?? reading.changedName}卦
              </h3>
              <blockquote className="border-l-2 border-[var(--accent)] pl-5 font-serif-display text-2xl leading-10 text-[var(--ink-strong)]">
                {changedClassic?.judgment ?? "本次未读取到变卦原文。"}
              </blockquote>
            </article>
          </div>

          <div className="grid gap-4">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                动爻爻辞
              </p>
              <p className="text-sm text-[var(--ink-faint)]">
                {movingLineOriginals.length > 0
                  ? `共 ${movingLineOriginals.length} 条动爻`
                  : "本次无动爻"}
              </p>
            </div>

            {movingLineOriginals.length > 0 ? (
              <div className="grid gap-3 lg:grid-cols-2">
                {movingLineOriginals.map((item) => (
                  <article
                    key={`${item.lineNumber}-${item.text}`}
                    className="grid gap-2 rounded-[1.4rem] border border-[var(--line)] bg-white p-4"
                  >
                    <p className="text-sm font-medium text-[var(--ink-deep)]">
                      第{item.lineNumber}爻
                    </p>
                    <blockquote className="font-serif-display text-xl leading-9 text-[var(--ink-strong)]">
                      {item.text}
                    </blockquote>
                  </article>
                ))}
              </div>
            ) : (
              <div className="rounded-[1.4rem] border border-[var(--line)] bg-white p-4 text-sm leading-7 text-[var(--ink-strong)]">
                这一次没有动爻，因此不单列爻辞。你可以重点看本卦、变卦的卦辞，以及上方主解读和下方结构解读。
              </div>
            )}
          </div>
        </section>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
        <div className="grid gap-6 rounded-[2rem] border border-[var(--line)] bg-white p-6 shadow-[0_20px_70px_rgba(53,38,26,0.08)]">
          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)]">
              结构解读
            </p>
            <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
              本卦、变卦与动爻
            </h2>
          </div>

          <div className="grid gap-4 text-sm leading-7 text-[var(--ink-strong)]">
            <p>
              本卦：{reading.primaryName}，上卦为 {primaryMeta.upper.name}
              （{primaryMeta.upper.image}），下卦为 {primaryMeta.lower.name}
              （{primaryMeta.lower.image}）。
            </p>
            <p>
              变卦：{reading.changedName}，上卦为 {changedMeta.upper.name}
              （{changedMeta.upper.image}），下卦为 {changedMeta.lower.name}
              （{changedMeta.lower.image}）。
            </p>
            <p>
              动爻：
              {reading.movingLines.length > 0
                ? `第 ${reading.movingLines.join("、")} 爻`
                : "本次无动爻"}
            </p>
          </div>

          <div className="grid gap-3">
            {structurePanels.map((item) => (
              <div
                key={item}
                className="rounded-[1.4rem] bg-[var(--paper-alt)] p-4 text-sm leading-7 text-[var(--ink-strong)]"
              >
                {item}
              </div>
            ))}
          </div>

          <div className="grid gap-3 rounded-[1.4rem] border border-[var(--line)] bg-[var(--paper-alt)] p-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs uppercase tracking-[0.24em] text-[var(--ink-faint)]">
                解读依据
              </p>
              <p className="text-xs text-[var(--ink-faint)]">
                固定展示卦象结构，不冒充 AI 生成
              </p>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {evidencePanels.map((panel) => (
                <div
                  key={panel.title}
                  className="rounded-[1.15rem] border border-[var(--line)] bg-white px-4 py-3"
                >
                  <p className="text-sm font-medium text-[var(--ink-deep)]">
                    {panel.title}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-[var(--ink-strong)]">
                    {panel.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {lineFocusEvidence.length > 0 ? (
            <div className="grid gap-3">
              {lineFocusEvidence.map((focus) => (
                <div
                  key={`${focus.label}-${focus.item}`}
                  className="grid gap-2 rounded-[1.2rem] border border-[var(--line)] px-4 py-3 text-sm leading-7 text-[var(--ink-strong)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-medium text-[var(--ink-deep)]">
                      {focus.label}
                    </p>
                    {focus.original ? (
                      <p className="text-xs text-[var(--ink-faint)]">参考原文已关联</p>
                    ) : null}
                  </div>
                  <p>{focus.item}</p>
                  {focus.original ? (
                    <blockquote className="rounded-[1rem] bg-[var(--paper-alt)] px-4 py-3 font-serif-display text-lg leading-8 text-[var(--ink-strong)]">
                      {focus.original}
                    </blockquote>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          <div className="border-t border-[var(--line)] pt-4 text-sm leading-7 text-[var(--ink-strong)]">
            {primaryMeta.hexagram.theme}
          </div>
        </div>

        <FollowupChat followupContextId={reading.id} />
      </section>

      {reading.mode === "ritual" ? (
        <section className="grid gap-5 rounded-[2rem] border border-[var(--line)] bg-[var(--paper-alt)] p-6">
          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)]">
              Ritual Replay
            </p>
            <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
              这一卦是怎样一步步成形的
            </h2>
            <p className="max-w-3xl text-sm leading-7 text-[var(--ink-strong)]">
              完整模拟模式会把每一爻的三变保留下来，帮助你理解：结果不是一瞬间冒出来的，而是经过逐步收束才成形。
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from(groupedSteps.entries()).map(([lineIndex, steps]) => (
              <article
                key={lineIndex}
                className="grid gap-3 rounded-[1.6rem] border border-[var(--line)] bg-white p-5"
              >
                <h3 className="font-serif-display text-2xl text-[var(--ink-deep)]">
                  第{lineIndex}爻
                </h3>
                <div className="grid gap-3">
                  {steps.map((step) => (
                    <div
                      key={`${step.lineIndex}-${step.changeIndex}`}
                      className="rounded-[1.2rem] bg-[var(--paper)] p-4 text-sm leading-7 text-[var(--ink-strong)]"
                    >
                      <p>第{step.changeIndex}变</p>
                      <p>
                        左手 {step.handLeft}，右手 {step.handRight}，挂一后取余
                        {step.remainder}，本变后余策 {step.stalksAfter}。
                      </p>
                      <p>{step.note}</p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}

      <section className="grid gap-8 rounded-[2.2rem] bg-[linear-gradient(180deg,#31241b,#231912)] px-6 py-8 text-white md:grid-cols-[0.9fr_1.1fr] md:px-8">
        <div className="grid gap-4">
          <p className="text-xs uppercase tracking-[0.28em] text-[var(--sand)]">
            Human Deep Reading
          </p>
          <h2 className="max-w-md font-serif-display text-4xl leading-tight">
            如果你希望把结果和真实背景一起看，可以直接预约人工深解。
          </h2>
          <p className="max-w-md text-sm leading-7 text-white/84">
            留下联系方式、你的原始问题和补充背景，我们会沿着这一卦继续往下做更贴近现实的分析。
          </p>
        </div>
        <LeadForm source="result" originalQuestion={reading.question} />
      </section>
    </div>
  );
}
