import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, CheckCircle2, GripVertical, XCircle } from 'lucide-react';
import type { SusunAlgoritmaData } from '../../types/game';
import { soundEngine } from '../../utils/sound';

interface SusunAlgoritmaGameProps {
  data: SusunAlgoritmaData;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

function shuffleWithDifferentOrder(items: string[]): string[] {
  if (items.length <= 1) return [...items];
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  const same = arr.every((val, idx) => val === items[idx]);
  if (same) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export function SusunAlgoritmaGame({
  data,
  onComplete,
}: SusunAlgoritmaGameProps) {
  const initialOrder = useMemo(
    () => shuffleWithDifferentOrder(data.correctSteps),
    [data.correctSteps]
  );
  const [steps, setSteps] = useState<string[]>(initialOrder);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState<boolean | null>(null);

  const moveStep = (from: number, to: number) => {
    if (to < 0 || to >= steps.length || checked === true) return;
    soundEngine.playClick();
    const copy = [...steps];
    const [removed] = copy.splice(from, 1);
    copy.splice(to, 0, removed);
    setSteps(copy);
    setChecked(null);
  };

  const handleCheck = () => {
    const isAllCorrect = steps.every(
      (step, idx) => step === data.correctSteps[idx]
    );
    setChecked(isAllCorrect);
    if (isAllCorrect) {
      soundEngine.playCorrect();
      setTimeout(() => onComplete(true, data.xpReward), 900);
    } else {
      soundEngine.playWrong();
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-sky-50 border border-sky-200 rounded-xl p-4">
        <h3 className="text-lg font-bold text-slate-900">{data.title}</h3>
        <p className="text-sm text-slate-700 mt-1">{data.instruction}</p>
      </div>

      <div className="space-y-2">
        {steps.map((step, idx) => {
          const isSlotRight =
            checked !== null && step === data.correctSteps[idx];
          return (
            <div
              key={step}
              draggable={checked !== true}
              onDragStart={() => setDragIndex(idx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIndex !== null && dragIndex !== idx) {
                  moveStep(dragIndex, idx);
                }
                setDragIndex(null);
              }}
              className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-colors ${
                checked === null
                  ? 'bg-white border-slate-200 hover:border-sky-300'
                  : isSlotRight
                  ? 'bg-emerald-50 border-emerald-400'
                  : 'bg-rose-50 border-rose-300'
              }`}
            >
              <GripVertical className="w-5 h-5 text-slate-400 shrink-0 hidden sm:block cursor-grab" />
              <span className="w-7 h-7 rounded-lg bg-slate-900 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <p className="flex-1 text-sm sm:text-base font-medium text-slate-800">
                {step}
              </p>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveStep(idx, idx - 1)}
                  disabled={idx === 0 || checked === true}
                  aria-label="Geser ke atas"
                  className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4 text-slate-700" />
                </button>
                <button
                  type="button"
                  onClick={() => moveStep(idx, idx + 1)}
                  disabled={idx === steps.length - 1 || checked === true}
                  aria-label="Geser ke bawah"
                  className="w-9 h-9 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-35 flex items-center justify-center cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4 text-slate-700" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {checked === true && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Urutan algoritma tepat! Kamu mendapatkan +{data.xpReward} XP.</span>
        </div>
      )}

      {checked === false && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-900 text-sm font-medium">
          <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>
            Masih ada langkah yang tertukar. Periksa lagi posisi yang berwarna
            merah lalu coba periksa ulang!
          </span>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleCheck}
          disabled={checked === true}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white font-bold text-sm cursor-pointer transition-colors"
        >
          Periksa Urutan
        </button>
      </div>
    </div>
  );
}
