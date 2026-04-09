export type TrigramCode =
  | "111"
  | "110"
  | "101"
  | "100"
  | "011"
  | "010"
  | "001"
  | "000";

export type Trigram = {
  code: TrigramCode;
  name: string;
  symbol: string;
  image: string;
  keywords: string[];
  tone: string;
  advice: string;
};

export type HexagramRecord = {
  code: string;
  name: string;
  theme: string;
};

export const TRIGRAMS: Record<TrigramCode, Trigram> = {
  "111": {
    code: "111",
    name: "乾",
    symbol: "☰",
    image: "天",
    keywords: ["开创", "决断", "担当"],
    tone: "主动、昂扬、需要定方向",
    advice: "适合先立志，再定步骤，避免只凭一时冲劲。",
  },
  "110": {
    code: "110",
    name: "兑",
    symbol: "☱",
    image: "泽",
    keywords: ["沟通", "悦纳", "协商"],
    tone: "轻灵、外放、重在人际互动",
    advice: "重视表达方式，坦诚比强推更有效。",
  },
  "101": {
    code: "101",
    name: "离",
    symbol: "☲",
    image: "火",
    keywords: ["洞察", "显现", "依附"],
    tone: "明亮、敏锐、适合看清重点",
    advice: "先辨真伪与轻重，再作决定，能少走弯路。",
  },
  "100": {
    code: "100",
    name: "震",
    symbol: "☳",
    image: "雷",
    keywords: ["启动", "突破", "行动"],
    tone: "有推动力，也容易带来局势变化",
    advice: "重要的不是急，而是让行动有次序。",
  },
  "011": {
    code: "011",
    name: "巽",
    symbol: "☴",
    image: "风",
    keywords: ["渗透", "布局", "顺势"],
    tone: "柔和而持久，强调影响与铺垫",
    advice: "先布势，再推进，小步快跑更稳。",
  },
  "010": {
    code: "010",
    name: "坎",
    symbol: "☵",
    image: "水",
    keywords: ["风险", "深度", "考验"],
    tone: "局面复杂，需要耐心和防线",
    advice: "先做风险识别，再谈扩张，保守不是退缩。",
  },
  "001": {
    code: "001",
    name: "艮",
    symbol: "☶",
    image: "山",
    keywords: ["停顿", "边界", "沉淀"],
    tone: "偏静，提醒收束与审视",
    advice: "能停下来整理边界，反而更容易看到出路。",
  },
  "000": {
    code: "000",
    name: "坤",
    symbol: "☷",
    image: "地",
    keywords: ["承载", "配合", "积累"],
    tone: "厚实、包容、适合先打基础",
    advice: "把资源、人心和节奏稳住，比急着求成更重要。",
  },
};

const hexagramNameMatrix: Record<string, string> = {
  "111111": "乾",
  "111110": "夬",
  "111101": "大有",
  "111100": "大壮",
  "111011": "小畜",
  "111010": "需",
  "111001": "大畜",
  "111000": "泰",
  "110111": "履",
  "110110": "兑",
  "110101": "睽",
  "110100": "归妹",
  "110011": "中孚",
  "110010": "节",
  "110001": "损",
  "110000": "临",
  "101111": "同人",
  "101110": "革",
  "101101": "离",
  "101100": "丰",
  "101011": "家人",
  "101010": "既济",
  "101001": "贲",
  "101000": "明夷",
  "100111": "无妄",
  "100110": "随",
  "100101": "噬嗑",
  "100100": "震",
  "100011": "益",
  "100010": "屯",
  "100001": "颐",
  "100000": "复",
  "011111": "姤",
  "011110": "大过",
  "011101": "鼎",
  "011100": "恒",
  "011011": "巽",
  "011010": "井",
  "011001": "蛊",
  "011000": "升",
  "010111": "讼",
  "010110": "困",
  "010101": "未济",
  "010100": "解",
  "010011": "涣",
  "010010": "坎",
  "010001": "蒙",
  "010000": "师",
  "001111": "遁",
  "001110": "咸",
  "001101": "旅",
  "001100": "小过",
  "001011": "渐",
  "001010": "蹇",
  "001001": "艮",
  "001000": "谦",
  "000111": "否",
  "000110": "萃",
  "000101": "晋",
  "000100": "豫",
  "000011": "观",
  "000010": "比",
  "000001": "剥",
  "000000": "坤",
};

