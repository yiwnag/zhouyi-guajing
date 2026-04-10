import { HEXAGRAMS } from "@/lib/zhouyi";
import {
  buildFallbackFollowupReply,
  buildIntentInterpretation,
  buildLineNotes,
  deriveHexagram,
  inferQuestionIntent,
} from "@/lib/interpretation";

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
  aiStatus?: "pending" | "ready" | "failed";
  baseInterpretation: {
    overview: string;
    plainLanguage: string;
    advice: string[];
    lineNotes: string[];
  };
  aiInterpretation?: {
    overallJudgment: string;
    hexagramAnalysis: string;
    lineAnalysis: string[];
    trendJudgment: string;
    suggestions: string[];
    classicQuote?: string;
  };
  ritualSteps: RitualStep[];
};

const LINE_CHANGE_NOTES = [
  "先分而为二，以一象三才，进入这一爻的起算。",
  "第二变用来看局势的中段张力，决定这一爻的倾向。",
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

function chooseRandomSplit(stalksBefore: number) {
  const totalWithoutHung = stalksBefore - 1;
  const minHand = Math.max(6, Math.floor(stalksBefore * 0.24));
  const maxHand = Math.min(
    totalWithoutHung - minHand,
    Math.ceil(stalksBefore * 0.76),
  );
  const left = randomInt(minHand, maxHand);

  return {
    left,
    right: Math.max(1, totalWithoutHung - left),
  };
}

function getLineBinary(value: number) {
  return value === 7 || value === 9 ? "1" : "0";
}

function getChangedLineBinary(value: number) {
  if (value === 6) return "1";
  if (value === 9) return "0";
  return getLineBinary(value);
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
  const intentCopy = buildIntentInterpretation(
    intent,
    question,
    primary,
    changed,
    movingLines,
  );

  return {
    summary: intentCopy.summary,
    baseInterpretation: {
      overview: intentCopy.overview,
      plainLanguage: intentCopy.plainLanguage,
      advice: intentCopy.advice,
      lineNotes: buildLineNotes(lineValues, movingLines),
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

function buildRandomLine(lineIndex: number) {
  let stalksAfter = 49;
  const steps: RitualStep[] = [];

  for (let changeIndex = 0; changeIndex < 3; changeIndex += 1) {
    const stalksBefore = stalksAfter;
    const split = chooseRandomSplit(stalksBefore);
    const leftRemainder = normalizeRemainder(split.left);
    const rightRemainder = normalizeRemainder(split.right);
    const remainder = leftRemainder + rightRemainder;
    const totalRemoved = remainder + 1;

    stalksAfter -= totalRemoved;

    steps.push({
      lineIndex,
      changeIndex: changeIndex + 1,
      handLeft: split.left,
      handRight: split.right,
      remainder,
      stalksAfter,
      note: LINE_CHANGE_NOTES[changeIndex],
    });
  }

  if (![24, 28, 32, 36].includes(stalksAfter)) {
    throw new Error(`第 ${lineIndex} 爻三变后未能成爻，请重新起卦。`);
  }

  return {
    finalValue: stalksAfter / 4,
    steps,
  };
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
      throw new Error(`第 ${lineIndex} 爻第 ${index + 1} 变的左手策数不合法。`);
    }

    const handLeft = rawLeft;
    const handRight = stalksAfter - handLeft - 1;
    const leftRemainder = normalizeRemainder(handLeft);
    const rightRemainder = normalizeRemainder(handRight);
    const remainder = leftRemainder + rightRemainder;
    stalksAfter -= remainder + 1;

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
    throw new Error(`第 ${lineIndex} 爻三变后未能成爻，请检查分策。`);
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
  if (mode === "ritual") {
    const lineValues: number[] = [];
    const ritualSteps: RitualStep[] = [];

    for (let index = 0; index < 6; index += 1) {
      const { finalValue, steps } = buildRandomLine(index + 1);
      lineValues.push(finalValue);
      ritualSteps.push(...steps);
    }

    return finalizeReading(question, mode, lineValues, ritualSteps);
  }

  const lineValues = Array.from({ length: 6 }, chooseLineValue);

  return finalizeReading(question, mode, lineValues, []);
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

  return buildFallbackFollowupReply(
    reading.primaryName,
    reading.changedName,
    reading.movingLines,
    reading.baseInterpretation.advice[0],
    userQuestion,
    intent,
  );
}
