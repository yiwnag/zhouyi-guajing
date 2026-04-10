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
  const [progress, setProgress] = useState(initialStatus === "pending" ? 16 : 100);
  const [errorMessage, setErrorMessage] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [interpretation, setInterpretation] = useState<AiInterpretation | null>(
    initialStatus === "ready" ? initialInterpretation : null,
  );

  useEffect(() => {
    if (status === "ready") return;

    let canceled = false;
    let requestInFlight = false;

    const requestInterpretation = async () => {
      if (requestInFlight || canceled) return;
      requestInFlight = true;

      try {
        const response = await fetch(`/api/divination/interpret/${readingId}`, {
          method: "POST",
          cache: "no-store",
        });

        if (!response.ok) return;

        const payload = (await response.json()) as {
          ai_status?: "pending" | "ready" | "failed";
          ai_interpretation?: AiInterpretation | null;
          error_message?: string;
        };

        if (canceled) return;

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
        }
      } catch {
        if (!canceled) {
          setRetryCount((value) => value + 1);
        }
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

        if (canceled) return;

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
        if (!canceled) {
          setProgress((value) => Math.min(92, value + 3));
        }
      }
    }, 2200);

    return () => {
      canceled = true;
      window.clearInterval(pollTimer);
    };
  }, [readingId, status]);

  const suggestionCards = useMemo(
    () => uniqueCopy(interpretation?.suggestions ?? []).slice(0, 3),
    [interpretation?.suggestions],
  );

  const progressLabel =
    progress < 34
      ? "正在结合你的问题和卦象结构"
      : progress < 68
        ? "正在比对动爻、卦辞和爻辞"
        : "正在整理趋势判断与建议";

  if (status !== "ready") {
    return (
      <div className="grid gap-4 rounded-[1.4rem] border border-[rgba(247,211,151,0.18)] bg-[linear-gradient(180deg,rgba(247,211,151,0.12),rgba(255,255,255,0.04))] px-4 py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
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
          动画已经结束，AI 正在结合你的问题、卦象、动爻与原文生成正式解读。
          这里先不显示固定话术，等结果回来后会直接替换成完整分析。
        </p>
        {errorMessage ? (
          <p className="text-xs text-white/48">最近一次返回：{errorMessage}</p>
        ) : null}
      </div>
    );
  }

  if (!interpretation) {
    return null;
  }

  const sections = [
    {
      title: "整体判断",
      body: interpretation.overallJudgment,
    },
    {
      title: "卦象分析",
      body: interpretation.hexagramAnalysis,
    },
    interpretation.lineAnalysis.length > 0
      ? {
          title: "动爻解析",
          body: interpretation.lineAnalysis.join("\n"),
        }
      : null,
    {
      title: "趋势判断",
      body: interpretation.trendJudgment,
    },
  ].filter((item): item is { title: string; body: string } => item !== null);

  return (
    <div className="grid gap-4">
      <div className="grid gap-3">
        {sections.map((section) => (
          <div
            key={section.title}
            className="rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-4 text-sm leading-7 text-white/84"
          >
            <p className="mb-2 text-sm font-medium text-white">{section.title}</p>
            <div className="whitespace-pre-line">{section.body}</div>
          </div>
        ))}
      </div>

      {suggestionCards.length > 0 ? (
        <div className="grid gap-3">
          {suggestionCards.map((item, index) => (
            <div
              key={`${index + 1}-${item}`}
              className="rounded-[1.2rem] border border-[rgba(247,211,151,0.18)] bg-[rgba(247,211,151,0.08)] px-4 py-3 text-sm leading-7 text-white/92"
            >
              <p className="mb-1 text-sm font-medium text-[var(--sand)]">
                建议 {index + 1}
              </p>
              <p>{item}</p>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
