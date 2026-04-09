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

export type GuideArticle = {
  slug: string;
  title: string;
  summary: string;
  audience: string;
  tags: string[];
  body: string[];
};

export const TRIGRAMS: Record<TrigramCode, Trigram> = {
  "111": {
    code: "111",
    name: "乾",
    symbol: "☰",
    image: "天",
    keywords: ["开创", "决断", "担当"],
    tone: "主动、刚健、适合先定方向再发力。",
    advice: "先把目标和原则立稳，再谈速度与扩张。",
  },
  "110": {
    code: "110",
    name: "兑",
    symbol: "☱",
    image: "泽",
    keywords: ["沟通", "悦纳", "协商"],
    tone: "偏向表达、交换与外部互动。",
    advice: "比起强推，坦诚沟通与反馈循环更有效。",
  },
  "101": {
    code: "101",
    name: "离",
    symbol: "☲",
    image: "火",
    keywords: ["洞察", "显现", "辨别"],
    tone: "重在看清重点、识别真假、照亮核心问题。",
    advice: "先分清轻重缓急，再做决定，能少走弯路。",
  },
  "100": {
    code: "100",
    name: "震",
    symbol: "☳",
    image: "雷",
    keywords: ["启动", "突破", "行动"],
    tone: "有推动力，也容易带来扰动与变化。",
    advice: "行动要有次序，不宜凭一时冲劲把节奏打乱。",
  },
  "011": {
    code: "011",
    name: "巽",
    symbol: "☴",
    image: "风",
    keywords: ["渗透", "布局", "顺势"],
    tone: "适合慢慢铺开，通过影响和结构调整推进。",
    advice: "先铺垫、先布势，再发力，往往比硬冲更稳。",
  },
  "010": {
    code: "010",
    name: "坎",
    symbol: "☵",
    image: "水",
    keywords: ["风险", "试探", "深度"],
    tone: "局面往往有不确定性，重在识别风险与底线。",
    advice: "先看风险和边界，再谈推进与收益。",
  },
  "001": {
    code: "001",
    name: "艮",
    symbol: "☶",
    image: "山",
    keywords: ["止住", "边界", "沉稳"],
    tone: "提醒收束、停顿、审视，不宜一味加码。",
    advice: "能停下来整理边界，往往比急着动作更重要。",
  },
  "000": {
    code: "000",
    name: "坤",
    symbol: "☷",
    image: "地",
    keywords: ["承载", "配合", "积累"],
    tone: "重在打基础、承接变化与稳定资源。",
    advice: "先把资源、人心和节奏稳住，再谈结果。",
  },
};

const HEXAGRAM_NAME_MATRIX: Record<string, string> = {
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
  "001111": "遯",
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
  HEXAGRAM_NAME_MATRIX,
).reduce(
  (accumulator, [code, name]) => {
    const upper = TRIGRAMS[code.slice(0, 3) as TrigramCode];
    const lower = TRIGRAMS[code.slice(3) as TrigramCode];

    accumulator[code] = {
      code,
      name,
      theme: `${upper.image}上${lower.image}下，事情同时带着“${upper.keywords[0]}”与“${lower.keywords[1]}”的特征。关键不是只看单点强弱，而是把${upper.keywords[1]}与${lower.keywords[2]}协调起来。`,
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
  "初爻看起心动念与准备是否到位，事情还在起步。",
  "二爻看配合与执行，重点在协作质量和细节落地。",
  "三爻多见拉扯与过度用力，越急越容易失衡。",
  "四爻常是转折口，进退取舍会直接影响后势。",
  "五爻对应核心资源、关键关系与主导位置。",
  "上爻临近结果，越到后段越需要克制与清醒。",
];

export const QUICK_FAQ = [
  {
    question: "大衍起卦更适合问什么？",
    answer:
      "更适合问方向、合作、关系、工作选择、时机与节奏判断。它帮助你理解趋势，不适合作为替你承担责任的绝对答案机器。",
  },
  {
    question: "为什么结果里会同时出现本卦和变卦？",
    answer:
      "本卦看当下结构，变卦看变化后的趋向。动爻越多，说明事情越处在调整和过渡之中。",
  },
  {
    question: "快速模式会不会不准？",
    answer:
      "快速模式只是把完整规则压缩成更轻的交互，核心计算仍保持一致，差别主要在展示过程与仪式感。",
  },
];

export const GUIDE_ARTICLES: GuideArticle[] = [
  {
    slug: "dayan-intro",
    title: "什么是大衍起卦",
    summary:
      "用更接近现代人的语言理解传统起卦流程、仪式感，以及它真正能帮你解决什么问题。",
    audience: "第一次接触周易的访客",
    tags: ["起卦说明", "入门"],
    body: [
      "大衍起卦的价值不在神秘，而在通过有节奏的操作，把原本混乱的提问慢慢收拢成可观察、可判断的问题。",
      "对初学者来说，最重要的不是背熟全部术语，而是知道自己到底在问什么、为什么问，以及拿到结果后要如何回到现实行动。",
      "完整模拟模式会保留这种节奏感，快速模式则把相同的计算压缩成更顺滑的体验。",
    ],
  },
  {
    slug: "how-to-ask",
    title: "怎么提问，结果会更有参考价值",
    summary: "把模糊焦虑变成清晰问题，是解读真正落地的第一步。",
    audience: "准备起卦的访客",
    tags: ["提问方式", "结果理解"],
    body: [
      "尽量围绕一个核心议题来问，例如“这次合作适不适合继续推进”，比“我接下来的人生怎么办”更容易得到可执行的提示。",
      "问题里最好包含对象、时间范围和你真正想确认的焦点，但不要把答案预设得太死。",
      "看结果时先看趋势和提醒，再看自己下一步最小能做的行动，而不是只盯着吉凶两个字。",
    ],
  },
  {
    slug: "reading-boundary",
    title: "如何理解卦象的边界",
    summary: "卦象提供的是观察角度，不替代专业判断与现实责任。",
    audience: "希望更稳妥使用结果的人",
    tags: ["免责声明", "使用边界"],
    body: [
      "卦象更像一面镜子，帮助你重新理解关系、节奏、边界与风险，而不是替你承担决定。",
      "医疗、法律、投资等事项仍然应以专业意见为准，周易解读更适合作为辅助反思工具。",
      "真正有价值的解读，最后一定会回到现实选择、沟通方式和行动次序。",
    ],
  },
];
