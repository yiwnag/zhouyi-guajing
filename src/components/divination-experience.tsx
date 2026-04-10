"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useMemo, useState } from "react";

import type { RitualStep } from "@/lib/divination";

type DivinationMode = "ritual" | "quick";

type DivinationResponse = {
  id: string;
  question: string;
  mode: "ritual" | "quick" | "professional";
  ai_status?: "pending" | "ready" | "failed" | null;
  hexagram_primary: string;
  hexagram_changed: string;
  moving_lines: number[];
  line_values: number[];
  summary: string;
  ritual_steps: RitualStep[];
};

const BOARD_WIDTH = 1080;
const BOARD_HEIGHT = 620;
const TOKEN_SIZE = 28;
const TOKEN_SCATTER_GAP = 38;

const modeCopy: Record<
  DivinationMode,
  { title: string; body: string; footnote: string }
> = {
  ritual: {
    title: "完整模拟",
    body: "自动演示六爻三变的过程，但不需要你手动画线。系统会按每一变随机分成左右两堆，再完成挂一、取余与收束。",
    footnote: "适合认真问一件事，也适合第一次完整体验大衍起卦。",
  },
  quick: {
    title: "快速模式",
    body: "保留同样的落卦结构，但跳过过程展示，直接进入结果页看本卦、变卦和解读。",
    footnote: "适合已经明确问题，只想先快速看走势的人。",
  },
};

function createSeededRandom(seed: number) {
  let value = seed * 9301 + 49297;

  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296;
    return value / 4294967296;
  };
}

function normalizeRemainder(value: number) {
  return value % 4 === 0 ? 4 : value % 4;
}

function buildScatterTokens(count: number, seed: number) {
  const random = createSeededRandom(seed);
  const placed: Array<{ x: number; y: number }> = [];

  return Array.from({ length: count }, (_, index) => {
    let attempts = 0;
    let x = 0;
    let y = 0;

    do {
      x = 110 + random() * 840;
      y = 68 + random() * 454;
      attempts += 1;
    } while (
      attempts < 240 &&
      placed.some(
        (point) => Math.hypot(point.x - x, point.y - y) < TOKEN_SCATTER_GAP,
      )
    );

    placed.push({ x, y });

    return {
      id: seed * 100 + index,
      scatterX: x,
      scatterY: y,
    };
  });
}

function buildPilePosition(index: number, side: "left" | "right", seed: number) {
  const random = createSeededRandom(seed + index * 17 + (side === "left" ? 1 : 2));
  const column = index % 8;
  const row = Math.floor(index / 8);
  const baseX = side === "left" ? 166 : 664;

  return {
    left: baseX + column * 26 + (random() - 0.5) * 8,
    top: 118 + row * 18 + (random() - 0.5) * 8,
  };
}

function lineLabel(value: number | null) {
  if (value === 6) return "老阴";
  if (value === 7) return "少阳";
  if (value === 8) return "少阴";
  if (value === 9) return "老阳";
  return "待成爻";
}

function lineBeforeCount(step: RitualStep) {
  return step.handLeft + step.handRight + 1;
}

function toPercent(value: number, total: number) {
  return `${(value / total) * 100}%`;
}

function normalizeStepForPlayback(step: RitualStep) {
  const remainder =
    Number.isFinite(step.remainder) && step.remainder > 0 ? step.remainder : 4;
  const stalksAfter =
    Number.isFinite(step.stalksAfter) && step.stalksAfter > 0 ? step.stalksAfter : 40;
  const totalRemoved = remainder + 1;
  const stalksBefore = stalksAfter + totalRemoved;
  const fallbackLeft = Math.max(6, Math.floor((stalksBefore - 1) * 0.54));
  const fallbackRight = Math.max(1, stalksBefore - fallbackLeft - 1);
  const handLeft =
    Number.isFinite(step.handLeft) && step.handLeft > 0 ? step.handLeft : fallbackLeft;
  const handRight =
    Number.isFinite(step.handRight) && step.handRight > 0
      ? step.handRight
      : Math.max(1, stalksBefore - handLeft - 1) || fallbackRight;

  return {
    ...step,
    handLeft,
    handRight,
    remainder,
    stalksAfter,
  };
}

