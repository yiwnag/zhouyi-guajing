import {
  HEXAGRAMS,
  LINE_POSITION_GUIDANCE,
  TRIGRAMS,
  type TrigramCode,
} from "@/lib/zhouyi";

export type DivinationMode = "ritual" | "quick" | "professional";

export type RitualStep = {
  lineIndex: number;
  changeIndex: number;
  handLeft: number;
  handRight: number;
  remainder: number;
  stalksAfter: number;
  note: string;
};

export type DivinationReading = {
  id: string;
  question: string;
  mode: DivinationMode;
  createdAt: string;
  lineValues: number[];
  movingLines: number[];
  primaryCode: string;
  changedCode: string;
  primaryName: string;
  changedName: string;
  summary: string;
  baseInterpretation: {
    overview: string;
    plainLanguage: string;
    advice: string[];
    lineNotes: string[];
  };
  aiInterpretation?: {
    headline: string;
    overview: string;
    guidance: string[];
    lineFocus: string[];
    classicQuote?: string;
  };
  ritualSteps: RitualStep[];
};

type QuestionIntent =
  | "sports_prediction"
  | "yes_no_decision"
  | "relationship"
  | "career"
  | "money"
  | "general";

const THREE_CHANGE_TOTALS = [24, 28, 32, 36];
const LINE_CHANGE_NOTES = [
  "先分二，以一象三才，进入这一爻的起算。",
  "第二变用于看局势的中段张力，决定这一爻的倾向。",
  "第三变收束成形，这一爻的阴阳与动静由此确定。",
];

