import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, XCircle } from 'lucide-react';
import type { LariKilatData } from '../../types/game';
import { soundEngine } from '../../utils/sound';

interface LariKilatGameProps {
  data: LariKilatData;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

export function LariKilatGame({ data, onComplete }: LariKilatGameProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [lane, setLane] = useState<0 | 1 | 2>(1);
  const [progress, setProgress] = useState(0); // 0 to 100 toward gate
  const [result, setResult] = useState<'correct' | 'wrong' | null>(null);
  const [score, setScore] = useState(0);

  const round = data.rounds[roundIdx];

  // Keyboard lane switch (A/D or Left/Right)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (result !== null) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        setLane((l) => (l > 0 ? ((l - 1) as 0 | 1 | 2) : 0));
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        setLane((l) => (l < 2 ? ((l + 1) as 0 | 1 | 2) : 2));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [result]);

  // Runner timer progress toward gate
  useEffect(() => {
    if (!round || result !== null) return;
    const timer = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          return 100;
        }
        return p + 2.2;
      });
    }, 100);
    return () => clearInterval(timer);
  }, [round, result]);

  // Trigger gate evaluation when reaching 100%
  useEffect(() => {
    if (!round || result !== null || progress < 100) return;
    const isCorrect = lane === round.correctLane;
    setResult(isCorrect ? 'correct' : 'wrong');
    if (isCorrect) {
      soundEngine.playCorrect();
      setScore((s) => s + 1);
    } else {
      soundEngine.playWrong();
    }
  }, [progress, lane, round, result]);

  const handleLockInNow = () => {
    if (result !== null) return;
    setProgress(100);
  };

  const handleNext = () => {
    const next = roundIdx + 1;
    if (next >= data.rounds.length) {
      const passed = score >= Math.ceil(data.rounds.length * 0.5);
      const xp = Math.max(40, Math.round((score / data.rounds.length) * data.xpReward));
      onComplete(passed, xp);
      return;
    }
    setRoundIdx(next);
    setProgress(0);
    setResult(null);
  };

  if (!round) return null;

  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <h3 className="text-lg font-bold text-slate-900">{data.title}</h3>
        <p className="text-sm text-slate-700 mt-1">{data.instruction}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>
            Ronde {roundIdx + 1}/{data.rounds.length}
          </span>
          <span className="tabular-nums">Skor Benar: {score}</span>
        </div>

        <p className="text-base font-bold text-slate-900">{round.prompt}</p>

        {/* 3-Lane Track */}
        <div className="bg-slate-900 rounded-xl p-3 space-y-3">
          {/* Answer Gates at the top */}
          <div className="grid grid-cols-3 gap-2">
            {round.lanes.map((label, idx) => {
              const isSelected = lane === idx;
              const isCorrectGate = idx === round.correctLane;
              let gateClass = isSelected
                ? 'bg-sky-600 border-sky-300 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:border-slate-500';
              if (result !== null) {
                if (isCorrectGate) {
                  gateClass = 'bg-emerald-600 border-emerald-300 text-white';
                } else if (isSelected) {
                  gateClass = 'bg-rose-600 border-rose-300 text-white';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (result === null) {
                      soundEngine.playClick();
                      setLane(idx as 0 | 1 | 2);
                    }
                  }}
                  className={`min-h-[68px] p-2 rounded-lg border-2 text-xs sm:text-sm font-semibold flex items-center justify-center text-center transition-colors cursor-pointer ${gateClass}`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Runner Track Field */}
          <div className="relative h-28 bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
            <div className="grid grid-cols-3 h-full">
              <div className="border-r border-dashed border-slate-600" />
              <div className="border-r border-dashed border-slate-600" />
              <div />
            </div>
            {/* Runner avatar moving upward toward the gates */}
            <div
              style={{
                left: `${lane * 33.33 + 16.66}%`,
                bottom: `${Math.min(72, progress * 0.72)}%`,
                transform: 'translateX(-50%)',
              }}
              className="absolute w-10 h-10 rounded-lg bg-amber-400 border-2 border-white text-slate-950 font-extrabold text-xs flex items-center justify-center shadow transition-all duration-100"
            >
              Lari
            </div>
          </div>

          {/* Mobile / Quick Lane Switch Controls */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setLane((l) => (l > 0 ? ((l - 1) as 0 | 1 | 2) : 0))}
              disabled={result !== null || lane === 0}
              className="min-h-[42px] px-4 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-sm font-semibold flex items-center gap-1 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Kiri</span>
            </button>
            <button
              type="button"
              onClick={handleLockInNow}
              disabled={result !== null}
              className="min-h-[42px] px-4 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-sm font-bold cursor-pointer"
            >
              Terobos Sekarang!
            </button>
            <button
              type="button"
              onClick={() => setLane((l) => (l < 2 ? ((l + 1) as 0 | 1 | 2) : 2))}
              disabled={result !== null || lane === 2}
              className="min-h-[42px] px-4 rounded-lg bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white text-sm font-semibold flex items-center gap-1 cursor-pointer"
            >
              <span>Kanan</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {result !== null && (
          <div className="space-y-3 pt-1">
            <div
              className={`p-3 rounded-xl border text-sm flex items-start gap-2 ${
                result === 'correct'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {result === 'correct' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">
                  {result === 'correct'
                    ? 'Tepat Sasaran!'
                    : 'Ups, Jalur Salah!'}
                </div>
                <p>{round.explanation}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
              >
                {roundIdx + 1 >= data.rounds.length
                  ? 'Selesai Mini-Game'
                  : 'Ronde Berikutnya'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
