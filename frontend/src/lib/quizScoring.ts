// quizScoring.ts — Pure helpers for turning a random quiz attempt into a saved score.
// Random questions can come from several quizzes; the score is stored against the
// quiz that contributed the most selected questions (first quiz wins ties).
export interface QuizQuestionRef {
  quizId?: number | null
}

export function scorePercentage(correct: number, total: number): number {
  if (total <= 0) return 0
  const boundedCorrect = Math.max(0, Math.min(correct, total))
  return Math.round((boundedCorrect / total) * 100)
}

export function pickAttemptQuizId(questions: ReadonlyArray<QuizQuestionRef>): number | null {
  const counts = new Map<number, number>()
  for (const question of questions) {
    const quizId = Number(question.quizId)
    if (!Number.isInteger(quizId) || quizId <= 0) continue
    counts.set(quizId, (counts.get(quizId) ?? 0) + 1)
  }

  let selected: number | null = null
  let selectedCount = 0
  for (const [quizId, count] of counts) {
    if (count > selectedCount) {
      selected = quizId
      selectedCount = count
    }
  }
  return selected
}
