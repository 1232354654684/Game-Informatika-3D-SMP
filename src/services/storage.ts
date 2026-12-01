import { ALL_ZONES } from '../data/zonesRegistry';
import type {
  GradeLevel,
  LeaderboardEntry,
  PlayerProfile,
  QuestionAttemptStat,
  TeacherStudentRow,
} from '../types/game';

const PROFILE_KEY = 'infoverse_smp_profile_v1';
const QUESTION_STATS_KEY = 'infoverse_smp_qstats_v1';

export function calculateLevelFromXP(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
} {
  // Setiap level butuh 250 XP + 50*(level-1) agar terasa progresif namun ringan
  let level = 1;
  let remaining = Math.max(0, xp);
  let needed = 250;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = 250 + (level - 1) * 50;
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

export function getInitialUnlockedZones(grade: GradeLevel): string[] {
  // Buka zona awal sesuai kelas yang dipilih siswa (Zona 1 untuk K7, Zona 5 untuk K8, Zona 9 untuk K9)
  // Plus zona-1 selalu terbuka sebagai gerbang pengenalan jika siswa ingin eksplorasi.
  if (grade === 7) return ['zona-1'];
  if (grade === 8) return ['zona-1', 'zona-5'];
  return ['zona-1', 'zona-5', 'zona-9'];
}

export function createDefaultProfile(
  name: string,
  grade: GradeLevel,
  classCode: string,
  options?: {
    id?: string;
    mode?: 'solo' | 'class';
    avatarColor?: string;
  }
): PlayerProfile {
  return {
    id: options?.id || `student-${Date.now().toString(36)}`,
    name: name.trim().slice(0, 32) || 'Petualang Informatika',
    grade,
    classCode: classCode.trim().toUpperCase() || 'SMP-MERDEKA',
    mode: options?.mode ?? 'solo',
    avatarColor: options?.avatarColor ?? '#0ea5e9',
    xp: 0,
    level: 1,
    coins: 50,
    badges: [],
    unlockedZones: getInitialUnlockedZones(grade),
    zoneProgress: {},
    soundEnabled: true,
    showTouchControls: 'auto',
    createdAt: new Date().toISOString(),
  };
}

/**
 * Antarmuka repositori progres.
 * Dirancang modular agar mudah diganti dengan implementasi Firebase Firestore di masa depan
 * tanpa mengubah komponen UI maupun logika game.
 */
export interface IProgressRepository {
  loadProfile(): PlayerProfile | null;
  saveProfile(profile: PlayerProfile): void;
  clearProfile(): void;
  recordQuestionAttempt(
    questionId: string,
    zoneId: string,
    prompt: string,
    isCorrect: boolean
  ): void;
  getQuestionStats(): QuestionAttemptStat[];
  getLeaderboard(currentProfile: PlayerProfile | null): LeaderboardEntry[];
  getTeacherStudents(currentProfile: PlayerProfile | null): TeacherStudentRow[];
}

const SAMPLE_QUESTION_STATS: QuestionAttemptStat[] = [
  {
    questionId: 'z1-q8',
    zoneId: 'zona-1',
    prompt: 'Jika sebuah robot pembersih lantai diprogram: (1) Maju sampai menyentuh dinding...',
    attempts: 32,
    wrongCount: 15,
  },
  {
    questionId: 'z9-q5',
    zoneId: 'zona-9',
    prompt: "Menggunakan Caesar Cipher dengan pergeseran +2 huruf ke kanan, kata 'AMAN' berubah menjadi...",
    attempts: 28,
    wrongCount: 12,
  },
  {
    questionId: 'z5-q7',
    zoneId: 'zona-5',
    prompt: 'Fungsi =IF(B2>=75, "Tuntas", "Remedial") dimasukkan pada sel C2...',
    attempts: 30,
    wrongCount: 11,
  },
  {
    questionId: 'z5-b1',
    zoneId: 'zona-5',
    prompt: 'Sel D1 berisi 10, D2 berisi teks "Absen", D3 berisi 20, D4 kosong. Hasil =COUNT(D1:D4)...',
    attempts: 22,
    wrongCount: 9,
  },
  {
    questionId: 'z9-q8',
    zoneId: 'zona-9',
    prompt: "Jika kamu menerima file lampiran 'Nilai_Rapor.pdf.exe' dari pengirim tak dikenal...",
    attempts: 26,
    wrongCount: 7,
  },
];

const SAMPLE_STUDENTS: TeacherStudentRow[] = [
  {
    id: 'sample-1',
    name: 'Nadia Putri',
    grade: 7,
    classCode: '7A-INDO',
    xp: 640,
    level: 3,
    completedZonesCount: 2,
    averageScore: 92,
    zoneScores: { 'zona-1': 95, 'zona-5': 89 },
  },
  {
    id: 'sample-2',
    name: 'Dimas Pratama',
    grade: 8,
    classCode: '8B-INDO',
    xp: 520,
    level: 2,
    completedZonesCount: 1,
    averageScore: 85,
    zoneScores: { 'zona-5': 85 },
  },
  {
    id: 'sample-3',
    name: 'Siti Aisyah',
    grade: 9,
    classCode: '9C-INDO',
    xp: 890,
    level: 4,
    completedZonesCount: 3,
    averageScore: 94,
    zoneScores: { 'zona-1': 90, 'zona-5': 95, 'zona-9': 97 },
  },
  {
    id: 'sample-4',
    name: 'Bagas Kurniawan',
    grade: 7,
    classCode: '7A-INDO',
    xp: 310,
    level: 2,
    completedZonesCount: 1,
    averageScore: 76,
    zoneScores: { 'zona-1': 76 },
  },
];

type ClassAttemptHook = (
  classCode: string,
  questionId: string,
  zoneId: string,
  prompt: string,
  isCorrect: boolean
) => void;

let classAttemptHook: ClassAttemptHook | null = null;

export function registerClassAttemptHook(hook: ClassAttemptHook | null): void {
  classAttemptHook = hook;
}

class LocalStorageProgressRepository implements IProgressRepository {
  loadProfile(): PlayerProfile | null {
    try {
      const raw = localStorage.getItem(PROFILE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as PlayerProfile;
    } catch {
      return null;
    }
  }

  saveProfile(profile: PlayerProfile): void {
    try {
      const lvl = calculateLevelFromXP(profile.xp);
      const updated = { ...profile, level: lvl.level };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }

  clearProfile(): void {
    try {
      localStorage.removeItem(PROFILE_KEY);
    } catch {
      // noop
    }
  }

  recordQuestionAttempt(
    questionId: string,
    zoneId: string,
    prompt: string,
    isCorrect: boolean
  ): void {
    const active = this.loadProfile();
    if (active?.mode === 'class' && active.classCode && classAttemptHook) {
      classAttemptHook(active.classCode, questionId, zoneId, prompt, isCorrect);
    }

    try {
      const current = this.getQuestionStats();
      const idx = current.findIndex((item) => item.questionId === questionId);
      if (idx >= 0) {
        current[idx] = {
          ...current[idx],
          attempts: current[idx].attempts + 1,
          wrongCount: current[idx].wrongCount + (isCorrect ? 0 : 1),
        };
      } else {
        current.push({
          questionId,
          zoneId,
          prompt,
          attempts: 1,
          wrongCount: isCorrect ? 0 : 1,
        });
      }
      localStorage.setItem(QUESTION_STATS_KEY, JSON.stringify(current));
    } catch {
      // noop
    }
  }

  getQuestionStats(): QuestionAttemptStat[] {
    try {
      const raw = localStorage.getItem(QUESTION_STATS_KEY);
      if (!raw) {
        localStorage.setItem(QUESTION_STATS_KEY, JSON.stringify(SAMPLE_QUESTION_STATS));
        return [...SAMPLE_QUESTION_STATS];
      }
      return JSON.parse(raw) as QuestionAttemptStat[];
    } catch {
      return [...SAMPLE_QUESTION_STATS];
    }
  }

  getLeaderboard(currentProfile: PlayerProfile | null): LeaderboardEntry[] {
    const entries: LeaderboardEntry[] = SAMPLE_STUDENTS.map((s) => ({
      id: s.id,
      name: s.name,
      grade: s.grade,
      xp: s.xp,
      level: s.level,
      badgesCount: s.completedZonesCount,
    }));

    if (currentProfile) {
      entries.push({
        id: currentProfile.id,
        name: currentProfile.name,
        grade: currentProfile.grade,
        xp: currentProfile.xp,
        level: calculateLevelFromXP(currentProfile.xp).level,
        badgesCount: currentProfile.badges.length,
        isCurrentUser: true,
      });
    }

    return entries.sort((a, b) => b.xp - a.xp);
  }

  getTeacherStudents(currentProfile: PlayerProfile | null): TeacherStudentRow[] {
    const rows = [...SAMPLE_STUDENTS];
    if (currentProfile) {
      const zoneScores: Record<string, number> = {};
      let sum = 0;
      let count = 0;
      let completedCount = 0;

      for (const [zId, zp] of Object.entries(currentProfile.zoneProgress)) {
        if (zp.quizBestScore > 0) {
          zoneScores[zId] = zp.quizBestScore;
          sum += zp.quizBestScore;
          count += 1;
        }
        if (zp.bossCompleted) {
          completedCount += 1;
        }
      }

      rows.unshift({
        id: currentProfile.id,
        name: `${currentProfile.name} (Aktif)`,
        grade: currentProfile.grade,
        classCode: currentProfile.classCode,
        xp: currentProfile.xp,
        level: calculateLevelFromXP(currentProfile.xp).level,
        completedZonesCount: completedCount,
        averageScore: count > 0 ? Math.round(sum / count) : 0,
        zoneScores,
      });
    }
    return rows;
  }
}

export const progressRepo: IProgressRepository = new LocalStorageProgressRepository();

export function unlockNextPopulatedZone(
  currentUnlocked: string[],
  completedZoneId: string
): string[] {
  const nextSet = new Set(currentUnlocked);
  const idx = ALL_ZONES.findIndex((z) => z.id === completedZoneId);
  if (idx >= 0 && idx + 1 < ALL_ZONES.length) {
    nextSet.add(ALL_ZONES[idx + 1].id);
  }
  // Juga buka zona terisi berikutnya agar siswa bisa terus bermain lintas kelas jika ingin
  const nextPopulated = ALL_ZONES.find(
    (z, i) => i > idx && z.isPopulated && !nextSet.has(z.id)
  );
  if (nextPopulated) {
    nextSet.add(nextPopulated.id);
  }
  return Array.from(nextSet);
}

export function exportTeacherReportCSV(
  students: TeacherStudentRow[],
  questionStats: QuestionAttemptStat[]
): void {
  const lines: string[] = [];
  lines.push('LAPORAN HASIL BELAJAR INFOVERSE SMP');
  lines.push('Nama Siswa,Kelas,Kode Kelas,Level,Total XP,Zona Tuntas,Rata-Rata Nilai');

  for (const s of students) {
    const safeName = `"${s.name.replace(/"/g, '""')}"`;
    lines.push(
      `${safeName},Kelas ${s.grade},${s.classCode},${s.level},${s.xp},${s.completedZonesCount},${s.averageScore}`
    );
  }

  lines.push('');
  lines.push('DAFTAR SOAL TERSULIT');
  lines.push('ID Soal,Zona,Pertanyaan,Total Percobaan,Jumlah Salah,Persentase Salah (%)');
  const sortedStats = [...questionStats].sort(
    (a, b) => b.wrongCount / Math.max(1, b.attempts) - a.wrongCount / Math.max(1, a.attempts)
  );
  for (const q of sortedStats) {
    const pct = Math.round((q.wrongCount / Math.max(1, q.attempts)) * 100);
    const safePrompt = `"${q.prompt.replace(/"/g, '""')}"`;
    lines.push(`${q.questionId},${q.zoneId},${safePrompt},${q.attempts},${q.wrongCount},${pct}`);
  }

  // UTF-8 BOM agar terbaca rapi di Microsoft Excel Indonesia
  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute(
    'download',
    `laporan-infoverse-smp-${new Date().toISOString().slice(0, 10)}.csv`
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
