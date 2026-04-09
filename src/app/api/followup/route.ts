import { buildFollowupReply } from "@/lib/divination";
import { generateFollowupWithMiniMax } from "@/lib/minimax";
import { getReading } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      followup_context_id?: string;
      user_question?: string;
    };
    const contextId = body.followup_context_id?.trim() ?? "";
    const userQuestion = body.user_question?.trim() ?? "";

    if (!contextId || !userQuestion) {
      return Response.json(
        { error: "追问信息不完整，请重新输入。" },
        { status: 400 },
      );
    }

    const reading = await getReading(contextId);

    if (!reading) {
      return Response.json(
        { error: "这次起卦上下文已失效，请重新起卦后再追问。" },
        { status: 404 },
      );
    }

    try {
      const answer = await generateFollowupWithMiniMax(reading, userQuestion);

      return Response.json({
        answer,
        provider: "MiniMax-M2.7",
      });
    } catch {
      return Response.json({
        answer: buildFollowupReply(reading, userQuestion),
        provider: "fallback",
      });
    }
  } catch {
    return Response.json(
      { error: "追问服务暂时不可用，请稍后再试。" },
      { status: 500 },
    );
  }
}
