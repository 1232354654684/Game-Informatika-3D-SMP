import { useEffect, useRef, useState } from 'react';
import type { ZoneData } from '../types/game';
import { WorldEngine } from '../three/WorldEngine';
import { soundEngine } from '../utils/sound';

interface WorldCanvasProps {
  zones: ZoneData[];
  unlockedZones: string[];
  completedZones: string[];
  joystickVector: { x: number; y: number };
  engineRef: React.MutableRefObject<WorldEngine | null>;
  onNearZoneChange: (zoneId: string | null) => void;
  onSelectZoneIn3D: (zoneId: string) => void;
}

export function WorldCanvas({
  zones,
  unlockedZones,
  completedZones,
  joystickVector,
  engineRef,
  onNearZoneChange,
  onSelectZoneIn3D,
}: WorldCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState(false);

  const callbacksRef = useRef({ onNearZoneChange, onSelectZoneIn3D });
  callbacksRef.current = { onNearZoneChange, onSelectZoneIn3D };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: WorldEngine | null = null;
    try {
      engine = new WorldEngine(container, zones, {
        onNearZoneChange: (zId) => callbacksRef.current.onNearZoneChange(zId),
        onSelectZoneIn3D: (zId) => callbacksRef.current.onSelectZoneIn3D(zId),
        onJumpTriggered: () => soundEngine.playJump(),
      });
      engineRef.current = engine;
    } catch {
      setWebglError(true);
    }

    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [zones, engineRef]);

  useEffect(() => {
    engineRef.current?.syncProgression(unlockedZones, completedZones);
  }, [unlockedZones, completedZones, engineRef]);

  useEffect(() => {
    engineRef.current?.setJoystickVector(joystickVector.x, joystickVector.y);
  }, [joystickVector, engineRef]);

  if (webglError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-sky-100 p-6 text-center">
        <div className="max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-2">
            Mode Peta 2D Aktif
          </h2>
          <p className="text-sm text-slate-600">
            Perangkat tidak mendukung WebGL 3D. Kamu tetap bisa menjelajah semua zona dan mengerjakan misi melalui tombol Peta di bagian atas.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="w-full h-full touch-none select-none cursor-grab active:cursor-grabbing"
      aria-label="Dunia 3D InfoVerse SMP"
    />
  );
}
