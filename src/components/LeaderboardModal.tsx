import { useEffect, useState } from 'react';
import { Loader2, Medal, Trophy, Users, X } from 'lucide-react';
import {
  isValidClassCode,
  sanitizeClassCode,
  subscribeClassLeaderboard,
} from '../services/firebaseClass';
import { progressRepo } from '../services/storage';
import type { LeaderboardEntry, PlayerProfile } from '../types/game';

interface LeaderboardModalProps {
  profile: PlayerProfile;
  onClose: () => void;
}

export function LeaderboardModal({ profile, onClose }: LeaderboardModalProps) {
  const isClassMode =
    profile.mode === 'class' &&
    isValidClassCode(sanitizeClassCode(profile.classCode));

  const [classEntries, setClassEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(isClassMode);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isClassMode) return;
    setLoading(true);
    setErrorMsg(null);
    const unsubscribe = subscribeClassLeaderboard(
      profile.classCode,
      profile.id,
      (entries) => {
        setClassEntries(entries);
        setLoading(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, [isClassMode, profile.classCode, profile.id]);

  const entries = isClassMode
    ? classEntries
    : progressRepo.getLeaderboard(profile);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-amber-500 text-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6" />
            <div>
              <h2 className="text-xl font-extrabold">
                {isClassMode
                  ? `Peringkat Kelas ${sanitizeClassCode(profile.classCode)}`
                  : 'Papan Peringkat Lokal'}
              </h2>
              <p className="text-xs text-amber-950/80">
                {isClassMode
                  ? 'Peringkat langsung teman sekelas berdasarkan XP dan lencana.'
                  : 'Peringkat siswa berdasarkan perolehan XP dan lencana.'}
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
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
              <span className="text-sm font-medium">
                Memuat peringkat kelas secara real-time...
              </span>
            </div>
          ) : errorMsg ? (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              Gagal memuat peringkat kelas. Pastikan koneksi internetmu aktif.
            </div>
          ) : entries.length === 0 ? (
            <div className="py-10 text-center text-slate-500 space-y-2">
              <Users className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-sm font-medium">
                Belum ada siswa lain yang bergabung di kelas ini.
              </p>
            </div>
          ) : (
            entries.map((entry, idx) => (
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
                    <div className="text-sm sm:text-base font-bold text-slate-900 truncate flex items-center gap-1.5">
                      {entry.avatarColor && (
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: entry.avatarColor }}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{entry.name}</span>
                      {entry.isCurrentUser && (
                        <span className="text-sky-700 text-xs font-semibold shrink-0">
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
            ))
          )}
        </div>
      </div>
    </div>
  );
}
