import { getLeadCount, saveLead } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      name?: string;
      contact?: string;
      originalQuestion?: string;
      note?: string;
      consent?: boolean;
      source?: "home" | "result";
    };

    const name = body.name?.trim() ?? "";
    const contact = body.contact?.trim() ?? "";
    const originalQuestion = body.originalQuestion?.trim() ?? "";

    if (!name || !contact) {
      return Response.json(
        { message: "请补全称呼和联系方式，我们才能继续为你跟进。" },
        { status: 400 },
      );
    }

    if (!body.consent) {
      return Response.json(
        { message: "请先勾选免责声明与知情同意。" },
        { status: 400 },
      );
    }

    await saveLead({
      id: crypto.randomUUID(),
      name,
      contact,
      originalQuestion,
      note: body.note?.trim(),
      consent: true,
      source: body.source === "home" ? "home" : "result",
      createdAt: new Date().toISOString(),
    });

    const count = await getLeadCount();

    return Response.json({
      message: `已收到你的信息，这是第 ${count} 条咨询意向，我们会尽快联系你。`,
    });
  } catch {
    return Response.json(
      { message: "提交暂时失败，请稍后再试。" },
      { status: 500 },
    );
  }
}
