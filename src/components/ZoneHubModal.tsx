import { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  Lock,
  Printer,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { PlayerProfile, ZoneData, ZoneProgress } from '../types/game';
import { AdaptiveQuizView } from './AdaptiveQuizView';
import { ILLUSTRATIONS } from './illustrations/zona2Illustrations';
import { MiniGameRunner } from './minigames/MiniGameRunner';

type ZoneTab = 'guide' | 'quiz' | 'minigame' | 'boss';

interface ZoneHubModalProps {
  zone: ZoneData;
  profile: PlayerProfile;
  isUnlocked: boolean;
  onClose: () => void;
  onQuizComplete: (
    zoneId: string,
    scorePercent: number,
    xpEarned: number,
    coinsEarned: number
  ) => void;
  onMiniGameComplete: (
    zoneId: string,
    passed: boolean,
    xpEarned: number
  ) => void;
  onBossComplete: (
    zone: ZoneData,
    scorePercent: number,
    xpEarned: number,
    coinsEarned: number
  ) => void;
  onOpenCertificate: (zone: ZoneData) => void;
}

export function ZoneHubModal({
  zone,
  profile,
  isUnlocked,
  onClose,
  onQuizComplete,
  onMiniGameComplete,
  onBossComplete,
  onOpenCertificate,
}: ZoneHubModalProps) {
  const [activeTab, setActiveTab] = useState<ZoneTab>('guide');
  const [quizSummary, setQuizSummary] = useState<{
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    xpEarned: number;
    coinsEarned: number;
  } | null>(null);
  const [miniGameSummary, setMiniGameSummary] = useState<{
    passed: boolean;
    xpEarned: number;
  } | null>(null);
  const [bossSummary, setBossSummary] = useState<{
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    xpEarned: number;
    coinsEarned: number;
  } | null>(null);

  const zp: ZoneProgress = profile.zoneProgress[zone.id] || {
    quizCompleted: false,
    quizBestScore: 0,
    miniGameCompleted: false,
    bossCompleted: false,
    bossBestScore: 0,
  };

  return (
    <div className="fixed inset-0 z-30 bg-slate-950/60 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-3xl bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div
          style={{ backgroundColor: zone.accentHex }}
          className="px-5 py-4 text-white flex items-start justify-between gap-4 shrink-0"
        >
          <div>
            <div className="text-xs font-semibold text-white/90">
              {zone.subtitle} · {zone.npc.name} ({zone.npc.role})
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold mt-0.5">
              {zone.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela zona"
            className="w-10 h-10 rounded-xl bg-black/20 hover:bg-black/30 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        {zone.isPopulated && isUnlocked && (
          <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'guide'
                  ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Pemandu NPC</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setQuizSummary(null);
                setActiveTab('quiz');
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'quiz'
                  ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-4 h-4 text-sky-600" />
              <span>Kuis ({zone.questions.length} Soal)</span>
              {zp.quizCompleted && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setMiniGameSummary(null);
                setActiveTab('minigame');
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'minigame'
                  ? 'bg-white text-slate-900 border border-slate-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gamepad2 className="w-4 h-4 text-emerald-600" />
              <span>Mini-Game</span>
              {zp.miniGameCompleted && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setBossSummary(null);
                setActiveTab('boss');
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                activeTab === 'boss'
                  ? 'bg-white text-rose-700 border border-rose-300 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Boss Challenge</span>
              {zp.bossCompleted && (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              )}
            </button>
          </div>
        )}

        {/* Body Content */}
        <div className="p-5 overflow-y-auto custom-scroll flex-1 space-y-4">
          {!isUnlocked ? (
            <div className="p-6 text-center space-y-3 bg-slate-50 border border-slate-200 rounded-2xl">
              <Lock className="w-10 h-10 text-slate-400 mx-auto" />
              <h3 className="text-lg font-bold text-slate-900">
                Zona Belum Terbuka
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Selesaikan Boss Challenge di zona sebelumnya untuk membuka{' '}
                <span className="font-semibold text-slate-900">{zone.name}</span>.
              </p>
            </div>
          ) : !zone.isPopulated ? (
            <div className="p-6 space-y-4 bg-slate-50 border border-slate-200 rounded-2xl">
              <h3 className="text-lg font-bold text-slate-900">
                {zone.npc.greeting}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {zone.npc.guideSummary}
              </p>
              <div>
                <div className="text-xs font-bold text-slate-500 mb-2">
                  Topik Materi Zona Ini:
                </div>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-800">
                  {zone.topics.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
                Info Guru: Zona ini adalah kerangka siap isi. Tambahkan file JSON
                soal pada folder <span className="font-mono">src/data/questions/</span>{' '}
                dan daftarkan di <span className="font-mono">zonesRegistry.ts</span>.
              </div>
            </div>
          ) : (
            <>
              {/* TAB 1: NPC GUIDE */}
              {activeTab === 'guide' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-sky-50 border border-sky-200 space-y-2">
                    <div className="text-sm font-bold text-sky-900">
                      {zone.npc.name} berkata:
                    </div>
                    <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                      "{zone.npc.greeting}"
                    </p>
                  </div>

                  <div className="space-y-2">
                    <h3 className="text-base font-bold text-slate-900">
                      Ringkasan Materi
                    </h3>
                    <p className="text-sm text-slate-700 leading-relaxed">
                      {zone.npc.guideSummary}
                    </p>
                  </div>

                  {zone.npc.materi && zone.npc.materi.length > 0 && (
                    <div className="space-y-3">
                      {zone.npc.materi.map((sec) => {
                        const IlusComponent = sec.illustrationId
                          ? ILLUSTRATIONS[sec.illustrationId]
                          : undefined;
                        return (
                          <div
                            key={sec.id}
                            className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
                          >
                            <h4 className="text-base font-bold text-slate-900">
                              {sec.title}
                            </h4>
                            {IlusComponent && (
                              <div className="space-y-1.5">
                                <div className="max-w-md mx-auto">
                                  <IlusComponent />
                                </div>
                                {sec.illustrationCaption && (
                                  <p className="text-xs text-slate-500 text-center">
                                    {sec.illustrationCaption}
                                  </p>
                                )}
                              </div>
                            )}
                            <p className="text-sm text-slate-700 leading-relaxed">
                              {sec.text}
                            </p>
                            {sec.bullets && sec.bullets.length > 0 && (
                              <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                                {sec.bullets.map((b, bIdx) => (
                                  <li key={bIdx}>{b}</li>
                                ))}
                              </ul>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-2">
                    <h4 className="text-sm font-bold text-slate-800">
                      Poin Penting yang Wajib Kamu Kuasai:
                    </h4>
                    <div className="grid grid-cols-1 gap-2">
                      {zone.npc.keyPoints.map((pt, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 flex items-start gap-2.5"
                        >
                          <span className="w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-mono font-bold flex items-center justify-center shrink-0">
                            {i + 1}
                          </span>
                          <span>{pt}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    {zp.bossCompleted && (
                      <button
                        type="button"
                        onClick={() => onOpenCertificate(zone)}
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Cetak Sertifikat Zona</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('quiz')}
                      className="min-h-[44px] px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-bold ml-auto cursor-pointer"
                    >
                      Mulai Kuis Zona
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: ADAPTIVE QUIZ */}
              {activeTab === 'quiz' &&
                (quizSummary ? (
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-4">
                    <Award className="w-12 h-12 text-amber-500 mx-auto" />
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        Kuis Selesai!
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Kamu menjawab benar {quizSummary.correctCount} dari{' '}
                        {quizSummary.totalCount} soal ({quizSummary.scorePercent}%).
                      </p>
                    </div>
                    <div className="text-sm font-bold text-sky-700 tabular-nums">
                      Hadiah: +{quizSummary.xpEarned} XP · +{quizSummary.coinsEarned}{' '}
                      Koin
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setQuizSummary(null)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
                      >
                        Ulangi Kuis
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('minigame')}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold cursor-pointer"
                      >
                        Lanjut ke Mini-Game
                      </button>
                    </div>
                  </div>
                ) : (
                  <AdaptiveQuizView
                    zoneId={zone.id}
                    questions={zone.questions}
                    mode="quiz"
                    onFinish={(res) => {
                      setQuizSummary(res);
                      onQuizComplete(
                        zone.id,
                        res.scorePercent,
                        res.xpEarned,
                        res.coinsEarned
                      );
                    }}
                  />
                ))}

              {/* TAB 3: MINI-GAME */}
              {activeTab === 'minigame' &&
                (miniGameSummary ? (
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-4">
                    <Gamepad2 className="w-12 h-12 text-emerald-600 mx-auto" />
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        {miniGameSummary.passed
                          ? 'Mini-Game Tuntas!'
                          : 'Latihan Bagus!'}
                      </h3>
                      <p className="text-sm text-slate-600 mt-1">
                        Kamu mendapatkan +{miniGameSummary.xpEarned} XP dari
                        mini-game zona ini.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setMiniGameSummary(null)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
                      >
                        Main Lagi
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('boss')}
                        className="min-h-[44px] px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold cursor-pointer"
                      >
                        Hadapi Boss Challenge
                      </button>
                    </div>
                  </div>
                ) : (
                  <MiniGameRunner
                    config={zone.miniGame}
                    onComplete={(passed, xpEarned) => {
                      setMiniGameSummary({ passed, xpEarned });
                      onMiniGameComplete(zone.id, passed, xpEarned);
                    }}
                  />
                ))}

              {/* TAB 4: BOSS CHALLENGE */}
              {activeTab === 'boss' &&
                (bossSummary ? (
                  <div className="p-6 bg-amber-50 border border-amber-200 rounded-2xl text-center space-y-4">
                    <Award className="w-12 h-12 text-amber-600 mx-auto" />
                    <div>
                      <h3 className="text-xl font-extrabold text-slate-900">
                        {bossSummary.scorePercent >= 60
                          ? `Selamat! ${zone.boss.bossName} Ditaklukkan!`
                          : 'Bos Masih Bertahan — Coba Lagi!'}
                      </h3>
                      <p className="text-sm text-slate-700 mt-1">
                        Skor Bos: {bossSummary.correctCount}/
                        {bossSummary.totalCount} ({bossSummary.scorePercent}%)
                      </p>
                      {bossSummary.scorePercent >= 60 && (
                        <p className="text-sm font-bold text-emerald-700 mt-2">
                          Lencana Terbuka: {zone.boss.badgeName} · +
                          {bossSummary.xpEarned} XP · +{bossSummary.coinsEarned}{' '}
                          Koin
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setBossSummary(null)}
                        className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-sm font-semibold cursor-pointer"
                      >
                        Tantang Ulang
                      </button>
                      {bossSummary.scorePercent >= 60 && (
                        <button
                          type="button"
                          onClick={() => onOpenCertificate(zone)}
                          className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          <span>Lihat & Cetak Sertifikat</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 rounded-xl bg-rose-50 border border-rose-200">
                      <h3 className="text-base font-bold text-rose-900">
                        {zone.boss.title}
                      </h3>
                      <p className="text-sm text-rose-800 mt-1">
                        {zone.boss.description}
                      </p>
                    </div>
                    <AdaptiveQuizView
                      zoneId={zone.id}
                      questions={zone.boss.questions}
                      mode="boss"
                      bossName={zone.boss.bossName}
                      bossTimeLimitSeconds={zone.boss.timeLimitSeconds}
                      onFinish={(res) => {
                        const passed = res.scorePercent >= 60;
                        const bonusXp = passed
                          ? res.xpEarned + zone.boss.xpReward
                          : res.xpEarned;
                        const bonusCoins = passed
                          ? res.coinsEarned + zone.boss.coinReward
                          : res.coinsEarned;
                        const finalSummary = {
                          ...res,
                          xpEarned: bonusXp,
                          coinsEarned: bonusCoins,
                        };
                        setBossSummary(finalSummary);
                        onBossComplete(
                          zone,
                          res.scorePercent,
                          bonusXp,
                          bonusCoins
                        );
                      }}
                    />
                  </div>
                ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
