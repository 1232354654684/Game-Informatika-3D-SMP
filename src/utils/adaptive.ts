import type { DifficultyLevel, Question } from '../types/game';

export interface AdaptiveState {
  targetDifficulty: DifficultyLevel;
  consecutiveCorrect: number;
  consecutiveWrong: number;
  shouldShowHint: boolean;
}

export function createInitialAdaptiveState(): AdaptiveState {
  return {
    targetDifficulty: 1,
    consecutiveCorrect: 0,
    consecutiveWrong: 0,
    shouldShowHint: false,
  };
}

export function updateAdaptiveState(
  prev: AdaptiveState,
  isCorrect: boolean
): AdaptiveState {
  if (isCorrect) {
    const consecutiveCorrect = prev.consecutiveCorrect + 1;
    let targetDifficulty = prev.targetDifficulty;
    if (consecutiveCorrect >= 2 && targetDifficulty < 3) {
      targetDifficulty = (targetDifficulty + 1) as DifficultyLevel;
    }
    return {
      targetDifficulty,
      consecutiveCorrect,
      consecutiveWrong: 0,
      shouldShowHint: false,
    };
  }

  const consecutiveWrong = prev.consecutiveWrong + 1;
  let targetDifficulty = prev.targetDifficulty;
  if (consecutiveWrong >= 2 && targetDifficulty > 1) {
    targetDifficulty = (targetDifficulty - 1) as DifficultyLevel;
  }

  return {
    targetDifficulty,
    consecutiveCorrect: 0,
    consecutiveWrong,
    shouldShowHint: consecutiveWrong >= 2,
  };
}

export function pickNextAdaptiveQuestion(
  questions: Question[],
  askedIds: Set<string>,
  targetDifficulty: DifficultyLevel
): Question | null {
  const remaining = questions.filter((q) => !askedIds.has(q.id));
  if (remaining.length === 0) return null;

  // Cari soal sesuai tingkat kesulitan target terlebih dahulu
  const exactMatch = remaining.find((q) => q.difficulty === targetDifficulty);
  if (exactMatch) return exactMatch;

  // Jika tidak ada, pilih yang selisih tingkat kesulitannya paling dekat
  const sorted = [...remaining].sort(
    (a, b) =>
      Math.abs(a.difficulty - targetDifficulty) -
      Math.abs(b.difficulty - targetDifficulty)
  );
  return sorted[0];
}
