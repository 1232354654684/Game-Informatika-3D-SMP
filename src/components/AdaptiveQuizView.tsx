import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { progressRepo } from '../services/storage';
import type { Question } from '../types/game';
import {
  createInitialAdaptiveState,
  pickNextAdaptiveQuestion,
  updateAdaptiveState,
} from '../utils/adaptive';
import { soundEngine } from '../utils/sound';

interface AdaptiveQuizViewProps {
  zoneId: string;
  questions: Question[];
  mode: 'quiz' | 'boss';
  bossName?: string;
  bossTimeLimitSeconds?: number;
  onFinish: (result: {
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    xpEarned: number;
    coinsEarned: number;
  }) => void;
}

const COGNITIVE_LABEL: Record<Question['cognitive'], string> = {
  mengingat: 'Mengingat',
  memahami: 'Memahami',
  menerapkan: 'Menerapkan',
};

const DIFFICULTY_LABEL: Record<1 | 2 | 3, string> = {
  1: 'Level Dasar',
  2: 'Level Menengah',
  3: 'Level Tantangan',
};

export function AdaptiveQuizView({
  zoneId,
  questions,
  mode,
  bossName,
  bossTimeLimitSeconds = 90,
  onFinish,
}: AdaptiveQuizViewProps) {
  const askedIdsRef = useRef<Set<string>>(new Set());
  const [adaptive, setAdaptive] = useState(createInitialAdaptiveState);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(() => {
    const first =
      mode === 'boss'
        ? questions[0] || null
        : pickNextAdaptiveQuestion(questions, new Set(), 1);
    if (first) askedIdsRef.current.add(first.id);
    return first;
  });

  const [stepNum, setStepNum] = useState(1);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showHintManual, setShowHintManual] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalXp, setTotalXp] = useState(0);
  const [totalCoins, setTotalCoins] = useState(0);
  const [timeLeft, setTimeLeft] = useState(
    mode === 'boss' ? bossTimeLimitSeconds : 35
  );
  const [timedOut, setTimedOut] = useState(false);

  const totalQuestions = questions.length;

  // Timer countdown
  useEffect(() => {
    if (!currentQuestion || timedOut) return;
    if (mode === 'quiz' && selectedIdx !== null) return; // Pause per-question timer while reading explanation

    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (mode === 'boss') {
            setTimedOut(true);
          } else {
            // Auto mark timeout on current quiz question
            setSelectedIdx(-1);
            soundEngine.playWrong();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentQuestion, mode, selectedIdx, timedOut]);

  useEffect(() => {
    if (!timedOut) return;
    const pct = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
    onFinish({
      scorePercent: pct,
      correctCount,
      totalCount: totalQuestions,
      xpEarned: totalXp,
      coinsEarned: totalCoins,
    });
  }, [timedOut, correctCount, totalQuestions, totalXp, totalCoins, onFinish]);

  if (!currentQuestion) {
    return (
      <div className="p-6 text-center text-sm text-slate-600">
        Belum ada soal pada bagian ini.
      </div>
    );
  }

  const handleChooseOption = (idx: number) => {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);

    const isCorrect = idx === currentQuestion.correctIndex;
    progressRepo.recordQuestionAttempt(
      currentQuestion.id,
      zoneId,
      currentQuestion.prompt,
      isCorrect
    );

    const nextAdaptive = updateAdaptiveState(adaptive, isCorrect);
    setAdaptive(nextAdaptive);

    if (isCorrect) {
      soundEngine.playCorrect();
      const xpPerQ = mode === 'boss' ? 40 : 20 + currentQuestion.difficulty * 5;
      const coinPerQ = mode === 'boss' ? 20 : 10;
      setCorrectCount((c) => c + 1);
      setTotalXp((x) => x + xpPerQ);
      setTotalCoins((c) => c + coinPerQ);
    } else {
      soundEngine.playWrong();
    }
  };

  const handleNext = () => {
    if (stepNum >= totalQuestions) {
      const pct = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
      onFinish({
        scorePercent: pct,
        correctCount,
        totalCount: totalQuestions,
        xpEarned: totalXp,
        coinsEarned: totalCoins,
      });
      return;
    }

    let nextQ: Question | null = null;
    if (mode === 'boss') {
      nextQ = questions[stepNum] || null;
    } else {
      nextQ = pickNextAdaptiveQuestion(
        questions,
        askedIdsRef.current,
        adaptive.targetDifficulty
      );
    }

    if (!nextQ) {
      const pct = Math.round((correctCount / Math.max(1, totalQuestions)) * 100);
      onFinish({
        scorePercent: pct,
        correctCount,
        totalCount: totalQuestions,
        xpEarned: totalXp,
        coinsEarned: totalCoins,
      });
      return;
    }

    askedIdsRef.current.add(nextQ.id);
    setCurrentQuestion(nextQ);
    setStepNum((n) => n + 1);
    setSelectedIdx(null);
    setShowHintManual(false);
    if (mode === 'quiz') {
      setTimeLeft(35);
    }
  };

  const showHintBox = adaptive.shouldShowHint || showHintManual;
  const isCorrectChoice = selectedIdx === currentQuestion.correctIndex;

  return (
    <div className="space-y-4">
      {/* Header status bar — clean unboxed metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-600 font-medium">
          {mode === 'boss' && (
            <>
              <span className="font-bold text-rose-700 flex items-center gap-1">
                <ShieldAlert className="w-4 h-4" />
                {bossName || 'Boss'}
              </span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="font-bold text-slate-900 tabular-nums">
            Soal {stepNum}/{totalQuestions}
          </span>
          <span aria-hidden="true">·</span>
          <span>{COGNITIVE_LABEL[currentQuestion.cognitive]}</span>
          <span aria-hidden="true">·</span>
          <span>{DIFFICULTY_LABEL[currentQuestion.difficulty]}</span>
        </div>

        <div
          className={`flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums ${
            timeLeft <= 10 ? 'text-rose-600' : 'text-slate-800'
          }`}
        >
          <Clock className="w-4 h-4" />
          <span>{timeLeft} dtk</span>
        </div>
      </div>

      {/* Progress line */}
      <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
        <div
          className={`h-full transition-all duration-300 ${
            mode === 'boss' ? 'bg-rose-600' : 'bg-sky-600'
          }`}
          style={{ width: `${(stepNum / totalQuestions) * 100}%` }}
        />
      </div>

      {/* Question Prompt */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5">
        <p className="text-base sm:text-lg font-bold text-slate-900 leading-relaxed">
          {currentQuestion.prompt}
        </p>

        {!showHintBox && selectedIdx === null && (
          <button
            type="button"
            onClick={() => setShowHintManual(true)}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4" />
            <span>Butuh petunjuk?</span>
          </button>
        )}

        {showHintBox && (
          <div className="mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-2">
            <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Petunjuk: </span>
              <span>{currentQuestion.hint}</span>
            </div>
          </div>
        )}
      </div>

      {/* Answer Options */}
      <div className="space-y-2.5">
        {currentQuestion.options.map((opt, idx) => {
          const letter = String.fromCharCode(65 + idx);
          const isChosen = selectedIdx === idx;
          const isAnswer = idx === currentQuestion.correctIndex;

          let cardClass =
            'bg-white border-slate-200 hover:border-sky-400 text-slate-900';
          if (selectedIdx !== null) {
            if (isAnswer) {
              cardClass =
                'bg-emerald-50 border-emerald-500 text-emerald-950';
            } else if (isChosen) {
              cardClass = 'bg-rose-50 border-rose-400 text-rose-950';
            } else {
              cardClass = 'bg-slate-50 border-slate-200 text-slate-400';
            }
          }

          return (
            <button
              key={idx}
              type="button"
              disabled={selectedIdx !== null}
              onClick={() => handleChooseOption(idx)}
              className={`w-full min-h-[52px] p-3.5 rounded-xl border-2 text-left flex items-center gap-3 transition-colors cursor-pointer ${cardClass}`}
            >
              <span className="w-8 h-8 rounded-lg bg-slate-900 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                {letter}
              </span>
              <span className="text-sm sm:text-base font-medium flex-1">
                {opt}
              </span>
            </button>
          );
        })}
      </div>

      {/* Feedback & Explanation */}
      {selectedIdx !== null && (
        <div className="space-y-3 pt-1">
          <div
            className={`p-4 rounded-xl border text-sm flex items-start gap-2.5 ${
              isCorrectChoice
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-rose-50 border-rose-300 text-rose-950'
            }`}
          >
            {isCorrectChoice ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-bold">
                {selectedIdx === -1
                  ? 'Waktu Habis!'
                  : isCorrectChoice
                  ? `Benar! +${
                      mode === 'boss' ? 40 : 20 + currentQuestion.difficulty * 5
                    } XP · +${mode === 'boss' ? 20 : 10} Koin`
                  : 'Kurang Tepat'}
              </div>
              <p className="leading-relaxed">{currentQuestion.explanation}</p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer transition-colors"
            >
              {stepNum >= totalQuestions ? 'Selesai & Lihat Nilai' : 'Lanjut Soal'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
