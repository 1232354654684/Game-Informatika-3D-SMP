import { useState } from 'react';
import { CheckCircle2, Flag, XCircle } from 'lucide-react';
import type { JatuhBangunData } from '../../types/game';
import { soundEngine } from '../../utils/sound';

interface JatuhBangunGameProps {
  data: JatuhBangunData;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

export function JatuhBangunGame({ data, onComplete }: JatuhBangunGameProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [stepHeight, setStepHeight] = useState(1); // 0..5
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  const currentRound = data.rounds[roundIdx];
  const maxSteps = data.rounds.length;
  const isFinished = roundIdx >= data.rounds.length;

  const handleSelect = (idx: number) => {
    if (selected !== null || !currentRound) return;
    setSelected(idx);
    const isCorrect = idx === currentRound.correctIndex;
    if (isCorrect) {
      soundEngine.playCorrect();
      setStepHeight((h) => Math.min(maxSteps, h + 1));
      setCorrectCount((c) => c + 1);
    } else {
      soundEngine.playWrong();
      setStepHeight((h) => Math.max(0, h - 1));
    }
  };

  const handleNext = () => {
    const next = roundIdx + 1;
    if (next >= data.rounds.length) {
      const finalCorrect = correctCount;
      const passed = finalCorrect >= Math.ceil(data.rounds.length * 0.6);
      const earned = Math.round((finalCorrect / data.rounds.length) * data.xpReward);
      onComplete(passed, Math.max(40, earned));
      return;
    }
    setRoundIdx(next);
    setSelected(null);
  };

  if (isFinished || !currentRound) return null;

  return (
    <div className="space-y-4">
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
        <h3 className="text-lg font-bold text-slate-900">{data.title}</h3>
        <p className="text-sm text-slate-700 mt-1">{data.instruction}</p>
      </div>

      {/* Visual Staircase */}
      <div className="bg-slate-900 rounded-xl p-4 text-white">
        <div className="flex items-center justify-between text-xs text-slate-300 mb-3">
          <span>
            Soal {roundIdx + 1} dari {data.rounds.length}
          </span>
          <span className="font-mono tabular-nums">
            Posisi Tangga: {stepHeight}/{maxSteps}
          </span>
        </div>
        <div className="grid grid-cols-6 gap-1.5 items-end h-28 pt-4">
          {[0, 1, 2, 3, 4, 5].map((lvl) => {
            const hasCharacter = Math.min(5, stepHeight) === lvl;
            const heightPct = 20 + lvl * 16;
            return (
              <div key={lvl} className="flex flex-col items-center justify-end h-full">
                {hasCharacter && (
                  <div className="mb-1 px-2 py-0.5 rounded bg-sky-500 text-white text-[11px] font-bold shadow">
                    Kamu
                  </div>
                )}
                {lvl === 5 && !hasCharacter && (
                  <Flag className="w-4 h-4 text-amber-400 mb-1" />
                )}
                <div
                  style={{ height: `${heightPct}%` }}
                  className={`w-full rounded-t-md transition-all duration-300 ${
                    lvl <= stepHeight ? 'bg-emerald-500' : 'bg-slate-700'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Question Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <p className="text-base font-semibold text-slate-900">
          {currentRound.prompt}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {currentRound.options.map((opt, idx) => {
            const isChosen = selected === idx;
            const isAnswer = idx === currentRound.correctIndex;
            let btnStyle =
              'bg-white border-slate-200 hover:border-sky-400 text-slate-800';
            if (selected !== null) {
              if (isAnswer) {
                btnStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950';
              } else if (isChosen) {
                btnStyle = 'bg-rose-50 border-rose-400 text-rose-950';
              } else {
                btnStyle = 'bg-slate-50 border-slate-200 text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                onClick={() => handleSelect(idx)}
                disabled={selected !== null}
                className={`min-h-[48px] p-3 rounded-xl border-2 text-left text-sm font-semibold transition-colors cursor-pointer ${btnStyle}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {selected !== null && (
          <div className="pt-2 space-y-3">
            <div
              className={`p-3 rounded-xl border text-sm flex items-start gap-2 ${
                selected === currentRound.correctIndex
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {selected === currentRound.correctIndex ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">
                  {selected === currentRound.correctIndex
                    ? 'Naik Tangga! Jawaban Benar'
                    : 'Terpeleset Turun! Jawaban Salah'}
                </div>
                <p className="mt-0.5">{currentRound.explanation}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
              >
                {roundIdx + 1 >= data.rounds.length
                  ? 'Lihat Hasil'
                  : 'Soal Berikutnya'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