function buildStepVisual(step: RitualStep) {
  const normalizedStep = normalizeStepForPlayback(step);
  const totalCount = lineBeforeCount(normalizedStep);
  const leftCount = normalizedStep.handLeft;
  const rightCount = normalizedStep.handRight;
  const seed = normalizedStep.lineIndex * 100 + normalizedStep.changeIndex * 7;
  const tokens = buildScatterTokens(totalCount, seed);
  const leftRemainder = normalizeRemainder(normalizedStep.handLeft);
  const rightRemainder = normalizeRemainder(normalizedStep.handRight);
  const nextCount = totalCount - (1 + leftRemainder + rightRemainder);

  return {
    step: normalizedStep,
    seed,
    totalCount,
    leftCount,
    rightCount,
    tokens,
    leftRemainder,
    rightRemainder,
    nextCount,
    removed: totalCount - nextCount,
  };
}

function currentStatus(step: RitualStep, phase: "scatter" | "gather") {
  const normalizedStep = normalizeStepForPlayback(step);

  if (phase === "scatter") {
    return `系统正在随机分成左右两堆，准备完成第${normalizedStep.lineIndex}爻第${normalizedStep.changeIndex}变。`;
  }

  return `左手 ${normalizedStep.handLeft}，右手 ${normalizedStep.handRight}，挂一后归余，收束为本变后余策 ${normalizedStep.stalksAfter}。`;
}

