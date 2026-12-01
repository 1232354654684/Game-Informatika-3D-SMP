import { useState } from 'react';
import { RefreshCw, Users, Volume2, VolumeX, X } from 'lucide-react';
import { getInitialUnlockedZones } from '../services/storage';
import type { GradeLevel, PlayerProfile } from '../types/game';

interface SettingsModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onUpdateProfile: (next: PlayerProfile) => void;
  onResetAll: () => void;
}

export function SettingsModal({
  profile,
  onClose,
  onUpdateProfile,
  onResetAll,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const isClassMode = profile.mode === 'class';

  function handleChangeGrade(grade: GradeLevel) {
    const mergedUnlocked = Array.from(
      new Set([...profile.unlockedZones, ...getInitialUnlockedZones(grade)])
    );
    onUpdateProfile({
      ...profile,
      grade,
      unlockedZones: mergedUnlocked,
    });
  }

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Pengaturan Permainan</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Active Mode Info */}
          <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Users className="w-5 h-5 text-sky-600 shrink-0" />
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {isClassMode
                    ? `Mode Kelas · Kode ${profile.classCode}`
                    : 'Mode Mandiri (Solo)'}
                </div>
                <div className="text-xs text-slate-600">
                  {isClassMode
                    ? 'Progres belajarmu otomatis tersinkron ke kelas guru.'
                    : 'Progres tersimpan lokal di perangkat ini.'}
                </div>
              </div>
            </div>
          </div>

          {/* Grade Switch */}
          {!isClassMode && (
            <div>
              <div className="text-sm font-bold text-slate-900 mb-2">
                Ganti Fokus Kelas
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([7, 8, 9] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => handleChangeGrade(g)}
                    className={`min-h-[42px] rounded-xl border-2 text-sm font-bold cursor-pointer ${
                      profile.grade === g
                        ? 'border-sky-600 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    Kelas {g}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Sound Toggle */}
          <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-2.5">
              {profile.soundEnabled ? (
                <Volume2 className="w-5 h-5 text-sky-600" />
              ) : (
                <VolumeX className="w-5 h-5 text-slate-400" />
              )}
              <div>
                <div className="text-sm font-bold text-slate-900">
                  Efek Suara
                </div>
                <div className="text-xs text-slate-500">
                  Suara kuis, langkah, dan naik level
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onUpdateProfile({
                  ...profile,
                  soundEnabled: !profile.soundEnabled,
                })
              }
              className={`min-h-[38px] px-4 rounded-lg text-xs font-bold cursor-pointer ${
                profile.soundEnabled
                  ? 'bg-sky-600 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              {profile.soundEnabled ? 'Aktif' : 'Mati'}
            </button>
          </div>

          {/* Touch Joystick Visibility */}
          <div>
            <div className="text-sm font-bold text-slate-900 mb-2">
              Joystick Virtual di Layar
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'auto', label: 'Otomatis' },
                  { id: 'always', label: 'Selalu Ada' },
                  { id: 'off', label: 'Sembunyi' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onUpdateProfile({ ...profile, showTouchControls: opt.id })
                  }
                  className={`min-h-[40px] rounded-xl border-2 text-xs font-bold cursor-pointer ${
                    profile.showTouchControls === opt.id
                      ? 'border-sky-600 bg-sky-50 text-sky-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Reset / Switch Account */}
          <div className="pt-2 border-t border-slate-200">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>
                  {isClassMode
                    ? 'Keluar dari Kelas / Ganti Akun'
                    : 'Ganti Akun / Reset Progres'}
                </span>
              </button>
            ) : (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-2.5">
                <p className="text-xs font-semibold text-rose-900">
                  {isClassMode
                    ? 'Kamu akan kembali ke layar awal. Jika masuk lagi dengan kode yang sama di perangkat ini, progresmu tetap tersimpan.'
                    : 'Yakin ingin menghapus progres di perangkat ini dan mulai dari awal?'}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[38px] rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={onResetAll}
                    className="flex-1 min-h-[38px] rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Ya, Lanjut
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
