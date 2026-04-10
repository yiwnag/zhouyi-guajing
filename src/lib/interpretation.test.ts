import { describe, expect, it } from "vitest";

import { createDivination } from "@/lib/divination";
import {
  buildIntentInterpretation,
  buildLineNotes,
  deriveHexagram,
  inferQuestionIntent,
} from "@/lib/interpretation";

describe("interpretation", () => {
  it("identifies sports questions", () => {
    expect(inferQuestionIntent("今天这场英雄联盟比赛谁赢面更大")).toBe(
      "sports_prediction",
    );
  });

  it("identifies relationship questions", () => {
    expect(inferQuestionIntent("我和前任还有复合机会吗")).toBe("relationship");
  });

  it("builds sports-oriented copy that answers the question directly", () => {
    const primary = deriveHexagram("110001");
    const changed = deriveHexagram("001110");
    const result = buildIntentInterpretation(
      "sports_prediction",
      "今天这场比赛谁赢面更大",
      primary,
      changed,
      [2, 5],
    );

    expect(result.summary).toContain("为本");
    expect(result.overview).toContain("今天这场比赛谁赢面更大");
    expect(result.advice.length).toBeGreaterThanOrEqual(3);
  });

  it("builds no-moving-line note correctly", () => {
    expect(buildLineNotes([7, 8, 7, 8, 7, 8], [])).toEqual([
      "本次无动爻，适合先稳定节奏、观察回响，再决定是否进一步动作。",
    ]);
  });

  it("builds moving-line notes with line position context", () => {
    const notes = buildLineNotes([7, 9, 8, 8, 7, 8], [2]);
    expect(notes[0]).toContain("第2爻动");
    expect(notes[0]).toContain("阳爻发动");
  });

  it("creates ritual playback steps with complete numeric fields", () => {
    const reading = createDivination("这周适合推进合作吗", "ritual");

    expect(reading.ritualSteps).toHaveLength(18);

    for (const step of reading.ritualSteps) {
      expect(Number.isFinite(step.handLeft)).toBe(true);
      expect(Number.isFinite(step.handRight)).toBe(true);
      expect(Number.isFinite(step.remainder)).toBe(true);
      expect(Number.isFinite(step.stalksAfter)).toBe(true);
      expect(step.handRight).toBeGreaterThan(0);
      expect(step.stalksAfter).toBeGreaterThan(0);
    }
  });

  it("derives ritual line values from the actual eighteen ritual steps", () => {
    const reading = createDivination("这次完整模拟是否真按十八次分策成卦", "ritual");

    for (let lineIndex = 1; lineIndex <= 6; lineIndex += 1) {
      const lineSteps = reading.ritualSteps.filter((step) => step.lineIndex === lineIndex);

      expect(lineSteps).toHaveLength(3);
      expect(lineSteps[2]?.stalksAfter).toBe(reading.lineValues[lineIndex - 1] * 4);
    }
  });
});