function StageSummary({
  lineIndex,
  changeIndex,
  currentCount,
  lineValues,
  question,
  note,
}: {
  lineIndex: number;
  changeIndex: number;
  currentCount: number;
  lineValues: Array<number | null>;
  question: string;
  note: string;
}) {
  return (
    <aside className="grid content-start gap-4 rounded-[2rem] border border-[rgba(255,235,205,0.14)] bg-[linear-gradient(180deg,#33241b,#241811)] p-6 text-white shadow-[0_20px_60px_rgba(18,12,9,0.28)]">
      <div className="grid gap-2">
        <p className="text-[13px] uppercase tracking-[0.2em] text-[rgba(244,230,209,0.74)]">
          当前进度
        </p>
        <h2 className="font-serif-display text-4xl text-[rgba(255,246,233,0.98)]">
          第{lineIndex}爻，第{changeIndex}变
        </h2>
        <p className="text-base leading-8 text-[rgba(255,241,222,0.88)]">
          当前手中余策 {currentCount}。完整模拟会自动完成分策，只把每一变如何随机分堆、挂一取余和收束演示出来。
        </p>
      </div>

      <div className="rounded-[1.5rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.06)] p-5">
        <p className="text-[15px] leading-8 text-[rgba(255,241,222,0.9)]">
          你问的是：{question}
        </p>
      </div>

      <div className="grid gap-3 rounded-[1.5rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.06)] p-5">
        <div className="flex items-center justify-between text-[15px] text-[rgba(255,241,222,0.8)]">
          <span>六爻预览</span>
          <span>自下而上</span>
        </div>
        <div className="grid gap-3">
          {[...lineValues].reverse().map((value, index) => {
            const lineNo = 6 - index;
            const isYang = value === 7 || value === 9;

            return (
              <div key={`line-preview-${lineNo}`} className="grid gap-1.5">
                <div className="flex items-center justify-between text-[15px] text-[rgba(255,241,222,0.92)]">
                  <span>第{lineNo}爻</span>
                  <span>{lineLabel(value)}</span>
                </div>
                {value == null ? (
                  <div className="h-3 rounded-full bg-[rgba(255,255,255,0.12)]" />
                ) : isYang ? (
                  <div className="h-3 rounded-full bg-[rgba(250,240,225,0.98)] shadow-[0_0_12px_rgba(255,225,176,0.16)]" />
                ) : (
                  <div className="flex gap-3">
                    <div className="h-3 flex-1 rounded-full bg-[rgba(250,240,225,0.98)] shadow-[0_0_12px_rgba(255,225,176,0.16)]" />
                    <div className="h-3 flex-1 rounded-full bg-[rgba(250,240,225,0.98)] shadow-[0_0_12px_rgba(255,225,176,0.16)]" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-3 rounded-[1.5rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.06)] p-5">
        <p className="text-[13px] uppercase tracking-[0.16em] text-[rgba(255,236,210,0.68)]">
          本变说明
        </p>
        <p className="text-base leading-8 text-[rgba(255,246,235,0.94)]">{note}</p>
      </div>
    </aside>
  );
}

function AutoStepBoard({
  currentStep,
  reading,
  stepIndex,
  stepsLength,
  completedLineValues,
}: {
  currentStep: RitualStep;
  reading: DivinationResponse;
  stepIndex: number;
  stepsLength: number;
  completedLineValues: Array<number | null>;
}) {
  const [phase, setPhase] = useState<"scatter" | "gather">("scatter");

  useEffect(() => {
    const gatherTimer = window.setTimeout(() => {
      setPhase("gather");
    }, 840);

    return () => window.clearTimeout(gatherTimer);
  }, []);

  const stepVisual = useMemo(() => buildStepVisual(currentStep), [currentStep]);
  const progress =
    (((stepIndex + (phase === "gather" ? 0.64 : 0.24)) / stepsLength) * 100) || 0;

  const lineValues = [...completedLineValues];

  if (phase === "gather" && currentStep.changeIndex === 3) {
    lineValues[currentStep.lineIndex - 1] = reading.line_values[currentStep.lineIndex - 1];
  }

  const status = currentStatus(currentStep, phase);

  return (
    <>
      <div className="grid gap-4 rounded-[1.8rem] border border-[rgba(255,235,205,0.1)] bg-[rgba(255,255,255,0.04)] p-4 md:p-5">
        <div className="grid gap-2 md:flex md:items-end md:justify-between">
          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--sand)]">
              Ritual Playback
            </p>
            <h2 className="font-serif-display text-3xl leading-tight md:text-5xl">
              完整模拟正在自动演示每一变
            </h2>
            <p className="max-w-3xl text-sm leading-7 text-[rgba(255,244,232,0.84)] md:text-base md:leading-8">
              这次问题是“{reading.question}”。完整模拟不再画线，而是每一变自动随机分成左右两堆，再完成挂一、取余与收束。
            </p>
          </div>
          <div className="w-fit rounded-full border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.06)] px-4 py-2 text-[13px] text-[rgba(255,245,232,0.92)] md:text-[15px]">
            第{currentStep.lineIndex}爻 · 第{currentStep.changeIndex}变
          </div>
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between text-xs text-[rgba(255,241,222,0.78)] md:text-sm">
            <span>
              当前进度 {Math.min(stepIndex + 1, stepsLength)}/{stepsLength}
            </span>
            <span>六爻三变自动演示中</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-700"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid min-h-0 gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,0.35fr)]">
        <section className="grid min-h-0 gap-4 rounded-[2.2rem] bg-[linear-gradient(180deg,#2c2018,#1b130e)] p-4 text-white shadow-[0_34px_120px_rgba(29,20,15,0.24)] md:gap-5 md:p-6">
          <div className="relative overflow-hidden rounded-[1.9rem] border border-[rgba(255,235,205,0.1)] bg-[radial-gradient(circle_at_top,rgba(220,184,132,0.18),transparent_32%),radial-gradient(circle_at_bottom,rgba(84,59,41,0.28),transparent_46%),linear-gradient(180deg,#473528,#2a1d15)] shadow-[inset_0_1px_0_rgba(255,241,222,0.06),inset_0_-40px_80px_rgba(0,0,0,0.16)]">
            <div className="relative aspect-[1080/620] w-full min-h-[260px]">
              <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] [background-size:24px_24px]" />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,246,232,0.08),transparent_22%),radial-gradient(circle_at_80%_90%,rgba(255,210,140,0.06),transparent_26%)]" />

              <div className="absolute left-[4.5%] top-[4%] rounded-full border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-3 py-1.5 text-[11px] font-medium text-[rgba(255,245,232,0.96)] shadow-[0_10px_30px_rgba(12,8,6,0.16)] sm:px-4 sm:py-2 sm:text-[15px]">
                左堆 {stepVisual.leftCount}
              </div>
              <div className="absolute right-[4.5%] top-[4%] rounded-full border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-3 py-1.5 text-[11px] font-medium text-[rgba(255,245,232,0.96)] shadow-[0_10px_30px_rgba(12,8,6,0.16)] sm:px-4 sm:py-2 sm:text-[15px]">
                右堆 {stepVisual.rightCount}
              </div>
              <div className="absolute left-1/2 top-[4%] -translate-x-1/2 rounded-full border border-[rgba(247,211,151,0.2)] bg-[rgba(245,210,152,0.12)] px-3 py-1.5 text-[10px] font-medium text-[rgba(255,244,228,0.94)] shadow-[0_10px_24px_rgba(12,8,6,0.14)] sm:px-4 sm:py-2 sm:text-[14px]">
                随机分堆 · 自动取余
              </div>

              {stepVisual.tokens.map((token, index) => {
                const isHung = index === stepVisual.leftCount;
                const isLeft = index < stepVisual.leftCount;
                const pileIndex = isLeft ? index : index - stepVisual.leftCount - 1;
                const pilePosition = buildPilePosition(
                  pileIndex,
                  isLeft ? "left" : "right",
                  stepVisual.seed,
                );
                const hungPosition = {
                  left: BOARD_WIDTH / 2 - TOKEN_SIZE / 2,
                  top: 112,
                };
                const target =
                  phase === "scatter"
                    ? { left: token.scatterX, top: token.scatterY }
                    : isHung
                      ? hungPosition
                      : pilePosition;

                return (
                  <div
                    key={token.id}
                    className={`absolute rounded-full border transition-[left,top,transform,opacity,background-color,border-color,box-shadow] duration-700 ${
                      isHung
                        ? "border-[rgba(248,220,173,0.34)] bg-[radial-gradient(circle_at_32%_28%,rgba(247,218,157,0.98),rgba(209,154,84,0.95)_50%,rgba(108,66,28,0.96)_100%)] shadow-[0_14px_28px_rgba(13,9,6,0.38)]"
                        : phase === "scatter"
                          ? "border-[rgba(255,247,233,0.28)] bg-[radial-gradient(circle_at_32%_28%,rgba(255,249,241,0.98),rgba(226,204,173,0.92)_48%,rgba(116,80,44,0.96)_100%)] shadow-[0_12px_24px_rgba(10,7,5,0.34)]"
                          : isLeft
                            ? "border-[rgba(255,247,233,0.34)] bg-[radial-gradient(circle_at_32%_28%,rgba(255,250,244,1),rgba(240,223,197,0.96)_52%,rgba(137,100,63,0.96)_100%)] shadow-[0_14px_28px_rgba(13,9,6,0.38)]"
                            : "border-[rgba(248,220,173,0.34)] bg-[radial-gradient(circle_at_32%_28%,rgba(247,218,157,0.98),rgba(209,154,84,0.95)_50%,rgba(108,66,28,0.96)_100%)] shadow-[0_14px_28px_rgba(13,9,6,0.38)]"
                    }`}
                    style={{
                      width: toPercent(TOKEN_SIZE, BOARD_WIDTH),
                      height: toPercent(TOKEN_SIZE, BOARD_HEIGHT),
                      left: toPercent(target.left, BOARD_WIDTH),
                      top: toPercent(target.top, BOARD_HEIGHT),
                      transform:
                        phase === "scatter"
                          ? `translate(${(index % 5) - 2}px, ${(index % 4) - 1}px) scale(1)`
                          : "scale(0.98)",
                      opacity: 1,
                    }}
                  >
                    <span className="absolute left-[20%] top-[18%] h-[24%] w-[24%] rounded-full bg-white/50 blur-[1px]" />
                    <span className="absolute inset-[12%] rounded-full border border-black/8" />
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 rounded-[1.5rem] border border-[rgba(255,235,205,0.14)] bg-[rgba(18,12,9,0.5)] p-4 shadow-[0_24px_60px_rgba(10,7,5,0.2)] backdrop-blur-sm md:gap-4 md:p-5">
            <p className="text-[14px] leading-7 text-[rgba(255,245,232,0.96)] md:text-[16px] md:leading-8">
              {status}
            </p>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] md:px-4 md:py-4">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[rgba(255,236,210,0.68)] md:text-[13px]">
                  挂一后左余
                </p>
                <p className="mt-2 text-2xl font-semibold text-[rgba(255,248,238,0.98)] md:text-3xl">
                  {stepVisual.leftRemainder}
                </p>
              </div>
              <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] md:px-4 md:py-4">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[rgba(255,236,210,0.68)] md:text-[13px]">
                  挂一后右余
                </p>
                <p className="mt-2 text-2xl font-semibold text-[rgba(255,248,238,0.98)] md:text-3xl">
                  {stepVisual.rightRemainder}
                </p>
              </div>
              <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[rgba(255,255,255,0.08)] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] md:px-4 md:py-4">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[rgba(255,236,210,0.68)] md:text-[13px]">
                  本变共去策
                </p>
                <p className="mt-2 text-2xl font-semibold text-[rgba(255,248,238,0.98)] md:text-3xl">
                  {stepVisual.removed}
                </p>
              </div>
              <div className="rounded-[1.15rem] border border-[rgba(255,235,205,0.12)] bg-[linear-gradient(180deg,rgba(208,161,93,0.22),rgba(255,255,255,0.08))] px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] md:px-4 md:py-4">
                <p className="text-[11px] uppercase tracking-[0.12em] text-[rgba(255,236,210,0.72)] md:text-[13px]">
                  本变后余策
                </p>
                <p className="mt-2 text-2xl font-semibold text-[rgba(255,250,241,1)] md:text-3xl">
                  {stepVisual.nextCount}
                </p>
              </div>
            </div>
          </div>
        </section>

        <StageSummary
          lineIndex={currentStep.lineIndex}
          changeIndex={currentStep.changeIndex}
          currentCount={stepVisual.totalCount}
          lineValues={lineValues}
          question={reading.question}
          note={currentStep.note}
        />
      </div>
    </>
  );
}

function RitualPlayback({
  reading,
  onComplete,
}: {
  reading: DivinationResponse;
  onComplete: () => void;
}) {
  const [stepIndex, setStepIndex] = useState(0);
  const steps = reading.ritual_steps;
  const currentStep = steps[stepIndex];

  const completedLineValues = useMemo(() => {
    const values: Array<number | null> = Array.from({ length: 6 }, () => null);

    steps.slice(0, stepIndex).forEach((step) => {
      if (step.changeIndex === 3) {
        values[step.lineIndex - 1] = reading.line_values[step.lineIndex - 1];
      }
    });

    return values;
  }, [reading.line_values, stepIndex, steps]);

  useEffect(() => {
    if (!currentStep) {
      const doneTimer = window.setTimeout(onComplete, 1100);
      return () => window.clearTimeout(doneTimer);
    }

    const stepTimer = window.setTimeout(() => {
      setStepIndex((value) => value + 1);
    }, 2080);

    return () => window.clearTimeout(stepTimer);
  }, [currentStep, onComplete]);

  if (!currentStep) {
    return (
      <div className="fixed inset-0 z-50 grid place-items-center bg-[rgba(22,15,10,0.84)] px-4 py-6 backdrop-blur-sm">
        <div className="grid max-w-3xl gap-4 rounded-[2.4rem] border border-[rgba(255,235,205,0.14)] bg-[linear-gradient(180deg,#2d2118,#1b130f)] p-10 text-center text-white shadow-[0_40px_120px_rgba(10,7,5,0.38)]">
          <p className="text-xs uppercase tracking-[0.3em] text-[var(--sand)]">
            Ritual Complete
          </p>
          <h3 className="font-serif-display text-5xl leading-tight">
            六爻已成，正在落定结果
          </h3>
          <p className="text-base leading-8 text-[rgba(255,243,228,0.88)]">
            本次由“{reading.hexagram_primary}”起势，演变为“{reading.hexagram_changed}”。下一步将进入结果页，继续看本卦、变卦与原文解读。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-[rgba(22,15,10,0.84)] px-4 py-6 backdrop-blur-sm">
      <div className="mx-auto grid h-full max-w-[min(96vw,1680px)] gap-6 overflow-hidden rounded-[2.5rem] border border-[rgba(255,235,205,0.12)] bg-[linear-gradient(180deg,#2b1f18,#19110d)] p-5 text-white shadow-[0_50px_160px_rgba(9,6,4,0.38)] md:p-6">
        <AutoStepBoard
          key={`${currentStep.lineIndex}-${currentStep.changeIndex}`}
          currentStep={currentStep}
          reading={reading}
          stepIndex={stepIndex}
          stepsLength={steps.length}
          completedLineValues={completedLineValues}
        />
      </div>
    </div>
  );
}

export function DivinationExperience() {
  const router = useRouter();
  const [mode, setMode] = useState<DivinationMode>("ritual");
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [ritualReading, setRitualReading] = useState<DivinationResponse | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!question.trim()) {
      setError("请先写下你此刻最想确认的那件事。");
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/divination", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.trim(),
          mode,
        }),
      });

      const data = (await response.json()) as
        | (DivinationResponse & { error?: string })
        | { error?: string };

      if (!response.ok || !("id" in data)) {
        setError(data.error ?? "起卦暂时失败，请稍后再试。");
        setIsSubmitting(false);
        return;
      }

      if (mode === "ritual") {
        void fetch(`/api/divination/interpret/${data.id}`, {
          method: "POST",
          cache: "no-store",
        }).catch(() => null);
        setRitualReading(data);
        setIsSubmitting(false);
        return;
      }

      router.push(`/jieguo/${data.id}`);
    } catch {
      setError("起卦暂时失败，请稍后再试。");
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
        <form
          onSubmit={handleSubmit}
          className="grid gap-5 rounded-[2rem] border border-[var(--line)] bg-white/92 p-6 shadow-[0_20px_60px_rgba(38,27,18,0.08)] backdrop-blur"
        >
          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-faint)]">
              起卦入口
            </p>
            <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
              先把问题放稳，再决定怎么起这一卦。
            </h2>
            <p className="max-w-2xl text-sm leading-7 text-[var(--ink-strong)]">
              尽量只问一件事，例如合作、关系、工作选择或节奏判断。问题越具体，结果越容易落到现实行动里。
            </p>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {(["ritual", "quick"] as DivinationMode[]).map((item) => {
              const current = modeCopy[item];

              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMode(item)}
                  className={`grid gap-2 rounded-[1.5rem] border p-5 text-left transition ${
                    mode === item
                      ? "border-[var(--ink-deep)] bg-[var(--paper-alt)]"
                      : "border-[var(--line)] bg-[var(--paper)] hover:border-[var(--ink-soft)]"
                  }`}
                >
                  <span className="text-sm font-semibold text-[var(--ink-deep)]">
                    {current.title}
                  </span>
                  <span className="text-sm leading-7 text-[var(--ink-strong)]">
                    {current.body}
                  </span>
                  <span className="text-xs text-[var(--ink-faint)]">
                    {current.footnote}
                  </span>
                </button>
              );
            })}
          </div>

          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={5}
            placeholder="例如：这份新的合作邀约，是否适合我在未来两个月正式答应？"
            className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--paper)] px-4 py-4 text-sm leading-7 text-[var(--ink-deep)] outline-none placeholder:text-[var(--ink-faint)]"
          />

          {error ? <p className="text-sm text-[#a33e30]">{error}</p> : null}

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <p className="text-xs text-[var(--ink-faint)]">
              完整模拟会自动播放六爻三变，快速模式会直接进入结果页。
            </p>
            <button
              type="submit"
              disabled={isSubmitting}
              className="h-12 rounded-full bg-[var(--ink-deep)] px-6 text-sm font-medium text-white transition hover:bg-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting ? "解读生成中..." : "开始起卦"}
            </button>
          </div>
        </form>

        <aside className="grid gap-5 rounded-[2rem] bg-[var(--ink-deep)] p-6 text-white shadow-[0_30px_100px_rgba(34,24,18,0.25)]">
          <div className="grid gap-2">
            <p className="text-xs uppercase tracking-[0.3em] text-[var(--sand)]">
              专业板
            </p>
            <h3 className="font-serif-display text-3xl">
              进入独立分策界面，亲手把散落的棋子分成两堆。
            </h3>
            <p className="text-sm leading-7 text-white/86">
              专业板会进入单独页面。你可以自己在桌面上画出分界线，系统再按真实大衍规则自动挂一、取余、成爻。
            </p>
          </div>

          <div className="grid gap-4 rounded-[1.5rem] border border-white/12 bg-white/6 p-5">
            <p className="text-sm leading-7 text-white/84">
              六爻共走十八次分策，每一变都会有收束动画和余策变化，最后再统一进入结果页。
            </p>
            <p className="text-sm leading-7 text-white/84">
              这一模式更偏向沉浸式参与，适合想亲手完成整个起卦过程的人。
            </p>
          </div>

          <Link
            href="/qigua/professional"
            className="inline-flex h-12 items-center justify-center rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--ink-deep)] transition hover:brightness-105"
          >
            进入专业板
          </Link>
        </aside>
      </div>

      {ritualReading ? (
        <RitualPlayback
          reading={ritualReading}
          onComplete={() => router.push(`/jieguo/${ritualReading.id}`)}
        />
      ) : null}
    </>
  );
}