function randomInt(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function chooseLineValue(): number {
  const roll = Math.random();

  if (roll < 0.06) return 6;
  if (roll < 0.43) return 7;
  if (roll < 0.82) return 8;
  return 9;
}

function normalizeRemainder(value: number) {
  return value % 4 === 0 ? 4 : value % 4;
}

function getLineBinary(value: number) {
  return value === 7 || value === 9 ? "1" : "0";
}

function getChangedLineBinary(value: number) {
  if (value === 6) return "1";
  if (value === 9) return "0";
  return getLineBinary(value);
}

function deriveHexagram(code: string) {
  const upper = TRIGRAMS[code.slice(0, 3) as TrigramCode];
  const lower = TRIGRAMS[code.slice(3) as TrigramCode];
  const record = HEXAGRAMS[code];

  return { record, upper, lower };
}

function inferQuestionIntent(question: string): QuestionIntent {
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

function buildIntentSummary(
  intent: QuestionIntent,
  question: string,
  primary: ReturnType<typeof deriveHexagram>,
  changed: ReturnType<typeof deriveHexagram>,
  movingLines: number[],
) {
  if (intent === "sports_prediction") {
    return {
      summary:
        movingLines.length > 0
          ? `${primary.record.name}为本，${changed.record.name}为变。这一卦更像在说比赛过程会有起伏，不适合把它理解成一边倒，更像是“前段能看出势头，临场执行决定胜负”。`
          : `${primary.record.name}为本，${changed.record.name}为变。这一卦更偏向“优势不算悬殊，但节奏更稳的一方占先”，不是那种毫无悬念的走势。`,
      overview: `${primary.record.name}卦的重心不在空谈运气，而在${primary.upper.keywords[0]}与${primary.lower.keywords[1]}。如果你问的是“${question}”，这卦更像是在判断哪一边更能把节奏稳住、把关键节点处理好，而不是单看纸面强弱。`,
      plainLanguage:
        movingLines.length > 0
          ? `这不是一场从头到尾都很平的局。${movingLines.length}条动爻说明过程里会有反复、转折或突然拉开的阶段，临场决策与失误控制会比表面状态更关键。`
          : "这次卦象没有明显动爻，说明局面虽然有输赢倾向，但更像是稳扎稳打拉出来的差距，不是大开大合的乱战型走势。",
      advice: [
        "如果你是看胜负，不要只盯纸面强弱，重点看哪一方更能稳住中段节奏。",
        "如果你还要继续判断，可把视角放到关键团、资源交换和失误率，而不是单个高光操作。",
        movingLines.length > 2
          ? "动爻偏多，说明临场变数大，更适合把这场看成“有倾向但不稳胆”的局。"
          : "动爻不算夸张，说明比赛走势虽有波动，但未必会脱离整体倾向。",
      ],
    };
  }

  if (intent === "yes_no_decision") {
    return {
      summary: `${primary.record.name}为本，${changed.record.name}为变。这卦更适合先判断“现在推进是否合时”，而不是急着追一个绝对的对错结论。`,
      overview: `${primary.record.name}卦把重点放在${primary.upper.keywords[1]}与${primary.lower.keywords[2]}。对“${question}”这类是否型问题来说，它更像是在回答：不是单纯能不能，而是当下用什么姿态做这件事更合适。`,
      plainLanguage:
        movingLines.length > 0
          ? `有动爻，说明事情本身还在变化。它不是死结，但也不是马上拍板就一定顺。`
          : "没有动爻，表示局势暂时较稳。与其强行推进，不如先看清现有条件是否已经齐备。",
      advice: [
        "先判断节奏是否成熟，再判断值不值得推进。",
        "如果必须做决定，优先选那个更容易落地、代价更可控的方向。",
        "别把这卦理解成替你拍板，它更像在告诉你现在该怎么做决定。",
      ],
    };
  }

  if (intent === "relationship") {
    return {
      summary: `${primary.record.name}为本，${changed.record.name}为变。这卦更像是在看关系里的节奏、边界和表达方式，而不是一句话定结果。`,
      overview: `${primary.record.name}卦落点在${primary.upper.keywords[0]}与${primary.lower.keywords[1]}。如果你问的是“${question}”，这次重点不是情绪有多浓，而是谁更愿意调整互动方式。`,
      plainLanguage:
        movingLines.length > 0
          ? "有动爻，说明关系并非完全停住，关键在于有没有人先把方式调对。"
          : "没有动爻，表示关系短期内不会突然翻盘，更多还是延续当前互动结构。",
      advice: [
        "先看对方是否有稳定回应，再决定自己要不要继续加码。",
        "不要只追求一句明确表态，先判断互动方式是否顺。",
        "如果你要推进，建议小步确认，不要一口气把期待压上去。",
      ],
    };
  }

  if (intent === "career") {
    return {
      summary: `${primary.record.name}为本，${changed.record.name}为变。这卦更重视推进顺序、资源配合和执行质量。`,
      overview: `${primary.record.name}卦提醒你把“${question}”拆开来看：先看结构是否成立，再看动作是否值得加码。`,
      plainLanguage:
        movingLines.length > 0
          ? "有动爻，说明这件事还在变。机会不是没有，但更像需要边推进边校准。"
          : "没有动爻，说明当前格局比较定型，短期内未必会因为一次动作彻底改观。",
      advice: [
        "先判断资源、人和、时机三者是否同时到位。",
        "如果要推进，优先推动最能验证结果的那一步。",
        "别急着全盘押注，先用小动作换明确信号。",
      ],
    };
  }

  if (intent === "money") {
    return {
      summary: `${primary.record.name}为本，${changed.record.name}为变。这卦更适合看风险控制和节奏，不适合当成直接的收益承诺。`,
      overview: `${primary.record.name}卦下，问题“${question}”更应该先看边界与风险，再看回报空间。`,
      plainLanguage:
        movingLines.length > 0
          ? "有动爻，说明变量还不少，收益和波动会同时存在。"
          : "没有动爻，表示短期结构偏稳，但并不等于会自动带来明显增益。",
      advice: [
        "先看自己能承受多大波动，再考虑是否要继续推进。",
        "不要把局部利好放大成整体确定性。",
        "这类问题更适合把卦象当成风险提醒，而不是收益预测。",
      ],
    };
  }

  return {
    summary: `${primary.record.name}为本，${changed.record.name}为变。眼下更适合以${primary.upper.keywords[1]}统筹方向，以${primary.lower.keywords[2]}落实细节。`,
    overview: `${primary.record.name}卦以${primary.upper.image}上${primary.lower.image}下成势，重点落在${primary.upper.keywords[0]}与${primary.lower.keywords[1]}。如果你问的是“${question}”，这更像是在提醒你先看清局势结构，再决定发力的顺序。`,
    plainLanguage:
      movingLines.length > 0
        ? `本卦显示眼前局面已有基础，但不是完全静止。${movingLines.length}条动爻说明事情正在调整中，变卦${changed.record.name}提示后续会朝“${changed.upper.keywords[0]}、${changed.lower.keywords[0]}”的方向演变。`
        : "本卦没有动爻，表示局势短期内相对稳定。与其急着改变，不如把当前结构看清，把节奏站稳。",
    advice: [
      primary.upper.advice,
      primary.lower.advice,
      movingLines.length > 2
        ? "动爻偏多，说明变量较多，短期内更适合分阶段推进，不宜一次押满。"
        : "动爻不多，重点不是到处试，而是抓住最关键的一步先做对。",
    ],
  };
}

function buildInterpretation(
  question: string,
  primaryCode: string,
  changedCode: string,
  lineValues: number[],
) {
  const primary = deriveHexagram(primaryCode);
  const changed = deriveHexagram(changedCode);
  const movingLines = lineValues
    .map((value, index) => (value === 6 || value === 9 ? index + 1 : null))
    .filter((value): value is number => value !== null);
  const intent = inferQuestionIntent(question);

  const intentCopy = buildIntentSummary(
    intent,
    question,
    primary,
    changed,
    movingLines,
  );

  const lineNotes = movingLines.length
    ? movingLines.map((lineNumber) => {
        const value = lineValues[lineNumber - 1];
        const dynamicTone =
          value === 9
            ? "阳爻发动，代表主动调整与推进。"
            : "阴爻发动，代表局势需要回收、修正或换位思考。";

        return `第${lineNumber}爻动：${LINE_POSITION_GUIDANCE[lineNumber - 1]}${dynamicTone}`;
      })
    : ["本次无动爻，适合先稳定节奏、观察回响，再决定是否进一步动作。"];

  return {
    summary: intentCopy.summary,
    baseInterpretation: {
      overview: intentCopy.overview,
      plainLanguage: intentCopy.plainLanguage,
      advice: intentCopy.advice,
      lineNotes,
    },
  };
}

function finalizeReading(
  question: string,
  mode: DivinationMode,
  lineValues: number[],
  ritualSteps: RitualStep[],
): DivinationReading {
  const primaryBottomUp = lineValues.map(getLineBinary).join("");
  const changedBottomUp = lineValues.map(getChangedLineBinary).join("");
  const primaryCode = primaryBottomUp.split("").reverse().join("");
  const changedCode = changedBottomUp.split("").reverse().join("");
  const { summary, baseInterpretation } = buildInterpretation(
    question,
    primaryCode,
    changedCode,
    lineValues,
  );
  const movingLines = lineValues
    .map((value, index) => (value === 6 || value === 9 ? index + 1 : null))
    .filter((value): value is number => value !== null);

  return {
    id: crypto.randomUUID(),
    question,
    mode,
    createdAt: new Date().toISOString(),
    lineValues,
    movingLines,
    primaryCode,
    changedCode,
    primaryName: HEXAGRAMS[primaryCode].name,
    changedName: HEXAGRAMS[changedCode].name,
    summary,
    baseInterpretation,
    ritualSteps,
  };
}

function buildRitualSteps(lineIndex: number, finalValue: number): RitualStep[] {
  let stalksAfter = 49;

  return Array.from({ length: 3 }, (_, changeIndex) => {
    const remainingChanges = 2 - changeIndex;
    const possibleTotals = THREE_CHANGE_TOTALS.filter(
      (candidate) =>
        stalksAfter - candidate >= finalValue * 4 &&
        stalksAfter - candidate <= finalValue * 4 + remainingChanges * 12,
    );
    const totalRemoved =
      changeIndex === 2
        ? stalksAfter - finalValue * 4
        : possibleTotals[randomInt(0, possibleTotals.length - 1)];
    const handLeft = randomInt(18, 31);
    const handRight = stalksAfter - handLeft - 1;
    const remainder = totalRemoved === 36 ? 9 : totalRemoved === 24 ? 5 : 4;
    stalksAfter -= totalRemoved;

    return {
      lineIndex,
      changeIndex: changeIndex + 1,
      handLeft,
      handRight,
      remainder,
      stalksAfter,
      note: LINE_CHANGE_NOTES[changeIndex],
    };
  });
}

function buildManualLine(
  lineIndex: number,
  leftCounts: [number, number, number],
) {
  let stalksAfter = 49;
  const steps: RitualStep[] = [];

  for (const [index, rawLeft] of leftCounts.entries()) {
    const maxLeft = stalksAfter - 2;

    if (!Number.isInteger(rawLeft) || rawLeft < 1 || rawLeft > maxLeft) {
      throw new Error(`第${lineIndex}爻第${index + 1}变的左手策数不合法。`);
    }

    const handLeft = rawLeft;
    const handRight = stalksAfter - handLeft - 1;
    const leftRemainder = normalizeRemainder(handLeft);
    const rightRemainder = normalizeRemainder(handRight);
    const remainder = 1 + leftRemainder + rightRemainder;
    stalksAfter -= remainder;

    steps.push({
      lineIndex,
      changeIndex: index + 1,
      handLeft,
      handRight,
      remainder,
      stalksAfter,
      note: LINE_CHANGE_NOTES[index],
    });
  }

  if (![24, 28, 32, 36].includes(stalksAfter)) {
    throw new Error(`第${lineIndex}爻三变后未能成爻，请检查分策。`);
  }

  return {
    finalValue: stalksAfter / 4,
    steps,
  };
}

export function createDivination(
  question: string,
  mode: Exclude<DivinationMode, "professional">,
): DivinationReading {
  const lineValues = Array.from({ length: 6 }, chooseLineValue);
  const ritualSteps =
    mode === "ritual"
      ? lineValues.flatMap((value, index) => buildRitualSteps(index + 1, value))
      : [];

  return finalizeReading(question, mode, lineValues, ritualSteps);
}

export function createProfessionalDivination(
  question: string,
  manualLines: [number, number, number][],
) {
  if (manualLines.length !== 6) {
    throw new Error("专业板需要完整填写六爻，每爻三变。");
  }

  const lineValues: number[] = [];
  const ritualSteps: RitualStep[] = [];

  manualLines.forEach((line, index) => {
    const { finalValue, steps } = buildManualLine(index + 1, line);
    lineValues.push(finalValue);
    ritualSteps.push(...steps);
  });

  return finalizeReading(question, "professional", lineValues, ritualSteps);
}

export function previewManualLine(leftCounts: Array<number | null | undefined>) {
  if (leftCounts.length !== 3 || leftCounts.some((value) => value == null)) {
    return null;
  }

  try {
    const normalized = leftCounts.map((value) => Number(value)) as [
      number,
      number,
      number,
    ];
    return buildManualLine(1, normalized).finalValue;
  } catch {
    return null;
  }
}

export function buildFollowupReply(
  reading: DivinationReading,
  userQuestion: string,
) {
  const intent = inferQuestionIntent(userQuestion);

  if (intent === "sports_prediction") {
    return [
      `围绕“${userQuestion}”这个问题，这一卦更适合被理解为判断比赛走势与倾向，而不是机械断一个绝对比分。`,
      `本次本卦是${reading.primaryName}，变卦是${reading.changedName}。它提示比赛里真正拉开差距的，往往不是纸面状态，而是中段节奏、失误控制和关键资源处理。`,
      reading.movingLines.length > 0
        ? `动爻落在第${reading.movingLines.join("、")}爻，说明这场会有起伏和转折，更像“有优势方，但过程不一定平”。`
        : "这次没有动爻，表示走势相对稳，不太像来回剧烈翻转的局。",
      "如果你还想继续问，可以把问题压得更具体，比如“前中后期谁更占先”“是否会打满”“更适合看哪一边临场发挥”。",
    ].join("");
  }

  return [
    `围绕你刚才追问的“${userQuestion}”，这次更值得看的不是抽象结论，而是事情推进时的重点顺序。`,
    `本次本卦是${reading.primaryName}，变卦是${reading.changedName}。它提示你先把“${reading.baseInterpretation.advice[0]}”落到现实动作里，再去期待结果变化。`,
    reading.movingLines.length > 0
      ? `动爻落在第${reading.movingLines.join("、")}爻，说明变化并非没有机会，只是需要你根据局势调整表达方式、合作边界或推进节奏。`
      : "这次没有动爻，更像是在提醒你先稳住，不要因为焦虑而频繁换方向。",
    "如果你愿意进一步做人工深解，建议把背景、时间范围和你最在意的选择分歧一起补充出来，解读会更贴近现实。",
  ].join("");
}
