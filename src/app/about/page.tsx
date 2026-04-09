export const metadata = {
  title: "关于与边界 | 周易卦境",
};

export default function AboutPage() {
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-6 py-14 md:px-8 md:py-20">
      <section className="grid gap-4">
        <p className="text-xs uppercase tracking-[0.28em] text-[var(--ink-faint)]">
          About
        </p>
        <h1 className="max-w-4xl font-serif-display text-5xl leading-tight text-[var(--ink-deep)]">
          我们希望把周易解释成一种更能被现代人使用的观察工具。
        </h1>
        <p className="max-w-3xl text-base leading-8 text-[var(--ink-strong)]">
          这里保留大衍起卦的结构和节奏，但在表达上尽量减少门槛，让结果更像一场有边界的顾问式对话，而不是制造神秘感。
        </p>
      </section>
      <section className="grid gap-5 md:grid-cols-3">
        {[
          [
            "我们在做什么",
            "把完整模拟、快速起卦、白话结果页与后续追问放进一个更连贯的体验里。",
          ],
          [
            "我们不在做什么",
            "不把卦象包装成绝对预测，也不替代医疗、法律、投资等任何专业判断。",
          ],
          [
            "什么时候适合继续深解",
            "当你面临多个现实选择、背景信息复杂，或想把卦象进一步落到行动步骤时。",
          ],
        ].map(([title, body]) => (
          <article
            key={title}
            className="grid gap-3 rounded-[1.8rem] border border-[var(--line)] bg-white/80 p-6"
          >
            <h2 className="font-serif-display text-2xl text-[var(--ink-deep)]">
              {title}
            </h2>
            <p className="text-sm leading-7 text-[var(--ink-strong)]">{body}</p>
          </article>
        ))}
      </section>
      <section className="grid gap-4 rounded-[2rem] bg-[var(--paper-alt)] p-7">
        <h2 className="font-serif-display text-3xl text-[var(--ink-deep)]">
          免责声明
        </h2>
        <div className="grid gap-3 text-sm leading-8 text-[var(--ink-strong)]">
          <p>
            本站所有内容仅用于趋势参考、个人反思与沟通辅助，不构成医疗、法律、财务、投资、心理治疗等专业建议。
          </p>
          <p>
            任何重要决定，都应结合现实信息、专业判断与个人责任共同完成。若你需要深入讨论，可通过结果页或首页表单提交咨询意向。
          </p>
        </div>
      </section>
    </div>
  );
}
