import { getClassicHexagramText } from "@/lib/classics";
import { generatePrimaryInterpretationWithMiniMax } from "@/lib/minimax";
import { getReading, updateReading } from "@/lib/store";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const reading = await getReading(id);

  if (!reading) {
    return Response.json({ error: "未找到对应的卦象记录。" }, { status: 404 });
  }

  return Response.json({
    id: reading.id,
    ai_status: reading.aiStatus ?? (reading.aiInterpretation ? "ready" : "pending"),
    ai_interpretation:
      reading.aiStatus === "ready" ? reading.aiInterpretation ?? null : null,
  });
}

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const reading = await getReading(id);

  if (!reading) {
    return Response.json({ error: "未找到对应的卦象记录。" }, { status: 404 });
  }

  if (reading.aiInterpretation && reading.aiStatus === "ready") {
    return Response.json({
      id: reading.id,
      ai_status: "ready",
      ai_interpretation: reading.aiInterpretation,
    });
  }

  await updateReading(id, (current) => ({
    ...current,
    aiStatus: "pending",
    aiInterpretation:
      current.aiStatus === "ready" ? current.aiInterpretation : undefined,
  }));

  const classicText = getClassicHexagramText(reading.primaryName);

  try {
    const aiInterpretation = await generatePrimaryInterpretationWithMiniMax(reading);
    aiInterpretation.classicQuote ||= classicText?.judgment ?? "";

    const updated = await updateReading(id, (current) => ({
      ...current,
      aiInterpretation,
      aiStatus: "ready",
    }));

    return Response.json({
      id,
      ai_status: "ready",
      ai_interpretation: updated?.aiInterpretation ?? aiInterpretation,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "AI 解卦生成失败。";

    console.error("[divination/interpret] MiniMax generation failed", {
      id,
      message,
    });

    await updateReading(id, (current) => ({
      ...current,
      aiStatus: "failed",
      aiInterpretation:
        current.aiStatus === "ready" ? current.aiInterpretation : undefined,
    }));

    return Response.json({
      id,
      ai_status: "failed",
      ai_interpretation: null,
      error_message: message,
    });
  }
}
