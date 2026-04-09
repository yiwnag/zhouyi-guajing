"use client";

import { FormEvent, useState, useTransition } from "react";

type LeadFormProps = {
  source: "home" | "result";
  originalQuestion?: string;
  compact?: boolean;
};

export function LeadForm({
  source,
  originalQuestion = "",
  compact = false,
}: LeadFormProps) {
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const payload = {
      name: String(formData.get("name") ?? "").trim(),
      contact: String(formData.get("contact") ?? "").trim(),
      originalQuestion,
      note: String(formData.get("note") ?? "").trim(),
      consent: formData.get("consent") === "on",
      source,
    };

    startTransition(async () => {
      const response = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message: string };
      setMessage(result.message);

      if (response.ok) {
        event.currentTarget.reset();
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={`grid gap-3 ${
        compact ? "" : "rounded-[2rem] border border-white/15 bg-white/6 p-6 backdrop-blur"
      }`}
    >
      <input
        name="name"
        required
        placeholder="你的称呼"
        className="h-12 rounded-full border border-white/20 bg-black/28 px-4 text-sm text-white outline-none placeholder:text-white/65"
      />
      <input
        name="contact"
        required
        placeholder="微信 / 手机 / 邮箱"
        className="h-12 rounded-full border border-white/20 bg-black/28 px-4 text-sm text-white outline-none placeholder:text-white/65"
      />
      <textarea
        name="note"
        rows={compact ? 3 : 4}
        placeholder="想补充的背景，可选"
        className="rounded-[1.5rem] border border-white/20 bg-black/28 px-4 py-3 text-sm text-white outline-none placeholder:text-white/65"
      />
      <label className="flex items-start gap-3 text-sm leading-7 text-white/84">
        <input
          type="checkbox"
          name="consent"
          className="mt-1 size-4 rounded border-white/20"
          required
        />
        我已知晓本站内容仅用于趋势参考与自我反思，不替代医疗、法律、投资等专业意见。
      </label>
      <button
        type="submit"
        disabled={isPending}
        className="h-12 rounded-full bg-[var(--accent)] px-5 text-sm font-semibold text-[var(--ink-deep)] transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isPending ? "提交中..." : "预约人工深解"}
      </button>
      {message ? <p className="text-sm text-white">{message}</p> : null}
    </form>
  );
}
