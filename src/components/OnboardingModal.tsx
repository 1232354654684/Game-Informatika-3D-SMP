import { useState } from 'react';
import { Compass, ShieldCheck, Sparkles } from 'lucide-react';
import type { GradeLevel } from '../types/game';

interface OnboardingModalProps {
  onStart: (name: string, grade: GradeLevel, classCode: string) => void;
}

export function OnboardingModal({ onStart }: OnboardingModalProps) {
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<GradeLevel>(7);
  const [classCode, setClassCode] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStart(name || 'Petualang SMP', grade, classCode || 'SMP-MERDEKA');
  };

  return (
    <div className="fixed inset-0 z-40 bg-sky-950/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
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

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label
              htmlFor="student-name"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Nama Panggilan Kamu
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Raka Pratama"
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
                    <div className="text-xs text-slate-500">{zonePreview}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="class-code"
              className="block text-sm font-semibold text-slate-800 mb-1.5"
            >
              Kode Kelas Guru (Opsional)
            </label>
            <input
              id="class-code"
              type="text"
              value={classCode}
              onChange={(e) => setClassCode(e.target.value)}
              placeholder="Contoh: 7A-INDO (kosongkan jika belajar mandiri)"
              maxLength={16}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 text-sm font-mono uppercase focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex items-start gap-2.5 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              Progres belajarmu (XP, koin, dan lencana) otomatis tersimpan di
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
      </div>
    </div>
  );
}
