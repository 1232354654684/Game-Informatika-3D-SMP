import { useState } from 'react';
import { Bug, CheckCircle2, Wrench, XCircle } from 'lucide-react';
import type { DebugBugData } from '../../types/game';
import { soundEngine } from '../../utils/sound';

interface DebugSiBugGameProps {
  data: DebugBugData;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

export function DebugSiBugGame({ data, onComplete }: DebugSiBugGameProps) {
  const [roundIdx, setRoundIdx] = useState(0);
  const [pickedLine, setPickedLine] = useState<number | null>(null);
  const [pickedFix, setPickedFix] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const round = data.rounds[roundIdx];
  if (!round) return null;

  const foundBugLine = pickedLine === round.bugLineIndex;

  const handlePickLine = (idx: number) => {
    if (foundBugLine) return;
    setPickedLine(idx);
    if (idx === round.bugLineIndex) {
      soundEngine.playCorrect();
    } else {
      soundEngine.playWrong();
    }
  };

  const handlePickFix = (fixIdx: number) => {
    if (pickedFix !== null) return;
    setPickedFix(fixIdx);
    if (fixIdx === round.correctFixIndex) {
      soundEngine.playCorrect();
      setScore((s) => s + 1);
    } else {
      soundEngine.playWrong();
    }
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
    setPickedLine(null);
    setPickedFix(null);
  };

  return (
    <div className="space-y-4">
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-4">
        <div className="flex items-center gap-2 text-rose-800 font-bold text-sm">
          <Bug className="w-4 h-4" />
          <span>{data.title}</span>
        </div>
        <p className="text-sm text-slate-700 mt-1">{data.instruction}</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
          <span>{round.title}</span>
          <span>
            Tahap {roundIdx + 1}/{data.rounds.length}
          </span>
        </div>

        {/* Code Block Lines */}
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-slate-600">
            Langkah 1: Klik baris pseudocode yang mengandung bug/celah:
          </div>
          <div className="bg-slate-900 rounded-xl p-3 space-y-1.5 font-mono text-xs sm:text-sm">
            {round.codeLines.map((line, idx) => {
              const isSelected = pickedLine === idx;
              const isBug = idx === round.bugLineIndex;
              let rowStyle =
                'bg-slate-800/70 hover:bg-slate-800 text-slate-100 border-transparent';
              if (isSelected && isBug) {
                rowStyle =
                  'bg-amber-500/20 text-amber-200 border-amber-400';
              } else if (isSelected && !isBug) {
                rowStyle =
                  'bg-rose-500/20 text-rose-200 border-rose-400';
              }

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handlePickLine(idx)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${rowStyle}`}
                >
                  {line}
                </button>
              );
            })}
          </div>
          {pickedLine !== null && !foundBugLine && (
            <p className="text-xs font-semibold text-rose-600">
              Baris itu sudah aman. Coba periksa baris lain yang berpotensi
              berbahaya!
            </p>
          )}
        </div>

        {/* Fix Options shown once bug line found */}
        {foundBugLine && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <Wrench className="w-4 h-4" />
              <span>
                Bug ditemukan! Langkah 2: Pilih perbaikan kode yang paling tepat:
              </span>
            </div>
            <div className="space-y-2">
              {round.fixOptions.map((opt, idx) => {
                const isChosen = pickedFix === idx;
                const isRight = idx === round.correctFixIndex;
                let cls =
                  'bg-white border-slate-200 hover:border-sky-400 text-slate-800';
                if (pickedFix !== null) {
                  if (isRight) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  else if (isChosen) cls = 'bg-rose-50 border-rose-400 text-rose-950';
                  else cls = 'bg-slate-50 border-slate-200 text-slate-400';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handlePickFix(idx)}
                    disabled={pickedFix !== null}
                    className={`w-full text-left p-3 rounded-xl border-2 font-mono text-xs sm:text-sm cursor-pointer transition-colors ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {pickedFix !== null && (
          <div className="space-y-3 pt-1">
            <div
              className={`p-3 rounded-xl border text-sm flex items-start gap-2 ${
                pickedFix === round.correctFixIndex
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              {pickedFix === round.correctFixIndex ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="font-bold">
                  {pickedFix === round.correctFixIndex
                    ? 'Bug Berhasil Diperbaiki!'
                    : 'Perbaikan Kurang Tepat'}
                </div>
                <p className="mt-0.5">{round.explanation}</p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm cursor-pointer"
              >
                {roundIdx + 1 >= data.rounds.length
                  ? 'Selesai Debugging'
                  : 'Lanjut Celah Berikutnya'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