export const HEXAGRAMS: Record<string, HexagramRecord> = Object.entries(
  hexagramNameMatrix,
).reduce(
  (accumulator, [code, name]) => {
    const upper = TRIGRAMS[code.slice(0, 3) as TrigramCode];
    const lower = TRIGRAMS[code.slice(3) as TrigramCode];

    accumulator[code] = {
      code,
      name,
      theme: `${upper.image}在${lower.image}之上，议题同时带着${upper.keywords[0]}与${lower.keywords[1]}的特征，关键在于把${upper.keywords[1]}与${lower.keywords[2]}协调起来。`,
    };

    return accumulator;
  },
  {} as Record<string, HexagramRecord>,
);

export function getHexagramMeta(code: string) {
  const upper = TRIGRAMS[code.slice(0, 3) as TrigramCode];
  const lower = TRIGRAMS[code.slice(3) as TrigramCode];

  return {
    hexagram: HEXAGRAMS[code],
    upper,
    lower,
  };
}

export const LINE_POSITION_GUIDANCE = [
  "事情刚刚起步，先看动机和准备是否到位。",
  "进入协作阶段，关键在配合与执行质量。",
  "局面开始复杂，容易因为心急而用力过猛。",
  "站到转折点，是否进退得宜会直接影响后势。",
  "核心资源与关键关系浮现，重在分寸和信任。",
  "结果将近，越到后段越需要克制与清醒。",
];

export const QUICK_FAQ = [
  {
    question: "大衍起卦适合问什么？",
    answer:
      "适合问方向、关系、决策、合作、变动时机等需要辨趋势的问题，不适合当作绝对答案机器。",
  },
  {
    question: "结果为什么会有本卦和变卦？",
    answer:
      "本卦代表此刻局势，变卦代表变化后的趋势。动爻越多，说明局面越处在调整之中。",
  },
  {
    question: "快速模式会不会不准？",
    answer:
      "快速模式是把完整规则压缩成更顺滑的交互，核心计算仍然保持一致，差别主要在呈现过程。",
  },
];

export const GUIDE_ARTICLES = [
  {
    slug: "dayan-intro",
    title: "什么是大衍起卦",
    summary: "用更接近现代人的语言理解传统起卦流程、仪式感与判断边界。",
    audience: "第一次接触周易的人",
    tags: ["起卦说明", "入门"],
    body: [
      "大衍起卦强调的是“通过有秩序的操作，让问题慢下来”，它不是单纯的随机抽签，而是一种让人进入专注状态的方法。",
      "对初学者来说，最重要的不是记住所有术语，而是知道自己正在问什么、为什么问，以及得到结果后如何落回现实行动。",
      "在网站里，完整模拟模式会保留这种节奏感；快速模式则把同样的计算压缩成更轻的体验。",
    ],
  },
  {
    slug: "how-to-ask",
    title: "怎样提问，结果更有参考价值",
    summary: "把模糊焦虑变成清晰问题，是解读能否落地的第一步。",
    audience: "准备起卦的访客",
    tags: ["提问方法", "结果理解"],
    body: [
      "尽量围绕一个核心议题提问，例如“这次合作是否适合继续推进”，比“我接下来的人生怎么办”更容易得到可执行的启发。",
      "提问最好包含对象、时间范围和想确认的方向，但不要把答案预设得太死。",
      "当你得到结果后，先看趋势和提醒，再看自己下一步最小可做的行动。",
    ],
  },
  {
    slug: "reading-boundary",
    title: "如何理解卦象的边界",
    summary: "卦象提供的是观察角度，不替代专业判断与现实责任。",
    audience: "希望更稳妥使用结果的人",
    tags: ["免责声明", "理解方式"],
    body: [
      "卦象更像一面镜子，帮助你重新理解关系、节奏与风险，而不是替你承担决定。",
      "医疗、法律、投资等事项仍应以专业意见为准，周易解读适合作为辅助反思工具。",
      "真正有价值的解读，最后一定会回到现实选择、沟通方式和行动次序。",
    ],
  },
];
