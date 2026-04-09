import {
  createDivination,
  createProfessionalDivination,
} from "@/lib/divination";
import { getClassicHexagramText } from "@/lib/classics";
import { saveReading } from "@/lib/store";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      question?: string;
      mode?: "ritual" | "quick" | "professional";
      manual_lines?: number[][];
    };
    const question = body.question?.trim() ?? "";
    const mode =
      body.mode === "quick" || body.mode === "professional"
        ? body.mode
        : "ritual";

    if (!question) {
      return Response.json(
        { error: "问题不能为空，请先写下你想确认的那件事。" },
        { status: 400 },
      );
    }

    const reading =
      mode === "professional"
        ? createProfessionalDivination(
            question,
            (body.manual_lines ?? []) as [number, number, number][],
          )
        : createDivination(question, mode);

    const classicText = getClassicHexagramText(reading.primaryName);

    reading.aiInterpretation = {
      headline: reading.summary,
      overview: reading.baseInterpretation.overview,
      guidance: reading.baseInterpretation.advice,
      lineFocus: reading.baseInterpretation.lineNotes,
      classicQuote: classicText?.judgment ?? "",
    };

    await saveReading(reading);

    return Response.json({
      id: reading.id,
      question: reading.question,
      mode: reading.mode,
      hexagram_primary: reading.primaryName,
      hexagram_changed: reading.changedName,
      moving_lines: reading.movingLines,
      line_values: reading.lineValues,
      summary: reading.summary,
      base_interpretation: reading.baseInterpretation,
      ai_interpretation: reading.aiInterpretation,
      ritual_steps: reading.ritualSteps,
      followup_context_id: reading.id,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "起卦服务暂时不可用，请稍后再试。";

    return Response.json({ error: message }, { status: 500 });
  }
}
