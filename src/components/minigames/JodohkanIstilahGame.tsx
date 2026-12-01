import { useMemo, useState } from 'react';
import { CheckCircle2, Link2 } from 'lucide-react';
import type { JodohkanIstilahData } from '../../types/game';
import { soundEngine } from '../../utils/sound';

interface JodohkanIstilahGameProps {
  data: JodohkanIstilahData;
  onComplete: (passed: boolean, xpEarned: number) => void;
}

export function JodohkanIstilahGame({
  data,
  onComplete,
}: JodohkanIstilahGameProps) {
  const shuffledDefs = useMemo(() => {
    const arr = data.pairs.map((p) => ({ id: p.id, definition: p.definition }));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }, [data.pairs]);

  const [selectedTermId, setSelectedTermId] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);

  const handleSelectDefinition = (defId: string) => {
    if (!selectedTermId || matchedIds.includes(defId)) return;

    if (selectedTermId === defId) {
      soundEngine.playCorrect();
      const updated = [...matchedIds, defId];
      setMatchedIds(updated);
      setSelectedTermId(null);

      if (updated.length === data.pairs.length) {
        const bonusPenalty = Math.min(40, mistakes * 10);
        setTimeout(() => {
          onComplete(true, Math.max(60, data.xpReward - bonusPenalty));
        }, 800);
      }
    } else {
      soundEngine.playWrong();
      setMistakes((m) => m + 1);
      setWrongFlash(defId);
      setTimeout(() => setWrongFlash(null), 500);
    }
  };

  const allDone = matchedIds.length === data.pairs.length;

  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
        <h3 className="text-lg font-bold text-slate-900">{data.title}</h3>
        <p className="text-sm text-slate-700 mt-1">{data.instruction}</p>
      </div>

      <div className="flex items-center justify-between text-xs font-semibold text-slate-600 px-1">
        <span className="tabular-nums">
          Terjodohkan: {matchedIds.length}/{data.pairs.length}
        </span>
        <span className="tabular-nums">Salah pilih: {mistakes}</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Left: Terms */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-500 px-1">
            1. Pilih Istilah / Rumus
          </div>
          {data.pairs.map((p) => {
            const isMatched = matchedIds.includes(p.id);
            const isSelected = selectedTermId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                disabled={isMatched}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedTermId(p.id);
                }}
                className={`w-full min-h-[52px] p-3 rounded-xl border-2 text-left font-mono text-sm font-bold flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  isMatched
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : isSelected
                    ? 'bg-sky-600 border-sky-700 text-white'
                    : 'bg-white border-slate-200 hover:border-sky-300 text-slate-900'
                }`}
              >
                <span>{p.term}</span>
                {isMatched ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Link2
                    className={`w-4 h-4 shrink-0 ${
                      isSelected ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Definitions */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-500 px-1">
            2. Pilih Definisi yang Tepat
          </div>
          {shuffledDefs.map((d) => {
            const isMatched = matchedIds.includes(d.id);
            const isWrong = wrongFlash === d.id;
            return (
              <button
                key={d.id}
                type="button"
                disabled={isMatched || !selectedTermId}
                onClick={() => handleSelectDefinition(d.id)}
                className={`w-full min-h-[52px] p-3 rounded-xl border-2 text-left text-sm font-medium transition-colors cursor-pointer ${
                  isMatched
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : isWrong
                    ? 'bg-rose-50 border-rose-500 text-rose-900'
                    : selectedTermId
                    ? 'bg-white border-sky-200 hover:border-sky-500 text-slate-800'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {d.definition}
              </button>
            );
          })}
        </div>
      </div>

      {allDone && (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm font-semibold">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Hebat! Semua istilah berhasil dijodohkan dengan benar!</span>
        </div>
      )}
    </div>
  );
}
