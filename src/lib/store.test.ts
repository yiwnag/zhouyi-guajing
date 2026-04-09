import { describe, expect, it } from "vitest";
import path from "node:path";

describe("store", () => {
  it("persists and reads back a divination reading", async () => {
    process.env.ZHOUYI_RUNTIME_DIR = path.join(
      process.cwd(),
      `.runtime-test-reading-${crypto.randomUUID()}`,
    );

    const { createDivination } = await import("@/lib/divination");
    const { getReading, saveReading } = await import("@/lib/store");

    const reading = createDivination("我这周适合推进这个合作吗", "quick");
    await saveReading(reading);

    const saved = await getReading(reading.id);

    expect(saved?.id).toBe(reading.id);
    expect(saved?.question).toBe("我这周适合推进这个合作吗");
    expect(saved?.primaryName).toBeTruthy();
  });

  it("counts saved leads", async () => {
    process.env.ZHOUYI_RUNTIME_DIR = path.join(
      process.cwd(),
      `.runtime-test-leads-${crypto.randomUUID()}`,
    );

    const { getLeadCount, saveLead } = await import("@/lib/store");

    await saveLead({
      id: crypto.randomUUID(),
      name: "测试用户",
      contact: "wechat:test",
      originalQuestion: "我和对方还有机会吗",
      consent: true,
      source: "result",
      createdAt: new Date().toISOString(),
      note: "测试备注",
    });

    await saveLead({
      id: crypto.randomUUID(),
      name: "第二个用户",
      contact: "phone:123456",
      originalQuestion: "这份工作值得去吗",
      consent: true,
      source: "home",
      createdAt: new Date().toISOString(),
      note: "",
    });

    const count = await getLeadCount();
    expect(count).toBe(2);
  });
});
