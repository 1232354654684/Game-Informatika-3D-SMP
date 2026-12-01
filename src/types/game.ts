export type GradeLevel = 7 | 8 | 9;

export type CognitiveLevel = 'mengingat' | 'memahami' | 'menerapkan';

export type DifficultyLevel = 1 | 2 | 3;

export type MiniGameType =
  | 'susun-algoritma'
  | 'jatuh-bangun'
  | 'lari-kilat'
  | 'debug-bug'
  | 'jodohkan-istilah'
  | 'robot-grid';

export type BuildingStyle =
  | 'gear-tower'
  | 'digital-island'
  | 'factory-hall'
  | 'signal-spire'
  | 'data-lab'
  | 'logic-gate'
  | 'code-studio'
  | 'civic-plaza'
  | 'cyber-fortress'
  | 'ai-dome'
  | 'arena-colosseum'
  | 'project-hub';

export interface Question {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  cognitive: CognitiveLevel;
  difficulty: DifficultyLevel;
  hint: string;
}

export interface SusunAlgoritmaData {
  type: 'susun-algoritma';
  title: string;
  instruction: string;
  correctSteps: string[];
  xpReward: number;
}

export interface JatuhBangunRound {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface JatuhBangunData {
  type: 'jatuh-bangun';
  title: string;
  instruction: string;
  rounds: JatuhBangunRound[];
  xpReward: number;
}

export interface LariKilatRound {
  prompt: string;
  lanes: [string, string, string];
  correctLane: 0 | 1 | 2;
  explanation: string;
}

export interface LariKilatData {
  type: 'lari-kilat';
  title: string;
  instruction: string;
  rounds: LariKilatRound[];
  xpReward: number;
}

export interface DebugBugRound {
  title: string;
  codeLines: string[];
  bugLineIndex: number;
  fixOptions: string[];
  correctFixIndex: number;
  explanation: string;
}

export interface DebugBugData {
  type: 'debug-bug';
  title: string;
  instruction: string;
  rounds: DebugBugRound[];
  xpReward: number;
}

export interface JodohkanPair {
  id: string;
  term: string;
  definition: string;
}

export interface JodohkanIstilahData {
  type: 'jodohkan-istilah';
  title: string;
  instruction: string;
  pairs: JodohkanPair[];
  xpReward: number;
}

export interface RobotGridData {
  type: 'robot-grid';
  title: string;
  instruction: string;
  gridSize: number;
  start: { x: number; y: number; dir: 'N' | 'E' | 'S' | 'W' };
  goal: { x: number; y: number };
  obstacles: Array<{ x: number; y: number }>;
  maxCommands: number;
  xpReward: number;
}

export type MiniGameConfig =
  | SusunAlgoritmaData
  | JatuhBangunData
  | LariKilatData
  | DebugBugData
  | JodohkanIstilahData
  | RobotGridData;

export interface BossChallenge {
  title: string;
  bossName: string;
  description: string;
  timeLimitSeconds: number;
  badgeId: string;
  badgeName: string;
  xpReward: number;
  coinReward: number;
  questions: Question[];
}

export interface MateriSection {
  id: string;
  title: string;
  text: string;
  bullets?: string[];
  illustrationId?: string;
  illustrationCaption?: string;
}

export interface ZoneNPC {
  name: string;
  role: string;
  avatarColor: string;
  greeting: string;
  guideSummary: string;
  keyPoints: string[];
  materi?: MateriSection[];
}

export interface ZonePosition3D {
  x: number;
  z: number;
}

export interface ZoneData {
  id: string;
  number: number;
  grade: GradeLevel;
  name: string;
  subtitle: string;
  topics: string[];
  accentHex: string;
  buildingStyle: BuildingStyle;
  position: ZonePosition3D;
  isPopulated: boolean;
  npc: ZoneNPC;
  questions: Question[];
  miniGame: MiniGameConfig;
  boss: BossChallenge;
}

export interface ZoneProgress {
  quizCompleted: boolean;
  quizBestScore: number;
  miniGameCompleted: boolean;
  bossCompleted: boolean;
  bossBestScore: number;
  completedAt?: string;
}

export interface QuestionAttemptStat {
  questionId: string;
  zoneId: string;
  prompt: string;
  attempts: number;
  wrongCount: number;
}

export type PlayMode = 'solo' | 'class';

export type ClassStatus = 'open' | 'closed';

export interface ClassRoom {
  classCode: string;
  teacherUid: string;
  className: string;
  grade: GradeLevel;
  status: ClassStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface PlayerProfile {
  id: string;
  name: string;
  grade: GradeLevel;
  classCode: string;
  mode?: PlayMode;
  avatarColor?: string;
  xp: number;
  level: number;
  coins: number;
  badges: string[];
  unlockedZones: string[];
  zoneProgress: Record<string, ZoneProgress>;
  soundEnabled: boolean;
  showTouchControls: 'auto' | 'always' | 'off';
  createdAt: string;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  grade: GradeLevel;
  xp: number;
  level: number;
  badgesCount: number;
  avatarColor?: string;
  isCurrentUser?: boolean;
}

export interface TeacherStudentRow {
  id: string;
  name: string;
  grade: GradeLevel;
  classCode: string;
  xp: number;
  level: number;
  completedZonesCount: number;
  averageScore: number;
  zoneScores: Record<string, number>;
  lastSeen?: string;
}
