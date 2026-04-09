"use client";

import { FormEvent, useDeferredValue, useState, useTransition } from "react";

type FollowupChatProps = {
  followupContextId: string;
};

export function FollowupChat({ followupContextId }: FollowupChatProps) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isPending, startTransition] = useTransition();
  const deferredQuestion = useDeferredValue(question);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const trimmed = question.trim();
    if (!trimmed) return;

    startTransition(async () => {
      const response = await fetch("/api/followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          followup_context_id: followupContextId,
          user_question: trimmed,
        }),
      });
      const data = (await response.json()) as { answer?: string; error?: string };
      setAnswer(data.answer ?? data.error ?? "暂时无法生成追问解读。");
    });
  }

  return (
    <section className="grid gap-5 rounded-[2rem] border border-[var(--line)] bg-white p-6 shadow-[0_20px_80px_rgba(56,42,31,0.08)]">
      <div className="grid gap-2">
        <p className="text-xs uppercase tracking-[0.3em] text-[var(--ink-faint)]">
          AI 追问
        </p>
        <h2 className="font-serif-display text-2xl text-[var(--ink-deep)]">
          围绕这一次卦象继续追问
        </h2>
        <p className="max-w-2xl text-sm leading-7 text-[var(--ink-strong)]">
          这里的回答会绑定当前卦象和你的原始问题，只做补充说明，不替代人工深解。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-3">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          rows={4}
          placeholder="例如：如果我这个月主动推进，这件事的节奏该怎么拿捏？"
          className="rounded-[1.5rem] border border-[var(--line)] bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink-deep)] outline-none placeholder:text-[var(--ink-faint)]"
        />

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <p className="text-xs text-[var(--ink-faint)]">
            当前输入 {deferredQuestion.trim().length} 字
          </p>
          <button
            type="submit"
            disabled={isPending}
            className="h-11 rounded-full bg-[var(--ink-deep)] px-5 text-sm font-medium text-white transition hover:bg-[var(--ink-strong)] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isPending ? "解读中..." : "继续追问"}
          </button>
        </div>
      </form>

      {answer ? (
        <div className="rounded-[1.5rem] bg-[var(--paper-alt)] p-5 text-sm leading-7 text-[var(--ink-strong)]">
          {answer}
        </div>
      ) : null}
    </section>
  );
}
