import { useState } from 'react';
import {
  CheckCircle2,
  Gamepad2,
  Lock,
  MapPin,
  Navigation,
  X,
} from 'lucide-react';
import {
  ALL_ZONES,
  MINI_GAME_SHOWCASE,
} from '../data/zonesRegistry';
import type { GradeLevel, MiniGameConfig, PlayerProfile } from '../types/game';
import { MiniGameRunner } from './minigames/MiniGameRunner';

interface MapModalProps {
  profile: PlayerProfile;
  onClose: () => void;
  onTeleportToZone: (zoneId: string) => void;
  onOpenZoneMission: (zoneId: string) => void;
  onShowcaseXp: (xpEarned: number) => void;
}

export function MapModal({
  profile,
  onClose,
  onTeleportToZone,
  onOpenZoneMission,
  onShowcaseXp,
}: MapModalProps) {
  const [tab, setTab] = useState<'map' | 'arcade'>('map');
  const [gradeFilter, setGradeFilter] = useState<GradeLevel | 'all'>(
    profile.grade
  );
  const [activeShowcase, setActiveShowcase] = useState<MiniGameConfig | null>(
    null
  );

  const filteredZones =
    gradeFilter === 'all'
      ? ALL_ZONES
      : ALL_ZONES.filter((z) => z.grade === gradeFilter);

  const arcadeList: Array<{ label: string; desc: string; config: MiniGameConfig }> = [
    {
      label: 'Jatuh Bangun (Perangkat Keras & Jaringan)',
      desc: 'Naik tangga saat jawaban benar, terpeleset jika salah.',
      config: MINI_GAME_SHOWCASE.jatuhBangunDemo,
    },
    {
      label: 'Lari Kilat (Literasi & Etika Digital)',
      desc: 'Pilih jalur kiri, tengah, atau kanan sebelum gerbang tiba.',
      config: MINI_GAME_SHOWCASE.lariKilatDemo,
    },
    {
      label: 'Teka-Teki Robot Grid (Logika Perintah)',
      desc: 'Susun blok Maju, Kiri, dan Kanan untuk memandu robot.',
      config: MINI_GAME_SHOWCASE.robotGridDemo,
    },
    {
      label: 'Susun Algoritma (Zona 1)',
      desc: 'Urutkan langkah-langkah logis dari awal hingga akhir.',
      config: ALL_ZONES[0].miniGame,
    },
    {
      label: 'Jodohkan Istilah (Zona 5)',
      desc: 'Hubungkan rumus spreadsheet dengan definisi yang tepat.',
      config: ALL_ZONES[4].miniGame,
    },
    {
      label: 'Debug Si Bug (Zona 9)',
      desc: 'Temukan baris pseudocode yang salah lalu perbaiki.',
      config: ALL_ZONES[8].miniGame,
    },
  ];

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-4xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-xl font-extrabold">
              Peta Dunia & Arena Mini-Game
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              Pilih zona untuk teleportasi instan di dunia 3D atau latih semua
              jenis mini-game.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup peta"
            className="w-10 h-10 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Top Switch Tabs */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setActiveShowcase(null);
                setTab('map');
              }}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'map'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-4 h-4 text-sky-600" />
              <span>12 Zona Belajar</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('arcade')}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                tab === 'arcade'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gamepad2 className="w-4 h-4 text-emerald-600" />
              <span>Arena 6 Mini-Game</span>
            </button>
          </div>

          {tab === 'map' && (
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
              {(['all', 7, 8, 9] as const).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGradeFilter(g)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    gradeFilter === g
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g === 'all' ? 'Semua Kelas' : `Kelas ${g}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto custom-scroll flex-1">
          {tab === 'map' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredZones.map((z) => {
                const isUnlocked = profile.unlockedZones.includes(z.id);
                const zp = profile.zoneProgress[z.id];
                const isDone = Boolean(zp?.bossCompleted);

                return (
                  <div
                    key={z.id}
                    className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3 ${
                      isDone
                        ? 'bg-emerald-50/40 border-emerald-300'
                        : isUnlocked
                        ? 'bg-white border-slate-200'
                        : 'bg-slate-50 border-slate-200 opacity-80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                        <span>
                          Zona {z.number} · Kelas {z.grade}
                        </span>
                        {isDone ? (
                          <span className="text-emerald-700 flex items-center gap-1 font-bold">
                            <CheckCircle2 className="w-4 h-4" />
                            Tuntas
                          </span>
                        ) : !isUnlocked ? (
                          <span className="text-slate-500 flex items-center gap-1">
                            <Lock className="w-3.5 h-3.5" />
                            Terkunci
                          </span>
                        ) : z.isPopulated ? (
                          <span className="text-sky-700 font-bold">
                            Siap Dimainkan
                          </span>
                        ) : (
                          <span className="text-amber-700">
                            Kerangka Guru
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900 mt-1">
                        {z.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1">
                        {z.topics.join(' · ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          onTeleportToZone(z.id);
                          onClose();
                        }}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5 text-sky-600" />
                        <span>Datangi di 3D</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenZoneMission(z.id);
                        }}
                        className="flex-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
                      >
                        {z.isPopulated ? 'Buka Misi' : 'Lihat Detail'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : activeShowcase ? (
            <div className="space-y-4">
              <button
                type="button"
                onClick={() => setActiveShowcase(null)}
                className="text-sm font-bold text-sky-700 hover:underline cursor-pointer"
              >
                ← Kembali ke Daftar 6 Mini-Game
              </button>
              <MiniGameRunner
                config={activeShowcase}
                onComplete={(_passed, xp) => {
                  onShowcaseXp(xp);
                }}
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {arcadeList.map((item) => (
                <div
                  key={item.label}
                  className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-3"
                >
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {item.label}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1">
                      {item.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveShowcase(item.config)}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                  >
                    Mainkan Sekarang
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
