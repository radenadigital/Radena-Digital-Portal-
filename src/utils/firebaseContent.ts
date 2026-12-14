import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  CATALOG_SECTIONS,
  HERO_IMAGE,
  type CatalogResourceItem,
  type CourseItem,
  type LessonItem,
} from '../data/catalog';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { MemberProfile } from './profile';
import { extractYouTubeId } from './url';

export interface LessonDraftInput {
  id?: string;
  title: string;
  minutes: number;
  module: string;
  youtubeUrl: string;
  paragraph1: string;
  paragraph2: string;
  exercise: string;
}

export interface CourseDraftInput {
  title: string;
  category: string;
  level: string;
  description: string;
  lessons: LessonDraftInput[];
}

export interface CatalogDraftInput {
  sectionId: string;
  subIndex: number;
  title: string;
  description: string;
  url: string;
}

const PRESET_COURSE_CATEGORY_META: Record<
  string,
  { toneKey: CourseItem['toneKey']; defaultImage: string }
> = {
  desain: {
    toneKey: 'design',
    defaultImage: '/src/assets/images/course_design_visual_1796699852049.jpg',
  },
  menulis: {
    toneKey: 'writing',
    defaultImage: '/src/assets/images/course_creative_writing_1796699851895.jpg',
  },
  produktivitas: {
    toneKey: 'productivity',
    defaultImage: '/src/assets/images/course_productive_rhythm_1796699852202.jpg',
  },
};

function getCourseVisualMeta(category: string): {
  toneKey: CourseItem['toneKey'];
  defaultImage: string;
} {
  const preset = PRESET_COURSE_CATEGORY_META[category.trim().toLowerCase()];
  if (preset) return preset;
  return {
    toneKey: 'design',
    defaultImage: HERO_IMAGE,
  };
}

