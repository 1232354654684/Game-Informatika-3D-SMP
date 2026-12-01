import { Award, Printer, X } from 'lucide-react';
import type { PlayerProfile, ZoneData } from '../types/game';

interface CertificatePrintModalProps {
  studentName: string;
  profile: PlayerProfile;
  zone: ZoneData;
  studentGrade?: number;
  studentClassCode?: string;
  overrideScore?: number;
  onClose: () => void;
}

export function CertificatePrintModal({
  studentName,
  profile,
  zone,
  studentGrade,
  studentClassCode,
  overrideScore,
  onClose,
}: CertificatePrintModalProps) {
  const zp = profile.zoneProgress[zone.id];
  const score =
    typeof overrideScore === 'number' && overrideScore > 0
      ? overrideScore
      : Math.max(zp?.quizBestScore || 0, zp?.bossBestScore || 0, 85);
  const displayGrade = studentGrade ?? profile.grade;
  const displayClassCode = studentClassCode ?? profile.classCode;
  const dateStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden">
        <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between">
          <span className="text-sm font-bold">
            Pratinjau Sertifikat (Cetak / Simpan PDF)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[38px] px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup sertifikat"
              className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Area */}
        <div className="p-5 sm:p-8 bg-slate-100">
          <div
            id="certificate-printable"
            className="bg-white border-4 border-sky-600 rounded-xl p-6 sm:p-10 text-center space-y-5 shadow-sm"
          >
            <div className="flex items-center justify-center gap-2 text-sky-700 font-bold text-sm">
              <Award className="w-6 h-6" />
              <span>INFOVERSE SMP · KURIKULUM MERDEKA FASE D</span>
            </div>

            <div className="space-y-1">
              <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900">
                SERTIFIKAT PENYELESAIAN ZONA
              </h1>
              <p className="text-sm text-slate-500">
                Diberikan dengan bangga kepada:
              </p>
            </div>

            <div className="py-2 border-b-2 border-slate-200 max-w-md mx-auto">
              <div className="text-2xl sm:text-3xl font-extrabold text-sky-700">
                {studentName}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Kelas {displayGrade} · Kode Kelas: {displayClassCode}
              </div>
            </div>

            <p className="text-sm sm:text-base text-slate-700 max-w-xl mx-auto leading-relaxed">
              Telah berhasil menyelesaikan seluruh misi pembelajaran, kuis
              adaptif, mini-game, dan Boss Challenge pada{' '}
              <span className="font-bold text-slate-900">
                Zona {zone.number}: {zone.name}
              </span>{' '}
              dengan predikat lencana{' '}
              <span className="font-bold text-emerald-700">
                {zone.boss.badgeName}
              </span>
              .
            </p>

            <div className="grid grid-cols-2 gap-4 max-w-md mx-auto pt-2 text-sm">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-500">Skor Terbaik</div>
                <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                  {score}%
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-500">Tanggal Lulus</div>
                <div className="text-sm font-bold text-slate-900 mt-1">
                  {dateStr}
                </div>
              </div>
            </div>

            <div className="pt-6 flex justify-between items-end max-w-lg mx-auto text-xs text-slate-500">
              <div className="text-left">
                <div>{zone.npc.name}</div>
                <div className="font-semibold text-slate-800">
                  Pemandu {zone.name}
                </div>
              </div>
              <div className="text-right">
                <div>Mengetahui,</div>
                <div className="font-semibold text-slate-800 mt-5 border-t border-slate-300 pt-1">
                  Guru Informatika SMP
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
