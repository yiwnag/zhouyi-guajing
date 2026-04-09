import { HEXAGRAMS, LINE_POSITION_GUIDANCE, TRIGRAMS, type TrigramCode } from "@/lib/zhouyi";

export type QuestionIntent =
  | "sports_prediction"
  | "yes_no_decision"
  | "relationship"
  | "career"
  | "money"
  | "general";

export type HexagramSnapshot = {
  record: {
    code: string;
    name: string;
    theme: string;
  };
  upper: (typeof TRIGRAMS)[TrigramCode];
  lower: (typeof TRIGRAMS)[TrigramCode];
};

export type InterpretationCopy = {
  summary: string;
  overview: string;
  plainLanguage: string;
  advice: string[];
};

export function deriveHexagram(code: string): HexagramSnapshot {
  const upper = TRIGRAMS[code.slice(0, 3) as TrigramCode];
  const lower = TRIGRAMS[code.slice(3) as TrigramCode];
  const record = HEXAGRAMS[code];

  return { record, upper, lower };
}

export function inferQuestionIntent(question: string): QuestionIntent {
  if (
    /(比赛|对局|输赢|胜负|比分|英雄联盟|LOL|电竞|球队|战队|谁赢|打得过)/i.test(
      question,
    )
  ) {
    return "sports_prediction";
  }

  if (
    /(是否|能不能|可不可以|行不行|要不要|该不该|值不值得|应该选|二选一)/.test(
      question,
    )
  ) {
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

export function buildIntentInterpretation(
  intent: QuestionIntent,
  question: string,
  primary: HexagramSnapshot,
  changed: HexagramSnapshot,
  movingLines: number[],
): InterpretationCopy {
  if (intent === "sports_prediction") {
    return {
      summary:
        movingLines.length > 0
          ? `${primary.record.name}为本，${changed.record.name}为变。这一卦更像在说比赛过程会有起伏，不适合把它理解成一边倒，更像是“前段能看出势头，临场执行决定胜负”。`
          : `${primary.record.name}为本，${changed.record.name}为变。这一卦更偏向“优势不算悬殊，但节奏更稳的一方占先”，不是那种毫无悬念的走势。`,
      overview: `${primary.record.name}卦的重点不在空谈运气，而在${primary.upper.keywords[0]}与${primary.lower.keywords[1]}。如果你问的是“${question}”，这更像是在判断哪一边更能把节奏稳住、把关键节点处理好，而不是单看纸面强弱。`,
      plainLanguage:
        movingLines.length > 0
          ? `这不是一场从头到尾都很平的局。${movingLines.length} 条动爻说明过程中会有反复、转折或突然拉开差距的阶段，临场决策与失误控制会比表面状态更关键。`
          : "这次卦象没有明显动爻，说明局面虽然有胜负倾向，但更像是稳扎稳打拉出来的差距，不是大开大合的乱战型走势。",
      advice: [
        "如果你是在看胜负，不要只盯纸面强弱，重点看哪一方更能稳住中段节奏。",
        "如果你还要继续判断，可以把视角放到关键团、资源交换和失误率，而不是单个高光操作。",
        movingLines.length > 2
          ? "动爻偏多，说明临场变量大，更适合把这场看成“有倾向但不稳胆”的局。"
          : "动爻不算夸张，说明比赛走势虽有波动，但未必会脱离整体倾向。",
      ],
    };
  }

  if (intent === "yes_no_decision") {
    return {
      summary: `${primary.record.name}为本，${changed.record.name}为变。这一卦更适合先判断“现在推进是否合时”，而不是急着追一个绝对的对错结论。`,
      overview: `${primary.record.name}卦把重点放在${primary.upper.keywords[1]}与${primary.lower.keywords[2]}。对“${question}”这种是否型问题来说，它更像是在回答：不是单纯能不能，而是当下用什么姿态做这件事更合适。`,
      plainLanguage:
        movingLines.length > 0
          ? "有动爻，说明事情本身还在变化。它不是死结，但也不是马上拍板就一定顺。"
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
      summary: `${primary.record.name}为本，${changed.record.name}为变。这一卦更像是在看关系里的节奏、边界和表达方式，而不是一句话定结果。`,
      overview: `${primary.record.name}卦落点在${primary.upper.keywords[0]}与${primary.lower.keywords[1]}。如果你问的是“${question}”，这次重点不是情绪有多满，而是谁更愿意调整互动方式。`,
      plainLanguage:
        movingLines.length > 0
          ? "有动爻，说明关系并非完全停住，关键在于有没有人先把方式调对。"
          : "没有动爻，表示关系短期内不会突然翻盘，更多还是延续当前互动结构。",
      advice: [
        "先看对方是否有稳定回应，再决定自己要不要继续加码。",
        "不要只追求一句明确表态，先判断互动方式是否顺。",
        "如果你要推进，建议小步确认，不要一口气把期望压上去。",
      ],
    };
  }

  if (intent === "career") {
    return {
      summary: `${primary.record.name}为本，${changed.record.name}为变。这一卦更重视推进顺序、资源配合和执行质量。`,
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
      summary: `${primary.record.name}为本，${changed.record.name}为变。这一卦更适合看风险控制和节奏，不适合当成直接的收益承诺。`,
      overview: `${primary.record.name}卦之下，问题“${question}”更应该先看边界与风险，再看回报空间。`,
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
    summary: `${primary.record.name}为本，${changed.record.name}为变。眼下更适合以${primary.upper.keywords[1]}统筹方向，以${primary.lower.keywords[2]}落实现实细节。`,
    overview: `${primary.record.name}卦以${primary.upper.image}上${primary.lower.image}下成势，重点落在${primary.upper.keywords[0]}与${primary.lower.keywords[1]}。如果你问的是“${question}”，这更像是在提醒你先看清局势结构，再决定发力的次序。`,
    plainLanguage:
      movingLines.length > 0
        ? `本卦显示眼前局面已有基础，但不是完全静止。${movingLines.length} 条动爻说明事情正在调整中，变卦 ${changed.record.name} 提示后续会朝“${changed.upper.keywords[0]}、${changed.lower.keywords[0]}”的方向演变。`
        : "本卦没有动爻，表示局势短期内相对稳定。与其急着改变，不如先把当前结构看清，把节奏站稳。",
    advice: [
      primary.upper.advice,
      primary.lower.advice,
      movingLines.length > 2
        ? "动爻偏多，说明变量较多，短期内更适合分阶段推进，不宜一次押满。"
        : "动爻不多，重点不是到处试，而是抓住最关键的一步先做对。",
    ],
  };
}

export function buildLineNotes(lineValues: number[], movingLines: number[]) {
  if (movingLines.length === 0) {
    return ["本次无动爻，适合先稳定节奏、观察回响，再决定是否进一步动作。"];
  }

  return movingLines.map((lineNumber) => {
    const value = lineValues[lineNumber - 1];
    const dynamicTone =
      value === 9
        ? "阳爻发动，代表主动调整与推进。"
        : "阴爻发动，代表局势需要回收、修正或换位思考。";

    return `第${lineNumber}爻动，${LINE_POSITION_GUIDANCE[lineNumber - 1]}${dynamicTone}`;
  });
}

export function buildFallbackFollowupReply(
  primaryName: string,
  changedName: string,
  movingLines: number[],
  firstAdvice: string,
  userQuestion: string,
  intent: QuestionIntent,
) {
  if (intent === "sports_prediction") {
    return [
      `围绕“${userQuestion}”这个问题，这一卦更适合理解为判断比赛走势与倾向，而不是机械断一个绝对比分。`,
      `本次本卦是 ${primaryName}，变卦是 ${changedName}。它提示比赛里真正拉开差距的，往往不是纸面状态，而是中段节奏、失误控制和关键资源处理。`,
      movingLines.length > 0
        ? `动爻落在第 ${movingLines.join("、")} 爻，说明这场会有起伏和转折，更像“有优势方，但过程不一定平”。`
        : "这次没有动爻，表示走势相对稳，不太像来回剧烈翻转的局。",
      "如果你还想继续问，可以把问题压得更具体，比如“前中后期谁更占先”“是否会打满”或“更适合看哪一边临场发挥”。",
    ].join("");
  }

  return [
    `围绕你刚才追问的“${userQuestion}”，这次更值得看的不是抽象结论，而是事情推进时的重点顺序。`,
    `本次本卦是 ${primaryName}，变卦是 ${changedName}。它提示你先把“${firstAdvice}”落到现实动作里，再去等待结果变化。`,
    movingLines.length > 0
      ? `动爻落在第 ${movingLines.join("、")} 爻，说明变化并非没有机会，只是需要你根据局势调整表达方式、合作边界或推进节奏。`
      : "这次没有动爻，更像是在提醒你先稳住，不要因为焦虑而频繁换方向。",
    "如果你愿意进一步做人工深解，建议把背景、时间范围和你最在意的选择拆开补充出来，解读会更贴近现实。",
  ].join("");
}