function slugifyId(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const rand = Math.random().toString(36).slice(2, 8);
  return `${base || 'item'}-${rand}`;
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateCourseInput(
  input: CourseDraftInput,
  existingCourse?: CourseItem
): { error?: string; course?: CourseItem } {
  const title = input.title.trim();
  const category = input.category.trim();
  const level = input.level.trim() || 'Pemula';
  const description = input.description.trim();
  const rawLessons = Array.isArray(input.lessons) ? input.lessons : [];

  if (title.length < 3 || title.length > 120) {
    return { error: 'Judul kursus harus 3–120 karakter.' };
  }
  if (category.length < 2 || category.length > 50) {
    return { error: 'Nama kategori kursus harus 2–50 karakter.' };
  }
  if (description.length < 10 || description.length > 300) {
    return { error: 'Deskripsi kursus harus 10–300 karakter.' };
  }
  if (rawLessons.length < 1 || rawLessons.length > 50) {
    return { error: 'Tambahkan 1 hingga 50 pelajaran dalam satu kursus.' };
  }

  const existingLessonIds = new Set(existingCourse?.lessons.map((l) => l.id) ?? []);
  const lessons: LessonItem[] = [];

  for (let i = 0; i < rawLessons.length; i++) {
    const l = rawLessons[i];
    const rawId = (l?.id ?? '').trim();
    const lTitle = (l?.title ?? '').trim();
    const minutes = Number(l?.minutes);
    const moduleName = (l?.module ?? '').trim();
    const p1 = (l?.paragraph1 ?? '').trim();
    const p2 = (l?.paragraph2 ?? '').trim();
    const exercise = (l?.exercise ?? '').trim();
    const youtubeUrl = (l?.youtubeUrl ?? '').trim();

    if (
      !lTitle ||
      (!p1 && !youtubeUrl) ||
      !Number.isFinite(minutes) ||
      minutes < 1 ||
      minutes > 180
    ) {
      return {
        error: `Pelajaran ke-${i + 1} wajib diisi judul, durasi 1–180 menit, serta materi bacaan atau link YouTube.`,
      };
    }

    if (moduleName.length > 60) {
      return {
        error: `Nama kelompok/bab pada pelajaran ke-${i + 1} maksimal 60 karakter.`,
      };
    }

    if (youtubeUrl && !extractYouTubeId(youtubeUrl)) {
      return {
        error: `Link YouTube pada pelajaran ke-${i + 1} tidak valid. Gunakan tautan YouTube (youtube.com atau youtu.be).`,
      };
    }

    const paragraphs = [p1, p2].filter(Boolean);
    lessons.push({
      id: rawId && existingLessonIds.has(rawId) ? rawId : slugifyId(lTitle),
      title: lTitle,
      minutes: Math.round(minutes),
      ...(moduleName ? { module: moduleName } : {}),
      ...(youtubeUrl ? { youtubeUrl } : {}),
      paragraphs,
      exercise,
    });
  }

  const categoryMeta = getCourseVisualMeta(category);
  return {
    course: {
      id: existingCourse?.id ?? slugifyId(title),
      category,
      toneKey: existingCourse?.toneKey ?? categoryMeta.toneKey,
      image: existingCourse?.image || categoryMeta.defaultImage,
      level: ['Pemula', 'Menengah', 'Lanjutan'].includes(level) ? level : 'Pemula',
      access: 'free',
      title,
      description,
      lessons,
    },
  };
}

export function lessonItemToDraft(lesson: LessonItem): LessonDraftInput {
  return {
    id: lesson.id,
    title: lesson.title,
    minutes: lesson.minutes,
    module: lesson.module ?? '',
    youtubeUrl: lesson.youtubeUrl ?? '',
    paragraph1: lesson.paragraphs[0] ?? '',
    paragraph2: lesson.paragraphs[1] ?? '',
    exercise: lesson.exercise ?? '',
  };
}

export async function fetchFirestoreCourses(): Promise<CourseItem[]> {
  const path = 'courses';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as CourseItem;
      return {
        id: data.id || d.id,
        category: data.category || 'Umum',
        toneKey: data.toneKey || 'design',
        image: data.image || HERO_IMAGE,
        level: data.level || 'Pemula',
        access: 'free',
        title: data.title || 'Kursus',
        description: data.description || '',
        lessons: Array.isArray(data.lessons) ? data.lessons : [],
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchFirestoreCatalogItems(): Promise<CatalogResourceItem[]> {
  const path = 'catalogItems';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as CatalogResourceItem;
      return {
        id: data.id || d.id,
        index: typeof data.index === 'number' ? data.index : Date.now(),
        sectionId: data.sectionId,
        sectionIndex: data.sectionIndex,
        sectionName: data.sectionName,
        sectionCode: data.sectionCode,
        sectionColor: data.sectionColor,
        subIndex: data.subIndex,
        subName: data.subName,
        title: data.title,
        description: data.description,
        url: data.url,
        isPdf: Boolean(data.isPdf),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createFirestoreCourse(
  uid: string,
  input: CourseDraftInput
): Promise<CourseItem> {
  const validated = validateCourseInput(input);
  if (validated.error || !validated.course) {
    throw new Error(validated.error || 'Data kursus tidak valid.');
  }
  const course = validated.course;
  const path = `courses/${course.id}`;
  try {
    await setDoc(doc(db, 'courses', course.id), {
      ...course,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return course;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateFirestoreCourse(
  courseId: string,
  existingCourse: CourseItem,
  input: CourseDraftInput
): Promise<CourseItem> {
  const validated = validateCourseInput(input, existingCourse);
  if (validated.error || !validated.course) {
    throw new Error(validated.error || 'Data kursus tidak valid.');
  }
  const course = validated.course;
  const path = `courses/${courseId}`;
  try {
    await updateDoc(doc(db, 'courses', courseId), {
      category: course.category,
      toneKey: course.toneKey,
      image: course.image,
      level: course.level,
      title: course.title,
      description: course.description,
      lessons: course.lessons,
      updatedAt: serverTimestamp(),
    });
    return course;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateFirestoreCourseLessons(
  existingCourse: CourseItem,
  nextLessons: LessonDraftInput[]
): Promise<CourseItem> {
  return updateFirestoreCourse(existingCourse.id, existingCourse, {
    title: existingCourse.title,
    category: existingCourse.category,
    level: existingCourse.level,
    description: existingCourse.description,
    lessons: nextLessons,
  });
}

export async function deleteFirestoreCourse(courseId: string): Promise<void> {
  const path = `courses/${courseId}`;
  try {
    await deleteDoc(doc(db, 'courses', courseId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createFirestoreCatalogItem(
  uid: string,
  input: CatalogDraftInput
): Promise<CatalogResourceItem> {
  const secIndex = CATALOG_SECTIONS.findIndex((s) => s.id === input.sectionId);
  if (secIndex < 0) {
    throw new Error('Kategori katalog tidak valid.');
  }
  const sec = CATALOG_SECTIONS[secIndex];
  const safeSubIndex =
    Number.isInteger(input.subIndex) &&
    input.subIndex >= 0 &&
    input.subIndex < sec.subs.length
      ? input.subIndex
      : 0;

  const title = input.title.trim();
  const description = input.description.trim();
  const url = input.url.trim();

  if (title.length < 3 || title.length > 140) {
    throw new Error('Judul item harus 3–140 karakter.');
  }
  if (description.length < 10 || description.length > 350) {
    throw new Error('Deskripsi item harus 10–350 karakter.');
  }
  if (!isSafeHttpUrl(url)) {
    throw new Error('Tautan sumber wajib menggunakan URL http:// atau https:// yang valid.');
  }

  const newItem: CatalogResourceItem = {
    id: `custom-${slugifyId(title)}`,
    index: Date.now(),
    sectionId: sec.id,
    sectionIndex: secIndex,
    sectionName: sec.name,
    sectionCode: sec.code,
    sectionColor: sec.col,
    subIndex: safeSubIndex,
    subName: sec.subs[safeSubIndex] ?? 'Lainnya',
    title,
    description,
    url,
    isPdf: url.toLowerCase().endsWith('.pdf'),
  };

  const path = `catalogItems/${newItem.id}`;
  try {
    await setDoc(doc(db, 'catalogItems', newItem.id), {
      ...newItem,
      createdBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newItem;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteFirestoreCatalogItem(itemId: string): Promise<void> {
  const path = `catalogItems/${itemId}`;
  try {
    await deleteDoc(doc(db, 'catalogItems', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCloudUserAccount(uid: string): Promise<{
  name?: string;
  email?: string;
  emailVerified?: boolean;
  authProvider?: 'google' | 'password';
  profile?: Partial<MemberProfile>;
  completedLessons?: string[];
} | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      name: typeof data.name === 'string' ? data.name : undefined,
      email: typeof data.email === 'string' ? data.email : undefined,
      emailVerified: typeof data.emailVerified === 'boolean' ? data.emailVerified : undefined,
      authProvider:
        data.authProvider === 'google' || data.authProvider === 'password'
          ? data.authProvider
          : undefined,
      profile: {
        nickname: typeof data.nickname === 'string' ? data.nickname : '',
        phone: typeof data.phone === 'string' ? data.phone : '',
        city: typeof data.city === 'string' ? data.city : '',
        role: typeof data.role === 'string' ? data.role : '',
        company: typeof data.company === 'string' ? data.company : '',
        experienceLevel:
          data.experienceLevel === 'Menengah' || data.experienceLevel === 'Mahir'
            ? data.experienceLevel
            : 'Pemula',
        learningGoal: typeof data.learningGoal === 'string' ? data.learningGoal : '',
        interests: Array.isArray(data.interests) ? data.interests : [],
        website: typeof data.website === 'string' ? data.website : '',
        socialUrl: typeof data.socialUrl === 'string' ? data.socialUrl : '',
        bio: typeof data.bio === 'string' ? data.bio : '',
      },
      completedLessons: Array.isArray(data.completedLessons)
        ? data.completedLessons.filter((v): v is string => typeof v === 'string')
        : [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCloudUserAccount(
  uid: string,
  payload: {
    name: string;
    email: string;
    emailVerified?: boolean;
    authProvider?: 'google' | 'password';
    profile: MemberProfile;
    completedLessons: string[];
  }
): Promise<void> {
  const path = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const rawName = payload.name.trim().slice(0, 80);
  const safeName = rawName.length >= 2 ? rawName : 'Anggota';
  const fields: Record<string, unknown> = {
    name: safeName,
    email: payload.email.trim().toLowerCase().slice(0, 120),
    nickname: payload.profile.nickname.trim().slice(0, 30),
    phone: payload.profile.phone.trim().slice(0, 20),
    city: payload.profile.city.trim().slice(0, 60),
    role: payload.profile.role.trim().slice(0, 60),
    company: payload.profile.company.trim().slice(0, 80),
    experienceLevel: payload.profile.experienceLevel,
    learningGoal: payload.profile.learningGoal.trim().slice(0, 120),
    interests: payload.profile.interests.slice(0, 20),
    website: payload.profile.website.trim().slice(0, 200),
    socialUrl: payload.profile.socialUrl.trim().slice(0, 200),
    bio: payload.profile.bio.trim().slice(0, 280),
    completedLessons: payload.completedLessons.slice(0, 500),
  };

  if (typeof payload.emailVerified === 'boolean') {
    fields.emailVerified = payload.emailVerified;
  }
  if (payload.authProvider === 'google' || payload.authProvider === 'password') {
    fields.authProvider = payload.authProvider;
  }

  try {
    const existing = await getDoc(docRef);
    if (!existing.exists()) {
      await setDoc(docRef, {
        uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface RegisteredUserItem {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
  authProvider: 'google' | 'password';
  role: string;
  city: string;
  phone: string;
  completedLessonsCount: number;
  createdAtMs: number;
}

export interface RegisteredUserAdminInput {
  name: string;
  email: string;
  authProvider: 'google' | 'password';
  emailVerified: boolean;
  role?: string;
  city?: string;
  phone?: string;
}

function validateRegisteredUserAdminInput(input: RegisteredUserAdminInput): {
  name: string;
  email: string;
  authProvider: 'google' | 'password';
  emailVerified: boolean;
  role: string;
  city: string;
  phone: string;
} {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const role = (input.role ?? '').trim().slice(0, 60);
  const city = (input.city ?? '').trim().slice(0, 60);
  const phone = (input.phone ?? '').trim().slice(0, 20);
  const authProvider: 'google' | 'password' =
    input.authProvider === 'google' ? 'google' : 'password';
  const emailVerified = Boolean(input.emailVerified);

  if (name.length < 2 || name.length > 80) {
    throw new Error('Nama pengguna harus 2–80 karakter.');
  }
  if (
    email.length < 3 ||
    email.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error('Masukkan alamat email pengguna yang valid.');
  }

  return { name, email, authProvider, emailVerified, role, city, phone };
}

export async function createRegisteredUserByAdmin(
  input: RegisteredUserAdminInput
): Promise<RegisteredUserItem> {
  const clean = validateRegisteredUserAdminInput(input);
  const uid = `usr-${slugifyId(clean.name)}`;
  const path = `users/${uid}`;
  try {
    await setDoc(doc(db, 'users', uid), {
      uid,
      name: clean.name,
      email: clean.email,
      emailVerified: clean.emailVerified,
      authProvider: clean.authProvider,
      role: clean.role,
      city: clean.city,
      phone: clean.phone,
      completedLessons: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      uid,
      name: clean.name,
      email: clean.email,
      emailVerified: clean.emailVerified,
      authProvider: clean.authProvider,
      role: clean.role,
      city: clean.city,
      phone: clean.phone,
      completedLessonsCount: 0,
      createdAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRegisteredUserByAdmin(
  uid: string,
  input: RegisteredUserAdminInput
): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    throw new Error('ID pengguna tidak valid.');
  }
  const clean = validateRegisteredUserAdminInput(input);
  const path = `users/${cleanUid}`;
  try {
    await updateDoc(doc(db, 'users', cleanUid), {
      name: clean.name,
      email: clean.email,
      emailVerified: clean.emailVerified,
      authProvider: clean.authProvider,
      role: clean.role,
      city: clean.city,
      phone: clean.phone,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRegisteredUserByAdmin(uid: string): Promise<void> {
  const cleanUid = uid.trim();
  if (!cleanUid) {
    throw new Error('ID pengguna tidak valid.');
  }
  const path = `users/${cleanUid}`;
  try {
    await deleteDoc(doc(db, 'users', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRegisteredUsers(): Promise<RegisteredUserItem[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const ts = data.createdAt as { toMillis?: () => number } | undefined;
      const lessons = Array.isArray(data.completedLessons)
        ? data.completedLessons
        : [];
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        name: typeof data.name === 'string' ? data.name : 'Anggota',
        email: typeof data.email === 'string' ? data.email.toLowerCase() : '',
        emailVerified: data.emailVerified !== false,
        authProvider: data.authProvider === 'password' ? 'password' : 'google',
        role: typeof data.role === 'string' ? data.role : '',
        city: typeof data.city === 'string' ? data.city : '',
        phone: typeof data.phone === 'string' ? data.phone : '',
        completedLessonsCount: lessons.length,
        createdAtMs: typeof ts?.toMillis === 'function' ? ts.toMillis() : 0,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface FullAccessMemberItem {
  id: string;
  email: string;
  note: string;
  grantedBy: string;
}

export async function emailToMemberKey(email: string): Promise<string> {
  const normalized = email.trim().toLowerCase();
  const encoded = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function checkUserHasFullAccess(email: string): Promise<boolean> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return false;
  const path = 'fullAccessMembers';
  try {
    const q = query(
      collection(db, path),
      where('email', '==', cleanEmail),
      limit(1)
    );
    const snap = await getDocs(q);
    return !snap.empty;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchFullAccessMembers(): Promise<FullAccessMemberItem[]> {
  const path = 'fullAccessMembers';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Partial<FullAccessMemberItem>;
      return {
        id: data.id || d.id,
        email: typeof data.email === 'string' ? data.email : '',
        note: typeof data.note === 'string' ? data.note : '',
        grantedBy: typeof data.grantedBy === 'string' ? data.grantedBy : '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function grantFullAccessMember(
  adminUid: string,
  email: string,
  note: string
): Promise<FullAccessMemberItem> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanNote = note.trim().slice(0, 140);
  if (
    cleanEmail.length < 3 ||
    cleanEmail.length > 120 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
  ) {
    throw new Error('Masukkan alamat email pembeli yang valid.');
  }

  const id = await emailToMemberKey(cleanEmail);
  const path = `fullAccessMembers/${id}`;
  try {
    await setDoc(doc(db, 'fullAccessMembers', id), {
      id,
      email: cleanEmail,
      note: cleanNote,
      grantedBy: adminUid,
      createdAt: serverTimestamp(),
    });
    return {
      id,
      email: cleanEmail,
      note: cleanNote,
      grantedBy: adminUid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function revokeFullAccessMember(memberKey: string): Promise<void> {
  const path = `fullAccessMembers/${memberKey}`;
  try {
    await deleteDoc(doc(db, 'fullAccessMembers', memberKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
