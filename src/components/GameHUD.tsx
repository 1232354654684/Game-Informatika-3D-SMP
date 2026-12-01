import {
  Award,
  Coins,
  GraduationCap,
  Map as MapIcon,
  Settings,
  Trophy,
} from 'lucide-react';
import { calculateLevelFromXP } from '../services/storage';
import type { PlayerProfile, ZoneData } from '../types/game';
import { VirtualJoystick } from './VirtualJoystick';

interface GameHUDProps {
  profile: PlayerProfile;
  isTeacherUser: boolean;
  nearZone: ZoneData | null;
  isNearZoneUnlocked: boolean;
  showTouchControls: boolean;
  onJoystickMove: (vec: { x: number; y: number }) => void;
  onJump: () => void;
  onInteract: (zoneId: string) => void;
  onOpenMap: () => void;
  onOpenInventory: () => void;
  onOpenLeaderboard: () => void;
  onOpenTeacher: () => void;
  onOpenSettings: () => void;
}

export function GameHUD({
  profile,
  isTeacherUser,
  nearZone,
  isNearZoneUnlocked,
  showTouchControls,
  onJoystickMove,
  onJump,
  onInteract,
  onOpenMap,
  onOpenInventory,
  onOpenLeaderboard,
  onOpenTeacher,
  onOpenSettings,
}: GameHUDProps) {
  const lvl = calculateLevelFromXP(profile.xp);
  const canOpenTeacherButton = profile.mode !== 'class' || isTeacherUser;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar: Clean single row, high contrast, zero-pill metadata */}
      <header className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 sm:gap-4 bg-white/95 border border-slate-200 rounded-xl px-3 py-2 sm:px-4 sm:py-2.5 shadow-sm">
        {/* Player Identity & XP */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-lg text-white font-display font-bold flex items-center justify-center shrink-0 text-base tabular-nums"
            style={{ backgroundColor: profile.avatarColor || '#0284c7' }}
          >
            L{lvl.level}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-slate-900 truncate">
              <span className="truncate max-w-[130px] sm:max-w-[200px]">
                {profile.name}
              </span>
              <span className="text-slate-400 font-normal" aria-hidden="true">
                ·
              </span>
              <span className="text-xs sm:text-sm font-semibold text-sky-700 whitespace-nowrap">
                Kelas {profile.grade}
                {profile.mode === 'class' ? ` · ${profile.classCode}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <div className="w-24 sm:w-36 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-600 transition-all duration-300"
                  style={{ width: `${lvl.progressPercent}%` }}
                />
              </div>
              <span className="text-xs font-mono font-medium text-slate-600 tabular-nums whitespace-nowrap">
                {lvl.currentLevelXp}/{lvl.nextLevelXp} XP
              </span>
            </div>
          </div>
        </div>

        {/* Coins & Navigation Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 font-mono text-xs sm:text-sm font-semibold tabular-nums mr-1"
            title="Koin Informatika"
          >
            <Coins className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{profile.coins}</span>
          </div>

          <button
            type="button"
            onClick={onOpenMap}
            className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
            <span>Peta</span>
          </button>

          <button
            type="button"
            onClick={onOpenInventory}
            className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="Lencana & Sertifikat"
          >
            <Award className="w-4 h-4 text-emerald-600" />
            <span className="hidden md:inline">Inventori</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title="Papan Peringkat"
          >
            <Trophy className="w-4 h-4 text-amber-600" />
            <span className="hidden lg:inline">Peringkat</span>
          </button>

          {canOpenTeacherButton && (
            <button
              type="button"
              onClick={onOpenTeacher}
              className="min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              title="Dasbor Guru"
            >
              <GraduationCap className="w-4 h-4" />
              <span className="hidden sm:inline">Guru</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[40px] w-10 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            aria-label="Pengaturan"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Bottom Area: Contextual Zone Interaction + Mobile Controls */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-left: Virtual Joystick (Mobile or Always-On) */}
        <div className="pointer-events-auto">
          {showTouchControls ? (
            <VirtualJoystick onMove={onJoystickMove} />
          ) : (
            <div className="hidden sm:block bg-white/90 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-600 shadow-sm">
              <span className="font-semibold text-slate-900">WASD / Panah</span>{' '}
              Gerak · <span className="font-semibold text-slate-900">Spasi</span>{' '}
              Lompat · <span className="font-semibold text-slate-900">Seret</span>{' '}
              Putar Kamera
            </div>
          )}
        </div>

        {/* Bottom-center: Proximity Prompt when near NPC / Building */}
        <div className="pointer-events-auto flex-1 flex justify-center">
          {nearZone && (
            <div className="bg-white border-2 border-slate-900 rounded-xl px-4 py-2.5 shadow-lg flex flex-col sm:flex-row items-center gap-2 sm:gap-4 max-w-md">
              <div className="text-center sm:text-left">
                <div className="text-xs font-semibold text-slate-500">
                  {nearZone.npc.name} · Zona {nearZone.number} (Kelas{' '}
                  {nearZone.grade})
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-900">
                  {nearZone.name}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onInteract(nearZone.id)}
                className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-bold text-white whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  isNearZoneUnlocked
                    ? 'bg-sky-600 hover:bg-sky-700'
                    : 'bg-slate-600 hover:bg-slate-700'
                }`}
              >
                {isNearZoneUnlocked
                  ? 'Buka Misi [E]'
                  : 'Lihat Info Zona [E]'}
              </button>
            </div>
          )}
        </div>

        {/* Bottom-right: Touch Jump / Action button on mobile */}
        <div className="pointer-events-auto">
          {showTouchControls && (
            <div className="flex flex-col gap-2 items-end">
              {nearZone && (
                <button
                  type="button"
                  onClick={() => onInteract(nearZone.id)}
                  className="w-16 h-16 rounded-full bg-emerald-600 active:bg-emerald-700 text-white font-bold text-xs shadow-lg border-2 border-white flex items-center justify-center"
                >
                  Misi
                </button>
              )}
              <button
                type="button"
                onClick={onJump}
                className="w-16 h-16 rounded-full bg-amber-500 active:bg-amber-600 text-slate-950 font-bold text-xs shadow-lg border-2 border-white flex items-center justify-center"
              >
                Lompat
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
