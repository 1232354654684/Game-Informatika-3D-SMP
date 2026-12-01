import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  GraduationCap,
  Printer,
  Users,
  X,
} from 'lucide-react';
import { ALL_ZONES } from '../data/zonesRegistry';
import { exportTeacherReportCSV, progressRepo } from '../services/storage';
import type { PlayerProfile, ZoneData } from '../types/game';

interface TeacherDashboardModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onPrintCertificateForStudent: (studentName: string, zone: ZoneData) => void;
}

export function TeacherDashboardModal({
  profile,
  onClose,
  onPrintCertificateForStudent,
}: TeacherDashboardModalProps) {
  const [tab, setTab] = useState<'students' | 'zones' | 'hardest'>('students');
  const students = progressRepo.getTeacherStudents(profile);
  const questionStats = progressRepo.getQuestionStats();
  const populatedZones = ALL_ZONES.filter((z) => z.isPopulated);

  const hardestQuestions = [...questionStats].sort(
    (a, b) =>
      b.wrongCount / Math.max(1, b.attempts) -
      a.wrongCount / Math.max(1, a.attempts)
  );

  // Average score per populated zone across sample + active students
  const zoneSummaries = populatedZones.map((z) => {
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

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <GraduationCap className="w-6 h-6 text-sky-400" />
            <div>
              <h2 className="text-xl font-extrabold">
                Dasbor Guru Informatika
              </h2>
              <p className="text-xs text-slate-300">
                Ringkasan nilai kelas, soal tersulit, ekspor CSV, dan cetak
                sertifikat.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => exportTeacherReportCSV(students, questionStats)}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Ekspor CSV</span>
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

        {/* Sub-navigation */}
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
            <span>Daftar Soal Tersulit</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto custom-scroll flex-1 space-y-4">
          {tab === 'students' && (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-600">
                    <th className="py-3 px-4">Nama Murid</th>
                    <th className="py-3 px-3">Kelas</th>
                    <th className="py-3 px-3">Kode</th>
                    <th className="py-3 px-3 text-right">XP</th>
                    <th className="py-3 px-3 text-right">Zona Tuntas</th>
                    <th className="py-3 px-3 text-right">Rata-rata</th>
                    <th className="py-3 px-4 text-right">Sertifikat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {s.name}
                      </td>
                      <td className="py-3 px-3 text-slate-600 tabular-nums">
                        Kelas {s.grade}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-600">
                        {s.classCode}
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
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const targetZone =
                              populatedZones.find((z) => z.grade === s.grade) ||
                              populatedZones[0];
                            onPrintCertificateForStudent(
                              s.name.replace(' (Aktif)', ''),
                              targetZone
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Cetak</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'zones' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {zoneSummaries.map(({ zone, participantCount, averageScore }) => (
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
              ))}
            </div>
          )}

          {tab === 'hardest' && (
            <div className="space-y-2.5">
              {hardestQuestions.map((q) => {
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
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
