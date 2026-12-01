import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  GraduationCap,
  Loader2,
  Lock,
  LockOpen,
  LogOut,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { ALL_ZONES } from '../data/zonesRegistry';
import {
  isTeacherAuthUser,
  mapFirebaseAuthError,
  signInTeacherGoogle,
  signOutFirebase,
} from '../firebase';
import {
  createClassRoom,
  formatLastSeenId,
  regenerateClassRoomCode,
  removeClassMember,
  subscribeClassMembers,
  subscribeClassQuestionStats,
  subscribeTeacherClasses,
  toggleClassRoomStatus,
} from '../services/firebaseClass';
import { exportTeacherReportCSV } from '../services/storage';
import type {
  ClassRoom,
  GradeLevel,
  QuestionAttemptStat,
  TeacherStudentRow,
  ZoneData,
} from '../types/game';

interface TeacherDashboardModalProps {
  authUser: User | null;
  onClose: () => void;
  onPrintCertificateForStudent: (
    studentName: string,
    zone: ZoneData,
    meta?: { grade: number; classCode: string; score?: number }
  ) => void;
}

export function TeacherDashboardModal({
  authUser,
  onClose,
  onPrintCertificateForStudent,
}: TeacherDashboardModalProps) {
  const isTeacher = isTeacherAuthUser(authUser);

  const [tab, setTab] = useState<'students' | 'zones' | 'hardest'>('students');
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [selectedCode, setSelectedCode] = useState<string>('');
  const [students, setStudents] = useState<TeacherStudentRow[]>([]);
  const [questionStats, setQuestionStats] = useState<QuestionAttemptStat[]>([]);

  const [classesLoading, setClassesLoading] = useState(false);
  const [membersLoading, setMembersLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Create class form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<GradeLevel>(7);

  // Copy & inline confirmations
  const [copied, setCopied] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);

  const populatedZones = useMemo(
    () => ALL_ZONES.filter((z) => z.isPopulated),
    []
  );

  // Subscribe to teacher's classes
  useEffect(() => {
    if (!isTeacher || !authUser) {
      setClasses([]);
      setSelectedCode('');
      return;
    }

    setClassesLoading(true);
    setErrorMsg(null);
    const unsub = subscribeTeacherClasses(
      authUser.uid,
      (list) => {
        setClasses(list);
        setClassesLoading(false);
        setSelectedCode((prev) => {
          if (prev && list.some((c) => c.classCode === prev)) {
            return prev;
          }
          return list[0]?.classCode || '';
        });
      },
      (err) => {
        setErrorMsg(err.message);
        setClassesLoading(false);
      }
    );
    return () => unsub();
  }, [isTeacher, authUser]);

  const activeClass = useMemo(
    () => classes.find((c) => c.classCode === selectedCode) ?? null,
    [classes, selectedCode]
  );

  // Subscribe to members and questionStats of the selected class
  useEffect(() => {
    if (!isTeacher || !activeClass) {
      setStudents([]);
      setQuestionStats([]);
      return;
    }

    setMembersLoading(true);
    const unsubMembers = subscribeClassMembers(
      activeClass.classCode,
      (rows) => {
        setStudents(rows);
        setMembersLoading(false);
      },
      (err) => {
        setErrorMsg(err.message);
        setMembersLoading(false);
      }
    );

    const unsubStats = subscribeClassQuestionStats(
      activeClass.classCode,
      (stats) => {
        setQuestionStats(stats);
      },
      (err) => {
        setErrorMsg(err.message);
      }
    );

    return () => {
      unsubMembers();
      unsubStats();
    };
  }, [isTeacher, activeClass]);

  const hardestQuestions = useMemo(() => {
    return [...questionStats].sort(
      (a, b) =>
        b.wrongCount / Math.max(1, b.attempts) -
        a.wrongCount / Math.max(1, a.attempts)
    );
  }, [questionStats]);

  const zoneSummaries = useMemo(() => {
    return populatedZones.map((z) => {
      const scores = students
        .map((s) => s.zoneScores[z.id])
        .filter((v): v is number => typeof v === 'number' && v > 0);
      const avg =
        scores.length > 0
          ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
          : 0;
      return {
        zone: z,
        participantCount: scores.length,
        averageScore: avg,
      };
    });
  }, [populatedZones, students]);

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setAuthLoading(true);
    try {
      await signInTeacherGoogle();
    } catch (err) {
      setErrorMsg(mapFirebaseAuthError(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleTeacherSignOut = async () => {
    setErrorMsg(null);
    await signOutFirebase();
    onClose();
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authUser || !newClassName.trim()) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const created = await createClassRoom(
        authUser.uid,
        newClassName,
        newClassGrade
      );
      setSelectedCode(created.classCode);
      setNewClassName('');
      setShowCreateForm(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal membuat kelas baru.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleCopyCode = async () => {
    if (!activeClass) return;
    try {
      await navigator.clipboard.writeText(activeClass.classCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Gagal menyalin otomatis. Silakan salin kode secara manual.');
    }
  };

  const handleToggleStatus = async () => {
    if (!activeClass) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const next = activeClass.status === 'open' ? 'closed' : 'open';
      await toggleClassRoomStatus(activeClass.classCode, next);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengubah status kelas.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleRegenerateCode = async () => {
    if (!activeClass) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      const newCode = await regenerateClassRoomCode(activeClass);
      setSelectedCode(newCode);
      setConfirmRegen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengganti kode kelas.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveStudent = async (uid: string) => {
    if (!activeClass) return;
    setActionBusy(true);
    setErrorMsg(null);
    try {
      await removeClassMember(activeClass.classCode, uid);
      setConfirmRemoveUid(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus siswa dari kelas.'
      );
    } finally {
      setActionBusy(false);
    }
  };

  // Gate: Hanya guru yang sudah login dengan Google yang bisa membuka dasbor
  if (!isTeacher) {
    return (
      <div className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
          <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-sky-400" />
              <h2 className="text-lg font-extrabold">Login Dasbor Guru</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup login guru"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              Dasbor Guru hanya dapat diakses oleh guru menggunakan akun Google.
              Setelah masuk, Anda dapat membuat kelas (misalnya 7A, 7B, 7C),
              membagikan kode kelas 6 karakter, dan memantau nilai siswa secara
              real-time.
            </p>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm">
                {errorMsg}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authLoading}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {authLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Menghubungkan ke Google...</span>
                </>
              ) : (
                <>
                  <GraduationCap className="w-5 h-5" />
                  <span>Masuk dengan Akun Google Guru</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <GraduationCap className="w-6 h-6 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-lg sm:text-xl font-extrabold truncate">
                Dasbor Guru Informatika
              </h2>
              <p className="text-xs text-slate-300 truncate">
                {authUser?.displayName || 'Guru'} · {authUser?.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeClass && (
              <button
                type="button"
                onClick={() => exportTeacherReportCSV(students, questionStats)}
                className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleTeacherSignOut}
              className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              title="Keluar akun guru"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Keluar Guru</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup dasbor guru"
              className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Class Management Bar */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm">
              {errorMsg}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
              <label
                htmlFor="teacher-class-select"
                className="text-xs font-bold text-slate-600 uppercase tracking-wide"
              >
                Kelas Aktif:
              </label>
              {classesLoading ? (
                <span className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Memuat daftar kelas...
                </span>
              ) : classes.length === 0 ? (
                <span className="text-sm font-medium text-slate-600">
                  Belum ada kelas. Buat kelas pertama Anda!
                </span>
              ) : (
                <select
                  id="teacher-class-select"
                  value={selectedCode}
                  onChange={(e) => {
                    setSelectedCode(e.target.value);
                    setConfirmRegen(false);
                    setConfirmRemoveUid(null);
                  }}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {classes.map((c) => (
                    <option key={c.classCode} value={c.classCode}>
                      {c.className} (Kelas {c.grade}) · Kode: {c.classCode}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowCreateForm((v) => !v)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showCreateForm ? 'Batal' : 'Buat Kelas Baru'}</span>
            </button>
          </div>

          {showCreateForm && (
            <form
              onSubmit={handleCreateClass}
              className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[180px]">
                <label
                  htmlFor="new-class-name"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nama Kelas (contoh: Informatika 7A)
                </label>
                <input
                  id="new-class-name"
                  type="text"
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Informatika 7A"
                  maxLength={60}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 text-sm text-slate-900"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="new-class-grade"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Tingkat
                </label>
                <select
                  id="new-class-grade"
                  value={newClassGrade}
                  onChange={(e) =>
                    setNewClassGrade(Number(e.target.value) as GradeLevel)
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-900"
                >
                  <option value={7}>Kelas 7</option>
                  <option value={8}>Kelas 8</option>
                  <option value={9}>Kelas 9</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={actionBusy}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:bg-sky-400 text-white text-sm font-bold cursor-pointer"
              >
                {actionBusy ? 'Menyimpan...' : 'Simpan & Buat Kode'}
              </button>
            </form>
          )}

          {activeClass && (
            <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <div className="text-xs font-semibold text-slate-500">
                    Kode Kelas ({activeClass.className} · Kelas{' '}
                    {activeClass.grade})
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-2xl font-mono font-extrabold tracking-widest text-sky-700">
                      {activeClass.classCode}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="min-h-[34px] px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Tersalin!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={actionBusy}
                  onClick={handleToggleStatus}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    activeClass.status === 'open'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'
                  }`}
                >
                  {activeClass.status === 'open' ? (
                    <>
                      <LockOpen className="w-3.5 h-3.5" />
                      <span>Pendaftaran Dibuka</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Pendaftaran Ditutup</span>
                    </>
                  )}
                </button>

                {!confirmRegen ? (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => setConfirmRegen(true)}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Ganti Kode</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-300 rounded-lg px-2.5 py-1">
                    <span className="text-xs font-semibold text-amber-900">
                      Kode lama hangus. Yakin?
                    </span>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={handleRegenerateCode}
                      className="px-2 py-1 rounded bg-amber-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRegen(false)}
                      className="px-2 py-1 rounded bg-white border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sub-navigation */}
        {activeClass && (
          <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setTab('students')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === 'students'
                  ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 text-sky-600" />
              <span>Nilai Per Murid ({students.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('zones')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === 'zones'
                  ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Ringkasan Per Zona</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('hardest')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                tab === 'hardest'
                  ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Daftar Soal Tersulit ({hardestQuestions.length})</span>
            </button>
          </div>
        )}

        {/* Content */}
        <div className="p-5 overflow-y-auto custom-scroll flex-1 space-y-4">
          {!activeClass ? (
            <div className="py-12 text-center text-slate-500 space-y-2">
              <GraduationCap className="w-10 h-10 mx-auto text-slate-300" />
              <p className="text-sm font-semibold text-slate-700">
                Belum ada kelas yang dipilih.
              </p>
              <p className="text-xs">
                Klik tombol <strong>Buat Kelas Baru</strong> di atas untuk
                membuat kode kelas 6 karakter bagi siswa Anda.
              </p>
            </div>
          ) : membersLoading ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-sky-600" />
              <span className="text-sm">Memuat data siswa real-time...</span>
            </div>
          ) : (
            <>
              {tab === 'students' && (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  {students.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                      Belum ada siswa yang bergabung ke kelas{' '}
                      <span className="font-mono font-bold text-slate-800">
                        {activeClass.classCode}
                      </span>
                      . Bagikan kode di atas agar siswa bisa masuk.
                    </div>
                  ) : (
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                          <th className="py-3 px-4">Nama Murid</th>
                          <th className="py-3 px-3">Level</th>
                          <th className="py-3 px-3 text-right">XP</th>
                          <th className="py-3 px-3 text-right">Zona Tuntas</th>
                          <th className="py-3 px-3 text-right">Rata-rata</th>
                          <th className="py-3 px-3">Aktif Terakhir</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {students.map((s) => (
                          <tr key={s.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-semibold text-slate-900">
                              {s.name}
                            </td>
                            <td className="py-3 px-3 text-slate-600 tabular-nums">
                              Level {s.level}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                              {s.xp}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                              {s.completedZonesCount}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-sky-700">
                              {s.averageScore}%
                            </td>
                            <td className="py-3 px-3 text-xs text-slate-500 whitespace-nowrap">
                              {formatLastSeenId(s.lastSeen)}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const targetZone =
                                      populatedZones.find(
                                        (z) => z.grade === s.grade
                                      ) || populatedZones[0];
                                    onPrintCertificateForStudent(
                                      s.name,
                                      targetZone,
                                      {
                                        grade: s.grade,
                                        classCode: s.classCode,
                                        score:
                                          s.zoneScores[targetZone.id] ||
                                          s.averageScore ||
                                          85,
                                      }
                                    );
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Cetak</span>
                                </button>

                                {confirmRemoveUid === s.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      disabled={actionBusy}
                                      onClick={() => handleRemoveStudent(s.id)}
                                      className="px-2 py-1 rounded bg-rose-600 text-white text-xs font-bold cursor-pointer"
                                    >
                                      Hapus
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmRemoveUid(null)}
                                      className="px-2 py-1 rounded bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRemoveUid(s.id)}
                                    title="Keluarkan siswa dari kelas"
                                    aria-label={`Keluarkan ${s.name}`}
                                    className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {tab === 'zones' && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {zoneSummaries.map(
                    ({ zone, participantCount, averageScore }) => (
                      <div
                        key={zone.id}
                        className="p-4 rounded-2xl border border-slate-200 bg-white space-y-2"
                      >
                        <div className="text-xs font-semibold text-slate-500">
                          Zona {zone.number} · Kelas {zone.grade}
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900">
                          {zone.name}
                        </h3>
                        <div className="pt-2 flex items-baseline justify-between">
                          <span className="text-xs text-slate-600">
                            Rata-rata Nilai
                          </span>
                          <span className="text-2xl font-extrabold font-mono tabular-nums text-sky-700">
                            {averageScore}%
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          Murid mengerjakan: {participantCount} siswa
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}

              {tab === 'hardest' && (
                <div className="space-y-2.5">
                  {hardestQuestions.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500 border border-slate-200 rounded-xl">
                      Belum ada rekaman jawaban kuis di kelas ini. Data akan
                      muncul otomatis saat siswa mengerjakan soal.
                    </div>
                  ) : (
                    hardestQuestions.map((q) => {
                      const wrongPct = Math.round(
                        (q.wrongCount / Math.max(1, q.attempts)) * 100
                      );
                      return (
                        <div
                          key={q.questionId}
                          className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="text-xs font-mono text-slate-500">
                              {q.questionId.toUpperCase()} · {q.zoneId}
                            </div>
                            <p className="text-sm font-semibold text-slate-900">
                              {q.prompt}
                            </p>
                          </div>
                          <div className="text-left sm:text-right shrink-0">
                            <div className="text-lg font-extrabold font-mono tabular-nums text-rose-600">
                              {wrongPct}% Salah
                            </div>
                            <div className="text-xs text-slate-500 tabular-nums">
                              {q.wrongCount} salah dari {q.attempts} percobaan
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
