import { getClassicHexagramText } from "@/lib/classics";
import type { DivinationReading } from "@/lib/divination";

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
  headline: string;
  overview: string;
  guidance: string[];
  lineFocus: string[];
  classicQuote?: string;
};

function normalizeContent(
  message?: {
    content?: string | null;
    reasoning_details?: Array<{ text?: string }>;
  },
) {
  const content = (message?.content ?? "").replace(THINK_TAG_PATTERN, "").trim();

  if (content) return content;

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
        temperature: 0.45,
        max_completion_tokens: 1200,
        n: 1,
        reasoning_split: true,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });

    const payload = (await response.json()) as MiniMaxResponse;

    if (response.ok) {
      const answer = normalizeContent(payload.choices?.[0]?.message);
      if (!answer) throw new Error("MiniMax 返回内容为空。");
      return answer;
    }

    lastError =
      payload.error?.message || `MiniMax 请求失败（${response.status}）。`;

    if (!RETRYABLE_STATUS_CODES.has(response.status) || attempt === 2) break;

    await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
  }

  throw new Error(lastError);
}

function inferQuestionIntent(question: string) {
  if (/(比赛|对局|输赢|胜负|比分|英雄联盟|LOL|电竞|球队|战队|谁赢|打得过)/i.test(question)) {
    return "sports_prediction";
  }

  if (/(是否|能不能|可不可以|行不行|要不要|该不该|值不值得|应该选|二选一)/.test(question)) {
    return "yes_no_decision";
  }

  if (/(感情|关系|复合|暧昧|恋爱|对象|伴侣|结婚)/.test(question)) {
    return "relationship";
  }

  if (/(工作|offer|项目|合作|面试|跳槽|事业|职位)/.test(question)) {
    return "career";
  }

  if (/(财运|钱|财务|投资|收入|回报|花销)/.test(question)) {
    return "money";
  }

  return "general";
}

function formatReadingContext(reading: DivinationReading) {
  const classic = getClassicHexagramText(reading.primaryName);
  const movingLineTexts = reading.movingLines
    .map((lineNumber) => {
      const lineText = classic?.lines[lineNumber as 1 | 2 | 3 | 4 | 5 | 6];
      return lineText ? `第${lineNumber}爻爻辞：${lineText}` : "";
    })
    .filter(Boolean);

  return [
    `问题类型：${inferQuestionIntent(reading.question)}`,
    `原始问题：${reading.question}`,
    `起卦模式：${reading.mode === "ritual" ? "完整模拟大衍流程" : reading.mode === "professional" ? "专业板手动分策" : "快速模式"}`,
    `本卦：${reading.primaryName}`,
    `变卦：${reading.changedName}`,
    `动爻：${reading.movingLines.length > 0 ? `第${reading.movingLines.join("、")}爻` : "无动爻"}`,
    `白话总结：${reading.summary}`,
    `规则层结构概览：${reading.baseInterpretation.overview}`,
    `规则层白话理解：${reading.baseInterpretation.plainLanguage}`,
    `规则层行动建议：${reading.baseInterpretation.advice.join("；")}`,
    `规则层动爻说明：${reading.baseInterpretation.lineNotes.join("；")}`,
    classic ? `本卦卦辞原文：${classic.judgment}` : "",
    ...movingLineTexts,
  ]
    .filter(Boolean)
    .join("\n");
}

function extractJsonObject(text: string) {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1] ?? text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("未找到可解析的 JSON。");
  }

  return JSON.parse(candidate.slice(start, end + 1)) as AiReadingInterpretation;
}

export async function generatePrimaryInterpretationWithMiniMax(
  reading: DivinationReading,
) {
  const questionIntent = inferQuestionIntent(reading.question);

  const messages: MiniMaxMessage[] = [
    {
      role: "system",
      content: [
        "你是一位克制、清楚、温和的周易解读顾问。",
        "你要根据用户的问题、本卦、变卦、动爻、规则层提示，以及给出的卦辞和爻辞原文，输出一份贴合这次问题的主解读。",
        "最重要的要求：不要先讲泛化结构，必须先正面回答用户到底在问什么。",
        `当前问题类型是：${questionIntent}。`,
        "如果是比赛胜负、谁更占优、哪边更有机会这类问题：",
        "1. headline 必须直接说“更偏向哪一边 / 更像五五开偏谁 / 更像有优势但不稳”这类判断。",
        "2. overview 第一两句必须正面回应胜负倾向，不要绕开问题。",
        "3. 不能假装掌握真实比赛数据，也不能写成绝对结果预言；要表达为“卦象更偏向的走势判断”。",
        "如果是是否型问题，overview 第一两句必须先回答“更适合推进 / 更适合观望 / 能做但要换方式”。",
        "如果是关系、工作、财务问题，overview 第一段必须先对应这个场景，而不是先说空泛结构。",
        "输出必须是 JSON，不要带 markdown 代码块外的解释。",
        "JSON 结构：",
        '{ "headline": "一句判断", "overview": "120到220字的整体解读", "guidance": ["建议1","建议2","建议3"], "lineFocus": ["1到3条结合动爻或当前稳定性的说明"] }',
        "headline 要短、直接、有判断；guidance 必须可执行；不要把内容写成医疗、法律、投资建议替代品。",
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
        "你是一位克制、清楚、温和的周易解读顾问。",
        "你的任务是基于用户这一次已经生成的卦象，回答用户的追问。",
        "必须严格绑定给定的起卦上下文，不要脱离本次卦象泛泛而谈，也不要编造新的卦象结果。",
        "回答要求：",
        "1. 使用简体中文。",
        "2. 先直接回应用户这次追问，再解释为什么。",
        "3. 语言像顾问，不要神神叨叨，也不要鸡汤化。",
        "4. 可以引用本卦、变卦、动爻，以及给定的原文，但术语要配白话解释。",
        "5. 给出 2 到 3 条现实中的可执行建议。",
        "6. 不要把内容表述为医疗、法律、投资等专业建议替代品。",
        "7. 控制在 220 到 420 字之间。",
      ].join("\n"),
    },
    {
      role: "user",
      content: `这是本次起卦上下文：\n${formatReadingContext(reading)}\n\n用户这次的追问是：${userQuestion}`,
    },
  ];

  return requestMiniMax(messages);
}
