import type { MiniGameConfig, ZoneData, ZoneNPC } from '../types/game';
import kelas7Zona1 from './questions/kelas7_zona1.json';
import kelas7Zona2 from './questions/kelas7_zona2.json';
import kelas8Zona5 from './questions/kelas8_zona5.json';
import kelas9Zona9 from './questions/kelas9_zona9.json';
import miniGameShowcase from './questions/mini_game_showcase.json';

interface ZoneJsonPayload {
  id: string;
  npc: ZoneNPC;
  questions: ZoneData['questions'];
  miniGame: MiniGameConfig;
  boss: ZoneData['boss'];
}

function createEmptyZoneScaffold(
  id: string,
  number: number,
  grade: 7 | 8 | 9,
  name: string,
  subtitle: string,
  topics: string[],
  accentHex: string,
  buildingStyle: ZoneData['buildingStyle'],
  position: { x: number; z: number },
  npcName: string,
  npcRole: string
): ZoneData {
  return {
    id,
    number,
    grade,
    name,
    subtitle,
    topics,
    accentHex,
    buildingStyle,
    position,
    isPopulated: false,
    npc: {
      name: npcName,
      role: npcRole,
      avatarColor: accentHex,
      greeting: `Halo! Zona ${name} sedang disiapkan oleh Bapak/Ibu Guru.`,
      guideSummary: `Zona ini akan membahas materi: ${topics.join(', ')}. Guru dapat mengisi soal melalui file JSON di folder src/data/questions/.`,
      keyPoints: topics,
    },
    questions: [],
    miniGame: {
      type: 'susun-algoritma',
      title: `Mini-Game ${name}`,
      instruction: 'Belum diisi soal oleh guru.',
      correctSteps: [],
      xpReward: 100,
    },
    boss: {
      title: `Tantangan Bos ${name}`,
      bossName: `Penjaga ${name}`,
      description: 'Tantangan bos akan aktif setelah guru mengisi bank soal zona ini.',
      timeLimitSeconds: 90,
      badgeId: `badge-${id}`,
      badgeName: `Juara ${name}`,
      xpReward: 200,
      coinReward: 100,
      questions: [],
    },
  };
}

const z1 = kelas7Zona1 as ZoneJsonPayload;
const z2 = kelas7Zona2 as ZoneJsonPayload;
const z5 = kelas8Zona5 as ZoneJsonPayload;
const z9 = kelas9Zona9 as ZoneJsonPayload;

/**
 * Daftar lengkap 12 Zona InfoVerse SMP (Kelas 7, 8, dan 9).
 * Zona 1, 2, 5, dan 9 sudah terisi penuh dari file JSON terpisah.
 * Zona lainnya disiapkan sebagai kerangka kosong agar mudah diisi guru.
 */
