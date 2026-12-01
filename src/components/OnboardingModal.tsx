import { useState } from 'react';
import {
  AlertCircle,
  Compass,
  GraduationCap,
  Loader2,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { isTeacherAuthUser, mapFirebaseAuthError, signInTeacherGoogle } from '../firebase';
import { joinClassRoom, sanitizeClassCode } from '../services/firebaseClass';
import type { ClassRoom, GradeLevel, PlayMode, PlayerProfile } from '../types/game';

interface OnboardingModalProps {
  authUser: User | null;
  onStartSolo: (name: string, grade: GradeLevel, classCode: string) => void;
  onJoinClassSuccess: (
    profile: PlayerProfile,
    classRoom: ClassRoom,
    resumed: boolean
  ) => void;
  onOpenTeacherDashboard: () => void;
}

export function OnboardingModal({
  authUser,
  onStartSolo,
  onJoinClassSuccess,
  onOpenTeacherDashboard,
}: OnboardingModalProps) {
  const [mode, setMode] = useState<PlayMode>('solo');
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<GradeLevel>(7);
  const [soloClassLabel, setSoloClassLabel] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [teacherLoading, setTeacherLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isTeacherSignedIn = isTeacherAuthUser(authUser);

  const handleSoloSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    onStartSolo(
      name.trim() || 'Petualang SMP',
      grade,
      soloClassLabel.trim() || 'SMP-MERDEKA'
    );
  };

  const handleClassSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const result = await joinClassRoom(joinCode, name);
      if (!result.ok) {
        setErrorMsg(result.error);
        return;
      }
      onJoinClassSuccess(result.profile, result.classRoom, result.resumed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? mapFirebaseAuthError(err)
          : 'Gagal terhubung ke server kelas. Coba beberapa saat lagi.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleTeacherClick = async () => {
    setErrorMsg(null);
    if (isTeacherSignedIn) {
      onOpenTeacherDashboard();
      return;
    }
    setTeacherLoading(true);
    try {
      await signInTeacherGoogle();
      onOpenTeacherDashboard();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setTeacherLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 bg-sky-950/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden my-auto">
        <div className="bg-sky-600 px-6 py-5 text-white">
          <div className="flex items-center gap-2 text-sky-100 text-xs font-semibold">
            <Compass className="w-4 h-4" />
            <span>Kurikulum Merdeka · Fase D · Informatika</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            InfoVerse SMP
          </h1>
          <p className="text-sky-100 text-sm mt-1">
            Jelajahi dunia blok 3D, selesaikan kuis adaptif & mini-game, lalu
            taklukkan Boss Challenge tiap zona!
          </p>
        </div>

        <div className="p-6 space-y-5">
          {/* Segmented Mode Toggle */}
          <div
            className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 border border-slate-200 rounded-xl"
            role="tablist"
            aria-label="Pilih mode bermain"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'solo'}
              onClick={() => {
                setMode('solo');
                setErrorMsg(null);
              }}
              className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'solo'
                  ? 'bg-white text-sky-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              <span>Main Sendiri</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'class'}
              onClick={() => {
                setMode('class');
                setErrorMsg(null);
              }}
              className={`min-h-[42px] px-3 py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                mode === 'class'
                  ? 'bg-white text-sky-700 shadow-xs border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Gabung Kelas</span>
            </button>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-medium">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {mode === 'solo' ? (
            <form onSubmit={handleSoloSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="solo-name"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Nama Panggilan Kamu
                </label>
                <input
                  id="solo-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Raka 7A"
                  maxLength={32}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div>
                <span className="block text-sm font-semibold text-slate-800 mb-2">
                  Pilih Kelas Kamu
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  {([7, 8, 9] as GradeLevel[]).map((g) => {
                    const active = grade === g;
                    const zonePreview =
                      g === 7
                        ? 'Zona 1–4'
                        : g === 8
                        ? 'Zona 5–8'
                        : 'Zona 9–12';
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGrade(g)}
                        className={`min-h-[58px] p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-sky-600 bg-sky-50 text-sky-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-base font-bold">Kelas {g}</div>
                        <div className="text-xs text-slate-500">
                          {zonePreview}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="solo-class-label"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Label Kelas (Opsional)
                </label>
                <input
                  id="solo-class-label"
                  type="text"
                  value={soloClassLabel}
                  onChange={(e) => setSoloClassLabel(e.target.value)}
                  placeholder="Contoh: 7A-MANDIRI"
                  maxLength={16}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>

              <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Pada mode Main Sendiri, progres belajarmu tersimpan di
                  perangkat ini. Aman tanpa iklan!
                </span>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Sparkles className="w-5 h-5" />
                <span>Mulai Petualangan 3D</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleClassSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="join-class-code"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Kode Kelas dari Guru (6 Karakter)
                </label>
                <input
                  id="join-class-code"
                  type="text"
                  value={joinCode}
                  onChange={(e) =>
                    setJoinCode(sanitizeClassCode(e.target.value).slice(0, 6))
                  }
                  placeholder="Contoh: K7M9P2"
                  maxLength={6}
                  autoCapitalize="characters"
                  autoCorrect="off"
                  spellCheck={false}
                  className="w-full min-h-[48px] px-4 py-2 rounded-xl border-2 border-slate-300 text-slate-900 text-lg font-mono font-bold tracking-widest uppercase focus:outline-none focus:border-sky-600"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  Tidak sensitif huruf besar/kecil. Tingkat kelas otomatis
                  mengikuti kelas yang dibuat gurumu.
                </p>
              </div>

              <div>
                <label
                  htmlFor="join-nickname"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  Nama Panggilan
                </label>
                <input
                  id="join-nickname"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Raka 7A"
                  maxLength={32}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 text-base focus:outline-none focus:ring-2 focus:ring-sky-500"
                  required
                />
              </div>

              <div className="flex items-start gap-2.5 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <span>
                  <strong>Jaga privasimu:</strong> Cukup tulis nama panggilan
                  saja (misalnya <em>Dina 7B</em>). Jangan memasukkan nama
                  lengkap, alamat, atau nomor HP.
                </span>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white font-bold text-base flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Memeriksa Kode Kelas...</span>
                  </>
                ) : (
                  <>
                    <Users className="w-5 h-5" />
                    <span>Masuk ke Kelas</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* Teacher Login Entry */}
          <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs text-slate-600">
              {isTeacherSignedIn
                ? `Masuk sebagai guru: ${authUser?.email || authUser?.displayName}`
                : 'Anda guru Informatika?'}
            </span>
            <button
              type="button"
              onClick={handleTeacherClick}
              disabled={teacherLoading}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {teacherLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <GraduationCap className="w-4 h-4 text-sky-400" />
              )}
              <span>
                {isTeacherSignedIn
                  ? 'Buka Dasbor Guru'
                  : 'Login Guru (Google)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
