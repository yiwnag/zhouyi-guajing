import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import Link from "next/link";

import "./globals.css";

const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "周易卦境 | 大衍起卦与顾问式解读",
  description:
    "面向初学者的周易大衍起卦网站，提供完整模拟、快速起卦、结果解读与人工深解入口。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className={`${manrope.variable} h-full antialiased`}>
      <body className="min-h-full bg-[var(--paper)] text-[var(--ink-deep)]">
        <div className="relative min-h-screen overflow-x-hidden">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[44rem] bg-[radial-gradient(circle_at_top,rgba(210,168,109,0.28),transparent_52%),radial-gradient(circle_at_18%_18%,rgba(58,87,96,0.16),transparent_30%)]" />
          <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[rgba(251,247,241,0.92)] backdrop-blur-xl">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-8">
              <Link href="/" className="grid gap-0.5">
                <span className="font-serif-display text-[1.35rem] tracking-[0.08em] text-[var(--ink-deep)]">
                  周易卦境
                </span>
                <span className="text-[12px] uppercase tracking-[0.28em] text-[var(--ink-faint)]">
                  Dayan Divination Studio
                </span>
              </Link>
              <nav className="hidden items-center gap-7 text-[15px] text-[var(--ink-soft)] md:flex">
                <Link href="/qigua" className="transition hover:text-[var(--ink-deep)]">
                  起卦
                </Link>
                <Link href="/learn" className="transition hover:text-[var(--ink-deep)]">
                  学习
                </Link>
                <Link href="/about" className="transition hover:text-[var(--ink-deep)]">
                  关于
                </Link>
              </nav>
            </div>
          </header>
          <main>{children}</main>
          <footer className="border-t border-[var(--line)] bg-[var(--paper-alt)]">
            <div className="mx-auto grid max-w-7xl gap-6 px-6 py-10 text-[15px] text-[var(--ink-soft)] md:grid-cols-[1.4fr_1fr_1fr] md:px-8">
              <div className="grid gap-2">
                <p className="font-serif-display text-xl text-[var(--ink-deep)]">
                  周易卦境
                </p>
                <p className="max-w-md leading-7">
                  用更温和、清楚、可信的方式，让传统大衍起卦进入现代人的提问场景。
                </p>
              </div>
              <div className="grid gap-2">
                <p className="text-[13px] uppercase tracking-[0.2em] text-[var(--ink-faint)]">
                  页面
                </p>
                <Link href="/qigua">起卦入口</Link>
                <Link href="/learn">周易入门</Link>
                <Link href="/about">方法边界</Link>
              </div>
              <div className="grid gap-2">
                <p className="text-[13px] uppercase tracking-[0.2em] text-[var(--ink-faint)]">
                  提醒
                </p>
                <p className="leading-7">
                  本站内容用于趋势参考与自我反思，不替代医疗、法律、投资等专业意见。
                </p>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
