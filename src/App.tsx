import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { CertificatePrintModal } from './components/CertificatePrintModal';
import { GameHUD } from './components/GameHUD';
import { InventoryModal } from './components/InventoryModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { MapModal } from './components/MapModal';
import { OnboardingModal } from './components/OnboardingModal';
import { RewardToast, type RewardNotification } from './components/RewardToast';
import { SettingsModal } from './components/SettingsModal';
import { TeacherDashboardModal } from './components/TeacherDashboardModal';
import { WorldCanvas } from './components/WorldCanvas';
import { ZoneHubModal } from './components/ZoneHubModal';
import { ALL_ZONES, getZoneById } from './data/zonesRegistry';
import { isTeacherAuthUser, subscribeAuthState } from './firebase';
import {
  firestoreProgressRepo,
  refreshClassProfileFromServer,
} from './services/firebaseClass';
import {
  calculateLevelFromXP,
  createDefaultProfile,
  unlockNextPopulatedZone,
} from './services/storage';
import type { WorldEngine } from './three/WorldEngine';
import type {
  ClassRoom,
  GradeLevel,
  PlayerProfile,
  ZoneData,
} from './types/game';
import { soundEngine } from './utils/sound';

type ActiveModal =
  | { type: 'none' }
  | { type: 'zone'; zoneId: string }
  | { type: 'map' }
  | { type: 'inventory' }
  | { type: 'leaderboard' }
  | { type: 'teacher' }
  | { type: 'settings' };

