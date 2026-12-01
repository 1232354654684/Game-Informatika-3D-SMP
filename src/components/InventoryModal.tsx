import { Award, CheckCircle2, Coins, Printer, X } from 'lucide-react';
import { ALL_ZONES } from '../data/zonesRegistry';
import type { PlayerProfile, ZoneData } from '../types/game';

interface InventoryModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onPrintCertificate: (zone: ZoneData) => void;
}

export function InventoryModal({
  profile,
  onClose,
  onPrintCertificate,
}: InventoryModalProps) {
  const populatedZones = ALL_ZONES.filter((z) => z.isPopulated);

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 bg-emerald-700 text-white flex items-center justify-between">
          <div>
            <h2 className="text-xl font-extrabold">Inventori & Lencana</h2>
            <p className="text-xs text-emerald-100 mt-0.5">
              Koleksi lencana Informatika dan sertifikat penyelesaian zona.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup inventori"
            className="w-10 h-10 rounded-xl bg-black/20 hover:bg-black/30 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto custom-scroll space-y-5">
          {/* Stats Summary */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500 font-medium">Total XP</div>
              <div className="text-xl font-extrabold text-slate-900 font-mono tabular-nums mt-0.5">
                {profile.xp}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200">
              <div className="text-xs text-amber-800 font-medium flex items-center gap-1">
                <Coins className="w-3.5 h-3.5" />
                <span>Koin</span>
              </div>
              <div className="text-xl font-extrabold text-amber-900 font-mono tabular-nums mt-0.5">
                {profile.coins}
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <div className="text-xs text-emerald-800 font-medium">Lencana</div>
              <div className="text-xl font-extrabold text-emerald-900 font-mono tabular-nums mt-0.5">
                {profile.badges.length}
              </div>
            </div>
          </div>

          {/* Badges & Certificates per Populated Zone */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-slate-800">
              Pencapaian & Sertifikat Zona
            </h3>
            {populatedZones.map((z) => {
              const zp = profile.zoneProgress[z.id];
              const hasBadge = profile.badges.includes(z.boss.badgeId);
              const canPrint = Boolean(zp?.bossCompleted);

              return (
                <div
                  key={z.id}
                  className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                        hasBadge
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <Award className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-500 font-medium">
                        Zona {z.number} · Kelas {z.grade}
                      </div>
                      <div className="text-base font-bold text-slate-900">
                        {z.boss.badgeName}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 flex items-center gap-2">
                        <span>{z.name}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Nilai Kuis Terbaik: {zp?.quizBestScore ?? 0}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {canPrint ? (
                    <button
                      type="button"
                      onClick={() => onPrintCertificate(z)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Cetak Sertifikat</span>
                    </button>
                  ) : (
                    <div className="text-xs font-semibold text-slate-400 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Taklukkan Boss untuk Sertifikat</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
