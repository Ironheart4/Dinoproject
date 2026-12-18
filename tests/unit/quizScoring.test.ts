import { describe, expect, it } from "vitest";
import { pickAttemptQuizId, scorePercentage } from "../../frontend/src/lib/quizScoring";

describe("quizScoring", () => {
  it("converts a raw correct count into an integer percentage", () => {
    expect(scorePercentage(0, 10)).toBe(0);
    expect(scorePercentage(7, 10)).toBe(70);
    expect(scorePercentage(10, 10)).toBe(100);
    expect(scorePercentage(5, 7)).toBe(71);
  });

  it("clamps invalid counts and handles empty quizzes", () => {
    expect(scorePercentage(0, 0)).toBe(0);
    expect(scorePercentage(12, 10)).toBe(100);
    expect(scorePercentage(-1, 10)).toBe(0);
  });

  it("saves the score against the quiz that contributed the most questions", () => {
    expect(
      pickAttemptQuizId([
        { quizId: 3 },
        { quizId: 4 },
        { quizId: 3 },
        { quizId: 4 },
        { quizId: 3 },
      ]),
    ).toBe(3);
  });

  it("ignores missing or invalid quiz ids and uses the first quiz on a tie", () => {
    expect(pickAttemptQuizId([])).toBeNull();
    expect(pickAttemptQuizId([{ quizId: null }, { quizId: 0 }, { quizId: 1.5 }])).toBeNull();
    expect(pickAttemptQuizId([{ quizId: 2 }, { quizId: 1 }])).toBe(2);
    expect(pickAttemptQuizId([{ quizId: 2 }, { quizId: 1 }, { quizId: 1 }, { quizId: 2 }])).toBe(2);
  });
});