export const ALL_ZONES: ZoneData[] = [
  // ======================== KELAS 7 ========================
  {
    id: 'zona-1',
    number: 1,
    grade: 7,
    name: 'Kota Berpikir Komputasional',
    subtitle: 'Zona 1 · Kelas 7',
    topics: ['Dekomposisi', 'Pengenalan Pola', 'Abstraksi', 'Algoritma'],
    accentHex: '#0284c7',
    buildingStyle: 'gear-tower',
    position: { x: -16, z: -12 },
    isPopulated: true,
    npc: z1.npc,
    questions: z1.questions,
    miniGame: z1.miniGame,
    boss: z1.boss,
  },
  {
    id: 'zona-2',
    number: 2,
    grade: 7,
    name: 'Pulau Digital',
    subtitle: 'Zona 2 · Kelas 7',
    topics: ['Literasi Digital', 'Aplikasi Perkantoran', 'Etika Bermedia'],
    accentHex: '#0ea5e9',
    buildingStyle: 'digital-island',
    position: { x: -26, z: -4 },
    isPopulated: true,
    npc: z2.npc,
    questions: z2.questions,
    miniGame: z2.miniGame,
    boss: z2.boss,
  },
  createEmptyZoneScaffold(
    'zona-3',
    3,
    7,
    'Pabrik Komputer',
    'Zona 3 · Kelas 7',
    ['Perangkat Keras', 'Perangkat Lunak', 'Sistem Operasi', 'Input-Proses-Output'],
    '#2563eb',
    'factory-hall',
    { x: -24, z: 10 },
    'Bang Tekno',
    'Kepala Pabrik Komputer'
  ),
  createEmptyZoneScaffold(
    'zona-4',
    4,
    7,
    'Menara Jaringan',
    'Zona 4 · Kelas 7',
    ['Jaringan Komputer', 'Internet & IP', 'Browser', 'Mesin Pencari'],
    '#0891b2',
    'signal-spire',
    { x: -14, z: 18 },
    'Mbak Sinyal',
    'Operator Menara Jaringan'
  ),

  // ======================== KELAS 8 ========================
  {
    id: 'zona-5',
    number: 5,
    grade: 8,
    name: 'Lab Data',
    subtitle: 'Zona 5 · Kelas 8',
    topics: ['Pengumpulan Data', 'Pengolahan Data', 'Visualisasi Grafik', 'Spreadsheet'],
    accentHex: '#059669',
    buildingStyle: 'data-lab',
    position: { x: 0, z: -22 },
    isPopulated: true,
    npc: z5.npc,
    questions: z5.questions,
    miniGame: z5.miniGame,
    boss: z5.boss,
  },
  createEmptyZoneScaffold(
    'zona-6',
    6,
    8,
    'Kota Algoritma',
    'Zona 6 · Kelas 8',
    ['Flowchart', 'Pseudocode', 'Percabangan', 'Perulangan'],
    '#10b981',
    'logic-gate',
    { x: 12, z: -22 },
    'Pak Flow',
    'Ahli Diagram Alir'
  ),
  createEmptyZoneScaffold(
    'zona-7',
    7,
    8,
    'Studio Kode',
    'Zona 7 · Kelas 8',
    ['Pemrograman Blok (Scratch)', 'Variabel', 'Fungsi'],
    '#16a34a',
    'code-studio',
    { x: 22, z: -12 },
    'Kak Blok',
    'Mentor Studio Kode'
  ),
  createEmptyZoneScaffold(
    'zona-8',
    8,
    8,
    'Kampung Digital',
    'Zona 8 · Kelas 8',
    ['Dampak Sosial Informatika', 'Anti-Hoaks', 'Privasi', 'Hak Cipta'],
    '#65a30d',
    'civic-plaza',
    { x: 26, z: 2 },
    'Bu Etika',
    'Penggerak Warga Digital'
  ),

  // ======================== KELAS 9 ========================
  {
    id: 'zona-9',
    number: 9,
    grade: 9,
    name: 'Benteng Keamanan',
    subtitle: 'Zona 9 · Kelas 9',
    topics: ['Keamanan Siber', 'Password Kuat', 'Phishing', 'Enkripsi Sederhana'],
    accentHex: '#dc2626',
    buildingStyle: 'cyber-fortress',
    position: { x: 16, z: 14 },
    isPopulated: true,
    npc: z9.npc,
    questions: z9.questions,
    miniGame: z9.miniGame,
    boss: z9.boss,
  },
  createEmptyZoneScaffold(
    'zona-10',
    10,
    9,
    'Kota AI',
    'Zona 10 · Kelas 9',
    ['Kecerdasan Buatan', 'Machine Learning Dasar', 'Etika AI'],
    '#d97706',
    'ai-dome',
    { x: 4, z: 24 },
    'Dr. Nalar',
    'Peneliti Kota AI'
  ),
  createEmptyZoneScaffold(
    'zona-11',
    11,
    9,
    'Arena Pemrograman',
    'Zona 11 · Kelas 9',
    ['Logika Lanjutan', 'Array / List', 'Debugging'],
    '#ea580c',
    'arena-colosseum',
    { x: -6, z: 24 },
    'Coach Array',
    'Pelatih Arena Kode'
  ),
  createEmptyZoneScaffold(
    'zona-12',
    12,
    9,
    'Proyek Lintas Bidang',
    'Zona 12 · Kelas 9',
    ['Studi Kasus Aplikasi Sekolah', 'Analisis Data Cuaca', 'Kolaborasi Proyek'],
    '#e11d48',
    'project-hub',
    { x: 0, z: 12 },
    'Tim Inovasi',
    'Koordinator Proyek Akhir'
  ),
];

export const MINI_GAME_SHOWCASE: {
  jatuhBangunDemo: MiniGameConfig;
  lariKilatDemo: MiniGameConfig;
  robotGridDemo: MiniGameConfig;
} = miniGameShowcase as {
  jatuhBangunDemo: MiniGameConfig;
  lariKilatDemo: MiniGameConfig;
  robotGridDemo: MiniGameConfig;
};

export function getZoneById(zoneId: string): ZoneData | undefined {
  return ALL_ZONES.find((z) => z.id === zoneId);
}
