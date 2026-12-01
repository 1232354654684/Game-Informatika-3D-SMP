import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  ensureStudentAnonymousAuth,
  handleFirestoreError,
} from '../firebase';
import type {
  ClassRoom,
  ClassStatus,
  GradeLevel,
  LeaderboardEntry,
  PlayerProfile,
  QuestionAttemptStat,
  TeacherStudentRow,
  ZoneProgress,
} from '../types/game';
import {
  calculateLevelFromXP,
  createDefaultProfile,
  getInitialUnlockedZones,
  progressRepo,
  registerClassAttemptHook,
  type IProgressRepository,
} from './storage';

// Tanpa karakter yang mirip: O, 0, I, 1, L
export const CLASS_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CLASS_CODE_REGEX = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/;

const AVATAR_PALETTE = [
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
  '#f97316',
];

export function sanitizeClassCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidClassCode(code: string): boolean {
  return CLASS_CODE_REGEX.test(code);
}

export function generateRandomClassCode(): string {
  let result = '';
  for (let i = 0; i < 6; i += 1) {
    const idx = Math.floor(Math.random() * CLASS_CODE_ALPHABET.length);
    result += CLASS_CODE_ALPHABET[idx];
  }
  return result;
}

async function generateUniqueClassCode(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateRandomClassCode();
    const path = `classes/${candidate}`;
    try {
      const snap = await getDoc(doc(db, 'classes', candidate));
      if (!snap.exists()) {
        return candidate;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
  throw new Error('Gagal membuat kode kelas unik. Silakan coba lagi.');
}

function timestampToIso(value: unknown): string | undefined {
  if (!value) return undefined;
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof (value as { toDate: () => Date }).toDate === 'function'
  ) {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof value === 'string') {
    return value;
  }
  return undefined;
}

export function formatLastSeenId(iso?: string): string {
  if (!iso) return 'Belum tercatat';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Belum tercatat';
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Baru saja';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function sanitizeZoneProgress(
  zoneProgress: Record<string, ZoneProgress>
): Record<string, ZoneProgress> {
  const clean: Record<string, ZoneProgress> = {};
  const entries = Object.entries(zoneProgress).slice(0, 12);
  for (const [zoneId, zp] of entries) {
    const entry: ZoneProgress = {
      quizCompleted: Boolean(zp.quizCompleted),
      quizBestScore: Math.min(100, Math.max(0, Math.round(zp.quizBestScore || 0))),
      miniGameCompleted: Boolean(zp.miniGameCompleted),
      bossCompleted: Boolean(zp.bossCompleted),
      bossBestScore: Math.min(100, Math.max(0, Math.round(zp.bossBestScore || 0))),
    };
    if (zp.completedAt) {
      entry.completedAt = String(zp.completedAt);
    }
    clean[zoneId] = entry;
  }
  return clean;
}

function computeMemberMetrics(profile: PlayerProfile) {
  const zoneScores: Record<string, number> = {};
  let sum = 0;
  let count = 0;
  let completedZonesCount = 0;

  for (const [zId, zp] of Object.entries(profile.zoneProgress)) {
    if (zp.quizBestScore > 0) {
      zoneScores[zId] = Math.min(100, Math.max(0, Math.round(zp.quizBestScore)));
      sum += zoneScores[zId];
      count += 1;
    }
    if (zp.bossCompleted) {
      completedZonesCount += 1;
    }
  }

  const badges = profile.badges.slice(0, 24);
  const unlockedZones =
    profile.unlockedZones.length > 0
      ? profile.unlockedZones.slice(0, 24)
      : getInitialUnlockedZones(profile.grade);

  const safeXp = Math.min(100000, Math.max(0, Math.round(profile.xp)));
  const safeLevel = Math.min(
    100,
    Math.max(1, Math.round(calculateLevelFromXP(safeXp).level))
  );

  return {
    uid: profile.id,
    name: profile.name.trim().slice(0, 32) || 'Siswa',
    grade: profile.grade,
    xp: safeXp,
    level: safeLevel,
    coins: Math.min(100000, Math.max(0, Math.round(profile.coins))),
    badges,
    badgesCount: badges.length,
    completedZonesCount: Math.min(12, completedZonesCount),
    zoneScores,
    averageScore: count > 0 ? Math.min(100, Math.round(sum / count)) : 0,
    avatarColor: (profile.avatarColor || '#0ea5e9').slice(0, 16),
    unlockedZones,
    zoneProgress: sanitizeZoneProgress(profile.zoneProgress),
  };
}

export async function recordClassQuestionAttempt(
  classCode: string,
  questionId: string,
  zoneId: string,
  prompt: string,
  isCorrect: boolean
): Promise<void> {
  const cleanCode = sanitizeClassCode(classCode);
  if (!isValidClassCode(cleanCode) || !auth.currentUser) return;

  const safeQuestionId = questionId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  const safeZoneId = zoneId.slice(0, 64);
  const safePrompt = (prompt.trim() || 'Soal Informatika').slice(0, 300);
  const path = `classes/${cleanCode}/questionStats/${safeQuestionId}`;

  try {
    await setDoc(
      doc(db, 'classes', cleanCode, 'questionStats', safeQuestionId),
      {
        questionId: safeQuestionId,
        zoneId: safeZoneId,
        prompt: safePrompt,
        attempts: increment(1),
        wrongCount: increment(isCorrect ? 0 : 1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export class FirestoreProgressRepository implements IProgressRepository {
  private syncTimer: number | null = null;
  private pendingProfile: PlayerProfile | null = null;
  private lastSyncedPayloadKey = '';

  loadProfile(): PlayerProfile | null {
    return progressRepo.loadProfile();
  }

  saveProfile(profile: PlayerProfile): void {
    progressRepo.saveProfile(profile);
    if (profile.mode !== 'class' || !isValidClassCode(profile.classCode)) {
      return;
    }
    this.pendingProfile = profile;
    if (this.syncTimer !== null) {
      window.clearTimeout(this.syncTimer);
    }
    this.syncTimer = window.setTimeout(() => {
      this.syncTimer = null;
      void this.flushSync();
    }, 1500);
  }

  async flushSync(): Promise<void> {
    const target = this.pendingProfile;
    if (!target || target.mode !== 'class') return;
    const cleanCode = sanitizeClassCode(target.classCode);
    if (!isValidClassCode(cleanCode) || !auth.currentUser) return;

    const uid = auth.currentUser.uid;
    if (uid !== target.id) return;

    const payload = computeMemberMetrics(target);
    const serializedKey = JSON.stringify(payload);
    if (serializedKey === this.lastSyncedPayloadKey) {
      return;
    }

    const path = `classes/${cleanCode}/members/${uid}`;
    try {
      await updateDoc(doc(db, 'classes', cleanCode, 'members', uid), {
        ...payload,
        lastSeen: serverTimestamp(),
      });
      this.lastSyncedPayloadKey = serializedKey;
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'not-found') {
        // Dokumen anggota mungkin sudah dihapus guru atau kelas ganti kode
        return;
      }
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  clearProfile(): void {
    if (this.syncTimer !== null) {
      window.clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    this.pendingProfile = null;
    this.lastSyncedPayloadKey = '';
    progressRepo.clearProfile();
  }

  recordQuestionAttempt(
    questionId: string,
    zoneId: string,
    prompt: string,
    isCorrect: boolean
  ): void {
    progressRepo.recordQuestionAttempt(questionId, zoneId, prompt, isCorrect);
  }

  getQuestionStats(): QuestionAttemptStat[] {
    return progressRepo.getQuestionStats();
  }

  getLeaderboard(currentProfile: PlayerProfile | null): LeaderboardEntry[] {
    if (currentProfile?.mode === 'class') {
      return [
        {
          id: currentProfile.id,
          name: currentProfile.name,
          grade: currentProfile.grade,
          xp: currentProfile.xp,
          level: calculateLevelFromXP(currentProfile.xp).level,
          badgesCount: currentProfile.badges.length,
          avatarColor: currentProfile.avatarColor,
          isCurrentUser: true,
        },
      ];
    }
    return progressRepo.getLeaderboard(currentProfile);
  }

  getTeacherStudents(currentProfile: PlayerProfile | null): TeacherStudentRow[] {
    if (currentProfile?.mode === 'class') {
      return [];
    }
    return progressRepo.getTeacherStudents(currentProfile);
  }
}

export const firestoreProgressRepo = new FirestoreProgressRepository();

// Daftarkan hook agar AdaptiveQuizView otomatis mengirim statistik soal saat Mode Kelas
registerClassAttemptHook((classCode, questionId, zoneId, prompt, isCorrect) => {
  void recordClassQuestionAttempt(
    classCode,
    questionId,
    zoneId,
    prompt,
    isCorrect
  ).catch((err) => {
    console.warn('Gagal menyinkronkan statistik soal ke kelas:', err);
  });
});

export type JoinClassResult =
  | {
      ok: true;
      profile: PlayerProfile;
      classRoom: ClassRoom;
      resumed: boolean;
    }
  | {
      ok: false;
      error: string;
    };

export async function joinClassRoom(
  rawCode: string,
  rawNickname: string
): Promise<JoinClassResult> {
  const code = sanitizeClassCode(rawCode);
  const nickname = rawNickname.trim().slice(0, 32);

  if (!isValidClassCode(code)) {
    return {
      ok: false,
      error:
        'Kode kelas harus 6 karakter huruf besar & angka (tanpa huruf O, I, L atau angka 0, 1).',
    };
  }

  if (nickname.length < 2) {
    return {
      ok: false,
      error: 'Masukkan nama panggilan minimal 2 karakter.',
    };
  }

  const user = await ensureStudentAnonymousAuth();
  const classPath = `classes/${code}`;
  let classData: {
    teacherUid: string;
    className: string;
    grade: GradeLevel;
    status: ClassStatus;
  } | null = null;

  try {
    const classSnap = await getDoc(doc(db, 'classes', code));
    if (!classSnap.exists()) {
      return {
        ok: false,
        error:
          'Kode kelas tidak ditemukan. Periksa kembali 6 karakter kode dari gurumu.',
      };
    }
    classData = classSnap.data() as {
      teacherUid: string;
      className: string;
      grade: GradeLevel;
      status: ClassStatus;
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, classPath);
  }

  const memberPath = `classes/${code}/members/${user.uid}`;
  try {
    const memberSnap = await getDoc(doc(db, 'classes', code, 'members', user.uid));
    const classRoom: ClassRoom = {
      classCode: code,
      teacherUid: classData.teacherUid,
      className: classData.className,
      grade: classData.grade,
      status: classData.status,
    };

    if (memberSnap.exists()) {
      const m = memberSnap.data() as {
        name: string;
        grade: GradeLevel;
        xp: number;
        level: number;
        coins: number;
        badges: string[];
        avatarColor?: string;
        unlockedZones: string[];
        zoneProgress: Record<string, ZoneProgress>;
      };

      const restored: PlayerProfile = {
        id: user.uid,
        name: nickname || m.name,
        grade: classData.grade,
        classCode: code,
        mode: 'class',
        avatarColor: m.avatarColor || '#0ea5e9',
        xp: m.xp ?? 0,
        level: m.level ?? 1,
        coins: m.coins ?? 50,
        badges: Array.isArray(m.badges) ? m.badges : [],
        unlockedZones:
          Array.isArray(m.unlockedZones) && m.unlockedZones.length > 0
            ? m.unlockedZones
            : getInitialUnlockedZones(classData.grade),
        zoneProgress: m.zoneProgress ?? {},
        soundEnabled: true,
        showTouchControls: 'auto',
        createdAt: new Date().toISOString(),
      };

      await updateDoc(doc(db, 'classes', code, 'members', user.uid), {
        ...computeMemberMetrics(restored),
        lastSeen: serverTimestamp(),
      });

      progressRepo.saveProfile(restored);
      return { ok: true, profile: restored, classRoom, resumed: true };
    }

    if (classData.status === 'closed') {
      return {
        ok: false,
        error:
          'Pendaftaran kelas ini sedang ditutup oleh guru. Hubungi gurumu jika masih perlu bergabung.',
      };
    }

    const avatarColor =
      AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];
    const fresh = createDefaultProfile(nickname, classData.grade, code, {
      id: user.uid,
      mode: 'class',
      avatarColor,
    });

    await setDoc(doc(db, 'classes', code, 'members', user.uid), {
      ...computeMemberMetrics(fresh),
      lastSeen: serverTimestamp(),
    });

    progressRepo.saveProfile(fresh);
    return { ok: true, profile: fresh, classRoom, resumed: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, memberPath);
  }
}

export async function refreshClassProfileFromServer(
  localProfile: PlayerProfile
): Promise<{ exists: boolean; profile?: PlayerProfile; classRoom?: ClassRoom }> {
  if (localProfile.mode !== 'class') {
    return { exists: true, profile: localProfile };
  }
  const code = sanitizeClassCode(localProfile.classCode);
  if (!isValidClassCode(code) || !auth.currentUser) {
    return { exists: false };
  }
  const uid = auth.currentUser.uid;
  if (uid !== localProfile.id) {
    return { exists: false };
  }

  try {
    const classSnap = await getDoc(doc(db, 'classes', code));
    if (!classSnap.exists()) {
      return { exists: false };
    }
    const cData = classSnap.data() as {
      teacherUid: string;
      className: string;
      grade: GradeLevel;
      status: ClassStatus;
    };

    const memberSnap = await getDoc(doc(db, 'classes', code, 'members', uid));
    if (!memberSnap.exists()) {
      return { exists: false };
    }
    const m = memberSnap.data() as {
      name: string;
      xp: number;
      level: number;
      coins: number;
      badges: string[];
      avatarColor?: string;
      unlockedZones: string[];
      zoneProgress: Record<string, ZoneProgress>;
    };

    const merged: PlayerProfile = {
      ...localProfile,
      name: m.name || localProfile.name,
      grade: cData.grade,
      classCode: code,
      mode: 'class',
      avatarColor: m.avatarColor || localProfile.avatarColor || '#0ea5e9',
      xp: Math.max(localProfile.xp, m.xp ?? 0),
      level: calculateLevelFromXP(Math.max(localProfile.xp, m.xp ?? 0)).level,
      coins: Math.max(localProfile.coins, m.coins ?? 0),
      badges:
        Array.isArray(m.badges) && m.badges.length >= localProfile.badges.length
          ? m.badges
          : localProfile.badges,
      unlockedZones:
        Array.isArray(m.unlockedZones) &&
        m.unlockedZones.length >= localProfile.unlockedZones.length
          ? m.unlockedZones
          : localProfile.unlockedZones,
      zoneProgress:
        Object.keys(m.zoneProgress || {}).length >=
        Object.keys(localProfile.zoneProgress || {}).length
          ? m.zoneProgress
          : localProfile.zoneProgress,
    };

    return {
      exists: true,
      profile: merged,
      classRoom: {
        classCode: code,
        teacherUid: cData.teacherUid,
        className: cData.className,
        grade: cData.grade,
        status: cData.status,
      },
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `classes/${code}/members/${uid}`
    );
  }
}

export async function createClassRoom(
  teacherUid: string,
  className: string,
  grade: GradeLevel
): Promise<ClassRoom> {
  const cleanName = className.trim().slice(0, 60);
  if (!cleanName) {
    throw new Error('Nama kelas wajib diisi.');
  }
  const code = await generateUniqueClassCode();
  const path = `classes/${code}`;
  try {
    await setDoc(doc(db, 'classes', code), {
      teacherUid,
      className: cleanName,
      grade,
      status: 'open' as ClassStatus,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      classCode: code,
      teacherUid,
      className: cleanName,
      grade,
      status: 'open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleClassRoomStatus(
  classCode: string,
  nextStatus: ClassStatus
): Promise<void> {
  const code = sanitizeClassCode(classCode);
  const path = `classes/${code}`;
  try {
    await updateDoc(doc(db, 'classes', code), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function regenerateClassRoomCode(
  oldClass: ClassRoom
): Promise<string> {
  const oldCode = sanitizeClassCode(oldClass.classCode);
  const newCode = await generateUniqueClassCode();

  try {
    // 1. Buat dokumen kelas baru terlebih dahulu agar isClassOwner(newCode) lolos
    await setDoc(doc(db, 'classes', newCode), {
      teacherUid: oldClass.teacherUid,
      className: oldClass.className.trim().slice(0, 60),
      grade: oldClass.grade,
      status: oldClass.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // 2. Salin anggota dan statistik soal ke kode baru
    const [membersSnap, statsSnap] = await Promise.all([
      getDocs(collection(db, 'classes', oldCode, 'members')),
      getDocs(collection(db, 'classes', oldCode, 'questionStats')),
    ]);

    const batch = writeBatch(db);

    membersSnap.docs.forEach((mDoc) => {
      const data = mDoc.data();
      batch.set(doc(db, 'classes', newCode, 'members', mDoc.id), {
        ...data,
        lastSeen: serverTimestamp(),
      });
      batch.delete(mDoc.ref);
    });

    statsSnap.docs.forEach((qDoc) => {
      const data = qDoc.data();
      batch.set(doc(db, 'classes', newCode, 'questionStats', qDoc.id), {
        ...data,
        updatedAt: serverTimestamp(),
      });
      batch.delete(qDoc.ref);
    });

    batch.delete(doc(db, 'classes', oldCode));
    await batch.commit();
    return newCode;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `classes/${newCode}`);
  }
}

export async function removeClassMember(
  classCode: string,
  memberUid: string
): Promise<void> {
  const code = sanitizeClassCode(classCode);
  const path = `classes/${code}/members/${memberUid}`;
  try {
    await deleteDoc(doc(db, 'classes', code, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeTeacherClasses(
  teacherUid: string,
  onData: (classes: ClassRoom[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'classes';
  const q = query(collection(db, 'classes'), where('teacherUid', '==', teacherUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ClassRoom[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          classCode: d.id,
          teacherUid: String(data.teacherUid || teacherUid),
          className: String(data.className || d.id),
          grade: (data.grade as GradeLevel) || 7,
          status: (data.status as ClassStatus) || 'open',
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });
      list.sort((a, b) =>
        (b.createdAt || '').localeCompare(a.createdAt || '')
      );
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeClassMembers(
  classCode: string,
  onData: (students: TeacherStudentRow[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const code = sanitizeClassCode(classCode);
  const path = `classes/${code}/members`;
  return onSnapshot(
    collection(db, 'classes', code, 'members'),
    (snapshot) => {
      const rows: TeacherStudentRow[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || 'Siswa'),
          grade: (data.grade as GradeLevel) || 7,
          classCode: code,
          xp: Number(data.xp || 0),
          level: Number(data.level || 1),
          completedZonesCount: Number(data.completedZonesCount || 0),
          averageScore: Number(data.averageScore || 0),
          zoneScores: (data.zoneScores as Record<string, number>) || {},
          lastSeen: timestampToIso(data.lastSeen),
        };
      });
      rows.sort((a, b) => b.xp - a.xp);
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeClassLeaderboard(
  classCode: string,
  currentUid: string,
  onData: (entries: LeaderboardEntry[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const code = sanitizeClassCode(classCode);
  const path = `classes/${code}/members`;
  return onSnapshot(
    collection(db, 'classes', code, 'members'),
    (snapshot) => {
      const entries: LeaderboardEntry[] = snapshot.docs.map((d) => {
        const data = d.data();
        const xp = Number(data.xp || 0);
        return {
          id: d.id,
          name: String(data.name || 'Siswa'),
          grade: (data.grade as GradeLevel) || 7,
          xp,
          level: Number(data.level || calculateLevelFromXP(xp).level),
          badgesCount: Number(
            data.badgesCount ??
              (Array.isArray(data.badges) ? data.badges.length : 0)
          ),
          avatarColor: data.avatarColor ? String(data.avatarColor) : undefined,
          isCurrentUser: d.id === currentUid,
        };
      });
      entries.sort((a, b) => b.xp - a.xp);
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeClassQuestionStats(
  classCode: string,
  onData: (stats: QuestionAttemptStat[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const code = sanitizeClassCode(classCode);
  const path = `classes/${code}/questionStats`;
  return onSnapshot(
    collection(db, 'classes', code, 'questionStats'),
    (snapshot) => {
      const stats: QuestionAttemptStat[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          questionId: String(data.questionId || d.id),
          zoneId: String(data.zoneId || ''),
          prompt: String(data.prompt || ''),
          attempts: Number(data.attempts || 0),
          wrongCount: Number(data.wrongCount || 0),
        };
      });
      onData(stats);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}
