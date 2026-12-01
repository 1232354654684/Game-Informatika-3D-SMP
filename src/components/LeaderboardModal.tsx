import { Medal, Trophy, X } from 'lucide-react';
import { progressRepo } from '../services/storage';
import type { PlayerProfile } from '../types/game';

interface LeaderboardModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

export function LeaderboardModal({ profile, onClose }: LeaderboardModalProps) {
  const entries = progressRepo.getLeaderboard(profile);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-amber-500 text-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-extrabold">Papan Peringkat Lokal</h2>
              <p className="text-xs text-amber-950/80">
                Peringkat siswa berdasarkan perolehan XP dan lencana.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peringkat"
            className="w-10 h-10 rounded-xl bg-black/10 hover:bg-black/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto custom-scroll space-y-2.5">
          {entries.map((entry, idx) => (
            <div
              key={entry.id}
              className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                entry.isCurrentUser
                  ? 'bg-sky-50 border-sky-400'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg font-mono font-bold text-sm flex items-center justify-center shrink-0 tabular-nums ${
                    idx === 0
                      ? 'bg-amber-400 text-slate-950'
                      : idx === 1
                      ? 'bg-slate-300 text-slate-900'
                      : idx === 2
                      ? 'bg-amber-700 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  #{idx + 1}
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                    {entry.name}{' '}
                    {entry.isCurrentUser && (
                      <span className="text-sky-700 text-xs font-semibold">
                        (Kamu)
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 flex items-center gap-2">
                    <span>Kelas {entry.grade}</span>
                    <span aria-hidden="true">·</span>
                    <span>Level {entry.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Medal className="w-3.5 h-3.5 text-emerald-600" />
                      {entry.badgesCount} Lencana
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-base font-extrabold text-slate-900 font-mono tabular-nums">
                  {entry.xp} XP
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
