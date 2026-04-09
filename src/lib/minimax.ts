import { getClassicHexagramText } from "@/lib/classics";
import type { DivinationReading } from "@/lib/divination";
import { deriveHexagram, inferQuestionIntent } from "@/lib/interpretation";

const MINIMAX_BASE_URL = "https://api.minimaxi.com/v1";
const THINK_TAG_PATTERN = /<think>[\s\S]*?<\/think>/g;
const RETRYABLE_STATUS_CODES = new Set([429, 500, 502, 503, 504, 529]);

type MiniMaxMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type MiniMaxResponse = {
  choices?: Array<{
    message?: {
      content?: string | null;
      reasoning_details?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    message?: string;
  };
};

export type AiReadingInterpretation = {
  overallJudgment: string;
  hexagramAnalysis: string;
  lineAnalysis: string[];
  trendJudgment: string;
  suggestions: string[];
  classicQuote?: string;
};

function normalizeContent(
  message?: {
    content?: string | null;
    reasoning_details?: Array<{ text?: string }>;
  },
) {
  const content = (message?.content ?? "").replace(THINK_TAG_PATTERN, "").trim();

  if (content) {
    return content;
  }

  return (
    message?.reasoning_details
      ?.map((item) => item.text?.trim() ?? "")
      .filter(Boolean)
      .join("\n")
      .trim() ?? ""
  );
}

async function requestMiniMax(messages: MiniMaxMessage[]) {
  const apiKey = process.env.MINIMAX_API_KEY;
  const model = process.env.MINIMAX_MODEL || "MiniMax-M2.7";

  if (!apiKey) {
    throw new Error("未配置 MINIMAX_API_KEY。");
  }

  let lastError = "MiniMax 请求失败。";

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const response = await fetch(`${MINIMAX_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.35,
        max_completion_tokens: 1600,
        n: 1,
        reasoning_split: true,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(60000),
    });

    const payload = (await response.json()) as MiniMaxResponse;

    if (response.ok) {
      const answer = normalizeContent(payload.choices?.[0]?.message);

      if (!answer) {
        throw new Error("MiniMax 返回内容为空。");
      }

      return answer;
    }

    lastError =
      payload.error?.message || `MiniMax 请求失败（状态码 ${response.status}）。`;

    if (!RETRYABLE_STATUS_CODES.has(response.status) || attempt === 2) {
      break;
    }

    await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
  }

  throw new Error(lastError);
}

function formatReadingContext(reading: DivinationReading) {
  const primary = deriveHexagram(reading.primaryCode);
  const changed = deriveHexagram(reading.changedCode);
  const classic = getClassicHexagramText(reading.primaryName);
  const changedClassic = getClassicHexagramText(reading.changedName);
  const allPrimaryLines = classic
    ? [
        `初爻：${classic.lines[1]}`,
        `二爻：${classic.lines[2]}`,
        `三爻：${classic.lines[3]}`,
        `四爻：${classic.lines[4]}`,
        `五爻：${classic.lines[5]}`,
        `上爻：${classic.lines[6]}`,
      ]
    : [];
  const movingLineTexts = reading.movingLines
    .map((lineNumber) => {
      const lineText = classic?.lines[lineNumber as 1 | 2 | 3 | 4 | 5 | 6];
      return lineText ? `第 ${lineNumber} 爻爻辞：${lineText}` : "";
    })
    .filter(Boolean);

  return [
    `问题类型：${inferQuestionIntent(reading.question)}`,
    `原始问题：${reading.question}`,
    `起卦模式：${
      reading.mode === "ritual"
        ? "完整模拟大衍流程"
        : reading.mode === "professional"
          ? "专业板手动分策"
          : "快速模式"
    }`,
    `本卦：${reading.primaryName}`,
    `变卦：${reading.changedName}`,
    `本卦卦义主题：${primary.record.theme}`,
    `变卦卦义主题：${changed.record.theme}`,
    `本卦上卦：${primary.upper.name}，象为${primary.upper.image}，关键词：${primary.upper.keywords.join("、")}。`,
    `本卦下卦：${primary.lower.name}，象为${primary.lower.image}，关键词：${primary.lower.keywords.join("、")}。`,
    `变卦上卦：${changed.upper.name}，象为${changed.upper.image}，关键词：${changed.upper.keywords.join("、")}。`,
    `变卦下卦：${changed.lower.name}，象为${changed.lower.image}，关键词：${changed.lower.keywords.join("、")}。`,
    `动爻：${
      reading.movingLines.length > 0
        ? `第 ${reading.movingLines.join("、")} 爻`
        : "无动爻"
    }`,
    `白话总结：${reading.summary}`,
    `规则层结构概览：${reading.baseInterpretation.overview}`,
    `规则层白话理解：${reading.baseInterpretation.plainLanguage}`,
    `规则层行动建议：${reading.baseInterpretation.advice.join("；")}`,
    `规则层动爻说明：${reading.baseInterpretation.lineNotes.join("；")}`,
    classic ? `本卦卦辞原文：${classic.judgment}` : "",
    changedClassic ? `变卦卦辞原文：${changedClassic.judgment}` : "",
    classic ? `本卦六爻原文：${allPrimaryLines.join(" / ")}` : "",
    ...movingLineTexts,
  ]
    .filter(Boolean)
    .join("\n");
}

function parseSectionText(text: string, label: string) {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(
    `(?:【${escaped}】|${escaped}[:：])([\\s\\S]*?)(?=(?:【[^】]+】|(?:整体判断|卦象分析|动爻解析|趋势判断|建议)[:：])|$)`,
    "i",
  );
  const match = text.match(pattern);
  return match?.[1]?.trim() ?? "";
}

function normalizeInterpretationShape(value: unknown) {
  if (!value || typeof value !== "object") {
    throw new Error("AI 返回结构不是对象。");
  }

  const record = value as Record<string, unknown>;
  const lineAnalysis = Array.isArray(record.lineAnalysis)
    ? record.lineAnalysis.map((item) => String(item).trim()).filter(Boolean)
    : typeof record.lineAnalysis === "string"
      ? [record.lineAnalysis.trim()].filter(Boolean)
      : [];
  const suggestions = Array.isArray(record.suggestions)
    ? record.suggestions.map((item) => String(item).trim()).filter(Boolean)
    : typeof record.suggestions === "string"
      ? [record.suggestions.trim()].filter(Boolean)
      : [];

  const normalized: AiReadingInterpretation = {
    overallJudgment: String(record.overallJudgment ?? "").trim(),
    hexagramAnalysis: String(record.hexagramAnalysis ?? "").trim(),
    lineAnalysis,
    trendJudgment: String(record.trendJudgment ?? "").trim(),
    suggestions,
    classicQuote: String(record.classicQuote ?? "").trim() || undefined,
  };

  if (
    !normalized.overallJudgment ||
    !normalized.hexagramAnalysis ||
    !normalized.trendJudgment ||
    normalized.suggestions.length === 0
  ) {
    throw new Error("AI 返回结构不完整。");
  }

  return normalized;
}

function extractJsonObject(text: string) {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const candidate = (fenced?.[1] ?? text).trim();
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start !== -1 && end !== -1 && end > start) {
    const rawJson = candidate.slice(start, end + 1);

    try {
      return normalizeInterpretationShape(JSON.parse(rawJson));
    } catch {
      const compactJson = rawJson.replace(/,\s*([}\]])/g, "$1");
      return normalizeInterpretationShape(JSON.parse(compactJson));
    }
  }

  const overallJudgment = parseSectionText(text, "整体判断");
  const hexagramAnalysis = parseSectionText(text, "卦象分析");
  const trendJudgment = parseSectionText(text, "趋势判断");
  const lineBlock = parseSectionText(text, "动爻解析");
  const suggestionBlock = parseSectionText(text, "建议");

  const lineAnalysis = lineBlock
    .split(/\n+/)
    .map((item) => item.replace(/^[-•\d.、\s]+/, "").trim())
    .filter(Boolean);
  const suggestions = suggestionBlock
    .split(/\n+/)
    .map((item) => item.replace(/^[-•\d.、\s]+/, "").trim())
    .filter(Boolean);

  return normalizeInterpretationShape({
    overallJudgment,
    hexagramAnalysis,
    lineAnalysis,
    trendJudgment,
    suggestions,
  });
}

export async function generatePrimaryInterpretationWithMiniMax(
  reading: DivinationReading,
) {
  const questionIntent = inferQuestionIntent(reading.question);

  const messages: MiniMaxMessage[] = [
    {
      role: "system",
      content: [
        "你是一位精通《周易》的占卜解读专家，熟悉卦象、爻辞、象辞以及其在现实问题中的映射关系。",
        "你的任务是根据用户问题、本卦、变卦、动爻、上下卦含义、卦辞、六爻原文与规则层提示，输出一段逻辑严谨、贴合现实、具有启发性的解读。",
        "必须满足这些要求：",
        "1. 必须结合用户问题进行解释，不能只讲卦。",
        "2. 必须结合动爻作为重点分析；如果没有动爻，要明确说明整体爻势为何更重要。",
        "3. 解读结构必须清晰，遵循“现状 -> 变化 -> 建议”的逻辑。",
        "4. 不要使用过于玄幻、空泛或模板化的表达。",
        "5. 语言自然，像人在分析，不像机器拼接。",
        "6. 可以适当使用象征意义，但必须能够落到现实判断。",
        "7. 如果是涨跌、输赢、是否、成不成这类问题，第一段必须先正面回答倾向。",
        `当前问题类型：${questionIntent}。`,
        "输出必须是 JSON，不要附加代码块外解释。",
        'JSON 结构：{"overallJudgment":"【整体判断】...","hexagramAnalysis":"【卦象分析】...","lineAnalysis":["【动爻解析】..."],"trendJudgment":"【趋势判断】...","suggestions":["【建议】...","【建议】..."]}',
        "overallJudgment 必须直接回答用户最关心的核心判断。",
        "hexagramAnalysis 必须结合本卦、变卦、上下卦和卦义。",
        "lineAnalysis 必须优先解释动爻；无动爻时返回 1 条整体爻势说明。",
        "trendJudgment 必须总结后续更可能的变化方向。",
        "suggestions 必须是可执行建议，2 到 3 条。",
      ].join("\n"),
    },
    {
      role: "user",
      content: `这是本次起卦上下文：\n${formatReadingContext(reading)}`,
    },
  ];

  return extractJsonObject(await requestMiniMax(messages));
}

export async function generateFollowupWithMiniMax(
  reading: DivinationReading,
  userQuestion: string,
) {
  const messages: MiniMaxMessage[] = [
    {
      role: "system",
      content: [
        "你是一位克制、清晰、温和的周易解读顾问。",
        "你的任务是基于用户这一次已经生成的卦象，回答用户的追问。",
        "必须严格绑定给定的起卦上下文，不要脱离本次卦象泛泛而谈，也不要编造新的卦象结果。",
        "回答要求：",
        "1. 使用简体中文。",
        "2. 先直接回答用户这次追问，再解释为什么。",
        "3. 语言像顾问，不要神神叨叨，也不要鸡汤化。",
        "4. 可以引用本卦、变卦、动爻与原文，但术语要配白话解释。",
        "5. 给出 2 到 3 条现实中的可执行建议。",
        "6. 不要把内容表述为医疗、法律、投资等专业建议替代品。",
        "7. 控制在 220 到 420 字之间。",
      ].join("\n"),
    },
    {
      role: "user",
      content: `这是本次起卦上下文：\n${formatReadingContext(
        reading,
      )}\n\n用户这次的追问是：${userQuestion}`,
    },
  ];

  return requestMiniMax(messages);
}
