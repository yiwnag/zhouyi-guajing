"use client";

import { useEffect, useMemo, useState } from "react";

type AiInterpretation = {
  overallJudgment: string;
  hexagramAnalysis: string;
  lineAnalysis: string[];
  trendJudgment: string;
  suggestions: string[];
  classicQuote?: string;
};

function normalizeText(value: string) {
  return value
    .replace(/\s+/g, "")
    .replace(/[，。；：、“”‘’（）《》〈〉【】]/g, "");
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

export function AiReadingPanel({
  readingId,
  initialInterpretation,
  initialStatus,
}: {
  readingId: string;
  initialInterpretation: AiInterpretation | null;
  initialStatus: "pending" | "ready" | "failed";
}) {
  const [status, setStatus] = useState(initialStatus);
  const [progress, setProgress] = useState(initialStatus === "pending" ? 18 : 100);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [interpretation, setInterpretation] = useState<AiInterpretation | null>(
    initialStatus === "ready" ? initialInterpretation : null,
  );

  useEffect(() => {
    if (status === "ready") return;

    let requestInFlight = false;

    const requestInterpretation = async () => {
      if (requestInFlight) return;
      requestInFlight = true;

      try {
        const postResponse = await fetch(`/api/divination/interpret/${readingId}`, {
          method: "POST",
          cache: "no-store",
        });

        if (postResponse.ok) {
          const payload = (await postResponse.json()) as {
            ai_status?: "pending" | "ready" | "failed";
            ai_interpretation?: AiInterpretation | null;
            error_message?: string;
          };

          if (payload.ai_status === "ready" && payload.ai_interpretation) {
            setInterpretation(payload.ai_interpretation);
            setStatus("ready");
            setProgress(100);
            setErrorMessage("");
            requestInFlight = false;
            return;
          }

          if (payload.ai_status === "failed") {
            setRetryCount((value) => value + 1);
            setStatus("pending");
            setErrorMessage(payload.error_message ?? "");
          }
        }
      } catch {
        setRetryCount((value) => value + 1);
      } finally {
        requestInFlight = false;
      }
    };

    void requestInterpretation();

    const pollTimer = window.setInterval(async () => {
      try {
        const response = await fetch(`/api/divination/interpret/${readingId}`, {
          cache: "no-store",
        });

        if (!response.ok) return;

        const payload = (await response.json()) as {
          ai_status?: "pending" | "ready" | "failed";
          ai_interpretation?: AiInterpretation | null;
          error_message?: string;
        };

        if (payload.ai_status === "ready" && payload.ai_interpretation) {
          setInterpretation(payload.ai_interpretation);
          setStatus("ready");
          setProgress(100);
          setErrorMessage("");
          return;
        }

        if (payload.ai_status === "failed") {
          setRetryCount((value) => value + 1);
          setStatus("pending");
          setErrorMessage(payload.error_message ?? "");
          void requestInterpretation();
          return;
        }

        setProgress((value) => Math.min(92, value + (value < 50 ? 8 : 4)));
      } catch {
        setProgress((value) => Math.min(92, value + 3));
      }
    }, 2000);

    return () => window.clearInterval(pollTimer);
  }, [readingId, status]);

  const suggestionCards = useMemo(
    () => uniqueCopy(interpretation?.suggestions ?? []).slice(0, 3),
    [interpretation?.suggestions],
  );

  const progressLabel =
    progress < 34
      ? "正在结合你的问题与卦象结构"
      : progress < 68
        ? "正在比对动爻、卦辞与爻辞"
        : "正在整理趋势判断与建议";

  if (status !== "ready") {
    return (
      <div className="grid gap-3 rounded-[1.4rem] border border-[rgba(247,211,151,0.18)] bg-[linear-gradient(180deg,rgba(247,211,151,0.12),rgba(255,255,255,0.04))] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="flex items-center justify-between gap-3">
          <div className="grid gap-1">
            <p className="text-sm font-medium text-white/94">正在解卦</p>
            <p className="text-xs text-white/64">
              {retryCount > 0 ? `${progressLabel}，正在自动重试` : progressLabel}
            </p>
          </div>
          <p className="text-sm text-white/72">{progress}%</p>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-sm leading-7 text-white/78">
          动画已经结束，AI 正在结合你的问题、卦象、动爻和原文生成正式解读。这里先不展示固定内容，等返回后会直接替换成完整分析。
        </p>
        {errorMessage ? (
          <p className="text-xs text-white/48">最近一次返回：{errorMessage}</p>
        ) : null}
      </div>
    );
  }

  const readyInterpretation = interpretation;

  if (!readyInterpretation) {
    return null;
  }

  return (
    <div className="grid gap-4">
      <div className="grid gap-3">
        {[
          readyInterpretation.overallJudgment,
          readyInterpretation.hexagramAnalysis,
          readyInterpretation.trendJudgment,
        ].map((item) => (
          <div
            key={item}
            className="rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-3 text-sm leading-7 text-white/84"
          >
            {item}
          </div>
        ))}
      </div>

      {readyInterpretation.lineAnalysis.length > 0 ? (
        <div className="grid gap-3">
          {readyInterpretation.lineAnalysis.map((item) => (
            <div
              key={item}
              className="rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-3 text-sm leading-7 text-white/84"
            >
              {item}
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3">
        {suggestionCards.map((item) => (
          <div
            key={item}
            className="rounded-[1.2rem] border border-[rgba(247,211,151,0.18)] bg-[rgba(247,211,151,0.08)] px-4 py-3 text-sm leading-7 text-white/92"
          >
            {item}
          </div>
        ))}
      </div>
    </div>
  );
}