export default function App() {
  const [profile, setProfile] = useState<PlayerProfile | null>(() =>
    firestoreProgressRepo.loadProfile()
  );
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [nearZoneId, setNearZoneId] = useState<string | null>(null);
  const [activeModal, setActiveModal] = useState<ActiveModal>({ type: 'none' });
  const [certificateState, setCertificateState] = useState<{
    studentName: string;
    zone: ZoneData;
    studentGrade?: number;
    studentClassCode?: string;
    overrideScore?: number;
  } | null>(null);
  const [joystickVector, setJoystickVector] = useState({ x: 0, y: 0 });
  const [rewardToast, setRewardToast] = useState<RewardNotification | null>(
    null
  );
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const engineRef = useRef<WorldEngine | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const syncedStartupRef = useRef(false);

  useEffect(() => {
    const coarse =
      typeof window !== 'undefined' &&
      (window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        window.innerWidth < 768);
    setIsTouchDevice(coarse);
  }, []);

  // Pantau status Firebase Auth
  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const showReward = useCallback(
    (title: string, subtitle: string, isLevelUp = false) => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
      setRewardToast({
        id: Date.now(),
        title,
        subtitle,
        isLevelUp,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setRewardToast(null);
      }, 3200);
    },
    []
  );

  // Sinkronisasi awal dengan server jika siswa membuka ulang Mode Kelas
  useEffect(() => {
    if (!authReady || syncedStartupRef.current) return;
    if (!profile || profile.mode !== 'class') {
      syncedStartupRef.current = true;
      return;
    }

    syncedStartupRef.current = true;
    void refreshClassProfileFromServer(profile)
      .then((res) => {
        if (!res.exists) {
          firestoreProgressRepo.clearProfile();
          setProfile(null);
          showReward(
            'Sesi Kelas Berakhir',
            'Kode kelas diperbarui atau kamu dikeluarkan. Silakan gabung kembali.'
          );
          return;
        }
        if (res.profile) {
          setProfile(res.profile);
        }
      })
      .catch((err) => {
        console.warn('Gagal menyegarkan profil kelas dari server:', err);
      });
  }, [authReady, profile, showReward]);

  // Simpan progres lokal + debounced sync ke Firestore saat Mode Kelas
  useEffect(() => {
    if (profile) {
      soundEngine.setEnabled(profile.soundEnabled);
      firestoreProgressRepo.saveProfile(profile);
    }
  }, [profile]);

  // Pastikan sync tertunda terkirim saat tab ditutup / berpindah halaman
  useEffect(() => {
    const handleFlush = () => {
      void firestoreProgressRepo.flushSync();
    };
    window.addEventListener('pagehide', handleFlush);
    return () => window.removeEventListener('pagehide', handleFlush);
  }, []);

  const applyRewards = useCallback(
    (
      xpDelta: number,
      coinsDelta: number,
      updater?: (prev: PlayerProfile) => Partial<PlayerProfile>
    ) => {
      setProfile((prev) => {
        if (!prev) return prev;
        const oldLevel = calculateLevelFromXP(prev.xp).level;
        const nextXp = prev.xp + xpDelta;
        const newLevel = calculateLevelFromXP(nextXp).level;
        const extra = updater ? updater(prev) : {};

        const updated: PlayerProfile = {
          ...prev,
          ...extra,
          xp: nextXp,
          level: newLevel,
          coins: prev.coins + coinsDelta,
        };

        if (newLevel > oldLevel) {
          soundEngine.playLevelUp();
          showReward(
            `Naik ke Level ${newLevel}!`,
            `Selamat! Total XP kamu sekarang ${nextXp}.`,
            true
          );
        } else if (xpDelta > 0) {
          showReward(
            `+${xpDelta} XP · +${coinsDelta} Koin`,
            'Terus lanjutkan petualangan Informatika!'
          );
        }

        return updated;
      });
    },
    [showReward]
  );

  // Keyboard [E] / [Enter] to interact with nearest zone
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!profile || activeModal.type !== 'none') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.code === 'KeyE' || e.code === 'Enter') && nearZoneId) {
        e.preventDefault();
        setActiveModal({ type: 'zone', zoneId: nearZoneId });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [profile, activeModal.type, nearZoneId]);

  const completedZoneIds = useMemo(() => {
    if (!profile) return [];
    return Object.entries(profile.zoneProgress)
      .filter(([, zp]) => zp.bossCompleted)
      .map(([id]) => id);
  }, [profile]);

  const handleStartSolo = (
    name: string,
    grade: GradeLevel,
    classCode: string
  ) => {
    const fresh = createDefaultProfile(name, grade, classCode, {
      mode: 'solo',
    });
    firestoreProgressRepo.saveProfile(fresh);
    setProfile(fresh);
    soundEngine.playLevelUp();
    const startZoneId =
      grade === 7 ? 'zona-1' : grade === 8 ? 'zona-5' : 'zona-9';
    setTimeout(() => {
      engineRef.current?.teleportToZone(startZoneId);
    }, 80);
  };

  const handleJoinClassSuccess = (
    joinedProfile: PlayerProfile,
    classRoom: ClassRoom,
    resumed: boolean
  ) => {
    syncedStartupRef.current = true;
    setProfile(joinedProfile);
    soundEngine.playLevelUp();
    showReward(
      resumed ? 'Selamat Datang Kembali!' : `Bergabung ke ${classRoom.className}`,
      resumed
        ? `Progres kamu di kelas ${classRoom.classCode} dilanjutkan.`
        : `Kode kelas ${classRoom.classCode} · Kelas ${classRoom.grade}`
    );
    const startZoneId =
      classRoom.grade === 7
        ? 'zona-1'
        : classRoom.grade === 8
        ? 'zona-5'
        : 'zona-9';
    setTimeout(() => {
      engineRef.current?.teleportToZone(startZoneId);
    }, 80);
  };

  const handleSelectZoneIn3D = useCallback((zoneId: string) => {
    engineRef.current?.teleportToZone(zoneId);
    setActiveModal({ type: 'zone', zoneId });
  }, []);

  const isTeacherUser = isTeacherAuthUser(authUser);
  const nearZone = nearZoneId ? getZoneById(nearZoneId) ?? null : null;
  const activeZone =
    activeModal.type === 'zone'
      ? getZoneById(activeModal.zoneId) ?? null
      : null;

  const showTouch =
    profile?.showTouchControls === 'always'
      ? true
      : profile?.showTouchControls === 'off'
      ? false
      : isTouchDevice;

  const certificateProfile =
    profile ||
    (certificateState
      ? createDefaultProfile(
          certificateState.studentName,
          certificateState.zone.grade,
          'INFOVERSE'
        )
      : null);

  return (
    <div className="relative w-full h-full overflow-hidden bg-sky-100">
      {/* 3D Adventure World */}
      <WorldCanvas
        zones={ALL_ZONES}
        unlockedZones={profile?.unlockedZones ?? ['zona-1']}
        completedZones={completedZoneIds}
        joystickVector={joystickVector}
        engineRef={engineRef}
        onNearZoneChange={setNearZoneId}
        onSelectZoneIn3D={handleSelectZoneIn3D}
      />

      {/* Reward / Level Up Toast */}
      <RewardToast notification={rewardToast} />

      {/* Main HUD when profile is active */}
      {profile && (
        <GameHUD
          profile={profile}
          isTeacherUser={isTeacherUser}
          nearZone={nearZone}
          isNearZoneUnlocked={
            nearZone ? profile.unlockedZones.includes(nearZone.id) : false
          }
          showTouchControls={showTouch}
          onJoystickMove={setJoystickVector}
          onJump={() => engineRef.current?.triggerJump()}
          onInteract={(zId) => setActiveModal({ type: 'zone', zoneId: zId })}
          onOpenMap={() => setActiveModal({ type: 'map' })}
          onOpenInventory={() => setActiveModal({ type: 'inventory' })}
          onOpenLeaderboard={() => setActiveModal({ type: 'leaderboard' })}
          onOpenTeacher={() => {
            if (profile.mode === 'class' && !isTeacherUser) return;
            setActiveModal({ type: 'teacher' });
          }}
          onOpenSettings={() => setActiveModal({ type: 'settings' })}
        />
      )}

      {/* First-visit Onboarding (disembunyikan sementara jika Guru sedang membuka Dasbor Guru) */}
      {!profile && activeModal.type !== 'teacher' && (
        <OnboardingModal
          authUser={authUser}
          onStartSolo={handleStartSolo}
          onJoinClassSuccess={handleJoinClassSuccess}
          onOpenTeacherDashboard={() => setActiveModal({ type: 'teacher' })}
        />
      )}

      {/* Zone Mission Hub Modal */}
      {profile && activeZone && (
        <ZoneHubModal
          zone={activeZone}
          profile={profile}
          isUnlocked={profile.unlockedZones.includes(activeZone.id)}
          onClose={() => setActiveModal({ type: 'none' })}
          onQuizComplete={(zoneId, scorePercent, xpEarned, coinsEarned) => {
            applyRewards(xpEarned, coinsEarned, (prev) => {
              const oldZp = prev.zoneProgress[zoneId] || {
                quizCompleted: false,
                quizBestScore: 0,
                miniGameCompleted: false,
                bossCompleted: false,
                bossBestScore: 0,
              };
              return {
                zoneProgress: {
                  ...prev.zoneProgress,
                  [zoneId]: {
                    ...oldZp,
                    quizCompleted: true,
                    quizBestScore: Math.max(oldZp.quizBestScore, scorePercent),
                  },
                },
              };
            });
          }}
          onMiniGameComplete={(zoneId, passed, xpEarned) => {
            applyRewards(xpEarned, passed ? 25 : 10, (prev) => {
              const oldZp = prev.zoneProgress[zoneId] || {
                quizCompleted: false,
                quizBestScore: 0,
                miniGameCompleted: false,
                bossCompleted: false,
                bossBestScore: 0,
              };
              return {
                zoneProgress: {
                  ...prev.zoneProgress,
                  [zoneId]: {
                    ...oldZp,
                    miniGameCompleted: oldZp.miniGameCompleted || passed,
                  },
                },
              };
            });
          }}
          onBossComplete={(zone, scorePercent, xpEarned, coinsEarned) => {
            const passed = scorePercent >= 60;
            applyRewards(xpEarned, coinsEarned, (prev) => {
              const oldZp = prev.zoneProgress[zone.id] || {
                quizCompleted: false,
                quizBestScore: 0,
                miniGameCompleted: false,
                bossCompleted: false,
                bossBestScore: 0,
              };
              const nextBadges =
                passed && !prev.badges.includes(zone.boss.badgeId)
                  ? [...prev.badges, zone.boss.badgeId]
                  : prev.badges;
              const nextUnlocked = passed
                ? unlockNextPopulatedZone(prev.unlockedZones, zone.id)
                : prev.unlockedZones;

              return {
                badges: nextBadges,
                unlockedZones: nextUnlocked,
                zoneProgress: {
                  ...prev.zoneProgress,
                  [zone.id]: {
                    ...oldZp,
                    bossCompleted: oldZp.bossCompleted || passed,
                    bossBestScore: Math.max(oldZp.bossBestScore, scorePercent),
                    completedAt: passed
                      ? new Date().toISOString()
                      : oldZp.completedAt,
                  },
                },
              };
            });
          }}
          onOpenCertificate={(zone) =>
            setCertificateState({ studentName: profile.name, zone })
          }
        />
      )}

      {/* World Map & 6 Mini-Game Showcase */}
      {profile && activeModal.type === 'map' && (
        <MapModal
          profile={profile}
          onClose={() => setActiveModal({ type: 'none' })}
          onTeleportToZone={(zId) => engineRef.current?.teleportToZone(zId)}
          onOpenZoneMission={(zId) =>
            setActiveModal({ type: 'zone', zoneId: zId })
          }
          onShowcaseXp={(xp) => applyRewards(xp, 20)}
        />
      )}

      {/* Inventory & Badges */}
      {profile && activeModal.type === 'inventory' && (
        <InventoryModal
          profile={profile}
          onClose={() => setActiveModal({ type: 'none' })}
          onPrintCertificate={(zone) =>
            setCertificateState({ studentName: profile.name, zone })
          }
        />
      )}

      {/* Leaderboard (Real-time Classmates in Class Mode, Local in Solo Mode) */}
      {profile && activeModal.type === 'leaderboard' && (
        <LeaderboardModal
          profile={profile}
          onClose={() => setActiveModal({ type: 'none' })}
        />
      )}

      {/* Teacher Dashboard (Protected by Google Teacher Auth) */}
      {activeModal.type === 'teacher' && (
        <TeacherDashboardModal
          authUser={authUser}
          onClose={() => setActiveModal({ type: 'none' })}
          onPrintCertificateForStudent={(studentName, zone, meta) =>
            setCertificateState({
              studentName,
              zone,
              studentGrade: meta?.grade,
              studentClassCode: meta?.classCode,
              overrideScore: meta?.score,
            })
          }
        />
      )}

      {/* Settings */}
      {profile && activeModal.type === 'settings' && (
        <SettingsModal
          profile={profile}
          onClose={() => setActiveModal({ type: 'none' })}
          onUpdateProfile={(next) => setProfile(next)}
          onResetAll={() => {
            firestoreProgressRepo.clearProfile();
            setProfile(null);
            setActiveModal({ type: 'none' });
          }}
        />
      )}

      {/* Printable / PDF Certificate */}
      {certificateState && certificateProfile && (
        <CertificatePrintModal
          studentName={certificateState.studentName}
          profile={certificateProfile}
          zone={certificateState.zone}
          studentGrade={certificateState.studentGrade}
          studentClassCode={certificateState.studentClassCode}
          overrideScore={certificateState.overrideScore}
          onClose={() => setCertificateState(null)}
        />
      )}
    </div>
  );
}
