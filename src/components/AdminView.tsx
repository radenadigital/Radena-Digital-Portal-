import React, { useState } from 'react';
import { signInWithPopup, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRight,
  BookPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Crown,
  Download,
  ExternalLink,
  FolderPlus,
  Image as ImageIcon,
  KeyRound,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CATALOG_SECTIONS,
  DEFAULT_COURSE_CATEGORIES,
  type CatalogResourceItem,
  type CourseItem,
} from '../data/catalog';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  FIREBASE_PROJECT_ID,
  auth,
  googleProvider,
} from '../firebase';
import {
  createFirestoreCatalogItem,
  createFirestoreCourse,
  createRegisteredUserByAdmin,
  deleteFirestoreCatalogItem,
  deleteFirestoreCourse,
  deleteRegisteredUserByAdmin,
  emailToMemberKey,
  grantFullAccessMember,
  revokeFullAccessMember,
  updateFirestoreCourse,
  updateRegisteredUserByAdmin,
  type FullAccessMemberItem,
  type RegisteredUserItem,
} from '../utils/firebaseContent';
import promoBannerImg from '../assets/promo/promo-mesin-digital-banner-16x9.jpg';
import promoFeedImg from '../assets/promo/promo-mesin-digital-feed-1x1.jpg';
import promoStoryImg from '../assets/promo/promo-mesin-digital-story-9x16.jpg';
import { downloadImageSafely } from '../utils/downloadImage';
import { getSafeHref } from '../utils/url';

interface AdminViewProps {
  authReady: boolean;
  firebaseUser: FirebaseUser | null;
  isAdmin: boolean;
  customCourses: CourseItem[];
  customCatalogItems: CatalogResourceItem[];
  registeredUsers: RegisteredUserItem[];
  fullAccessMembers: FullAccessMemberItem[];
  onRefreshCustomContent: () => Promise<void>;
  onRefreshRegisteredUsers: () => Promise<void>;
  onRefreshFullAccessMembers: () => Promise<void>;
  onOpenCourse: (courseId: string) => void;
  onOpenCatalogSection: (sectionId: string) => void;
  onNotify: (msg: string) => void;
}

interface LessonDraft {
  id?: string;
  title: string;
  minutes: number;
  module: string;
  youtubeUrl: string;
  paragraph1: string;
  paragraph2: string;
  exercise: string;
}

function emptyLesson(defaultModule = ''): LessonDraft {
  return {
    title: '',
    minutes: 8,
    module: defaultModule,
    youtubeUrl: '',
    paragraph1: '',
    paragraph2: '',
    exercise: '',
  };
}

export function AdminView({
  authReady,
  firebaseUser,
  isAdmin,
  customCourses,
  customCatalogItems,
  registeredUsers,
  fullAccessMembers,
  onRefreshCustomContent,
  onRefreshRegisteredUsers,
  onRefreshFullAccessMembers,
  onOpenCourse,
  onOpenCatalogSection,
  onNotify,
}: AdminViewProps) {
  const [authError, setAuthError] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState('');
  const [copiedHost, setCopiedHost] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [showForgotAdminEmail, setShowForgotAdminEmail] = useState(false);
  const [adminHintQuery, setAdminHintQuery] = useState('');
  const [adminHintFeedback, setAdminHintFeedback] = useState<{
    matched: boolean;
    message: string;
  } | null>(null);

  const [adminTab, setAdminTab] = useState<'course' | 'ecourse' | 'users' | 'members' | 'promo'>('course');
  const [copiedPromoId, setCopiedPromoId] = useState<string | null>(null);
  const [downloadingPromoId, setDownloadingPromoId] = useState<string | null>(null);
  const promoImgRefs = React.useRef<Record<string, HTMLImageElement | null>>({});

  // Interactive Course Form
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCategory, setCourseCategory] = useState<string>('Desain');
  const [extraCategories, setExtraCategories] = useState<string[]>([]);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [courseLevel, setCourseLevel] = useState('Pemula');
  const [courseDesc, setCourseDesc] = useState('');
  const [lessons, setLessons] = useState<LessonDraft[]>([emptyLesson()]);
  const [expandedLessons, setExpandedLessons] = useState<Set<number>>(() => new Set([0]));
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [wasEdited, setWasEdited] = useState(false);
  const [courseBusy, setCourseBusy] = useState(false);
  const [courseError, setCourseError] = useState('');
  const [lastCreatedCourseId, setLastCreatedCourseId] = useState<string | null>(null);
  const courseFormRef = React.useRef<HTMLFormElement>(null);

  const lessonModuleSuggestions = React.useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const l of lessons) {
      const m = l.module.trim();
      if (m && !seen.has(m.toLowerCase())) {
        seen.add(m.toLowerCase());
        list.push(m);
      }
    }
    return list;
  }, [lessons]);

  const availableCategories = React.useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const cat of [
      ...DEFAULT_COURSE_CATEGORIES,
      ...extraCategories,
      ...customCourses.map((c) => c.category),
    ]) {
      const clean = cat.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    }
    return list;
  }, [extraCategories, customCourses]);

  // Catalog / eCourse Link Form
  const [sectionId, setSectionId] = useState('ecourse');
  const [subIndex, setSubIndex] = useState(0);
  const [itemTitle, setItemTitle] = useState('');
  const [itemDesc, setItemDesc] = useState('');
  const [itemUrl, setItemUrl] = useState('');
  const [itemBusy, setItemBusy] = useState(false);
  const [itemError, setItemError] = useState('');
  const [lastCreatedSectionId, setLastCreatedSectionId] = useState<string | null>(null);

  // Full Access Member Form
  const [memberEmail, setMemberEmail] = useState('');
  const [memberNote, setMemberNote] = useState('');
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [memberSuccess, setMemberSuccess] = useState('');

  // Registered Users Directory State
  const [userFilter, setUserFilter] = useState<'all' | 'free' | 'full'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [userBusyUid, setUserBusyUid] = useState<string | null>(null);
  const [userListError, setUserListError] = useState('');
  const [usersRefreshing, setUsersRefreshing] = useState(false);

  // Add / Edit / Delete User Form State
  const [showUserForm, setShowUserForm] = useState(false);
  const [editingUserUid, setEditingUserUid] = useState<string | null>(null);
  const [editingUserOrigEmail, setEditingUserOrigEmail] = useState('');
  const [editingUserWasFull, setEditingUserWasFull] = useState(false);
  const [editingUserIsAdmin, setEditingUserIsAdmin] = useState(false);
  const [userFormName, setUserFormName] = useState('');
  const [userFormEmail, setUserFormEmail] = useState('');
  const [userFormAccess, setUserFormAccess] = useState<'free' | 'full'>('free');
  const [userFormProvider, setUserFormProvider] = useState<'google' | 'password'>('password');
  const [userFormVerified, setUserFormVerified] = useState(true);
  const [userFormRole, setUserFormRole] = useState('');
  const [userFormCity, setUserFormCity] = useState('');
  const [userFormPhone, setUserFormPhone] = useState('');
  const [userFormBusy, setUserFormBusy] = useState(false);
  const [userFormError, setUserFormError] = useState('');
  const [confirmDeleteUid, setConfirmDeleteUid] = useState<string | null>(null);
  const userFormRef = React.useRef<HTMLFormElement>(null);

  async function handleAdminGoogleLogin() {
    setAuthError('');
    setUnauthorizedHost('');
    setCopiedHost(false);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onNotify('Akun Google berhasil terhubung.');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Login Google dibatalkan.');
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(window.location.hostname || 'domain-ini');
        setAuthError(
          'Domain situs ini perlu didaftarkan sekali di Firebase Console agar login Google diizinkan.'
        );
      } else {
        setAuthError('Gagal masuk menggunakan akun Google. Silakan coba lagi.');
      }
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleCopyUnauthorizedHost() {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  async function handleAdminSignOut() {
    setAuthError('');
    await signOut(auth);
    onNotify('Sesi admin ditutup.');
  }

  function updateLesson(idx: number, patch: Partial<LessonDraft>) {
    setLessons((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function toggleLessonExpanded(idx: number) {
    setExpandedLessons((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function addLessonDraft() {
    if (lessons.length >= 50) return;
    const inheritedModule = lessons[lessons.length - 1]?.module ?? '';
    const nextIdx = lessons.length;
    setLessons((prev) => [...prev, emptyLesson(inheritedModule)]);
    setExpandedLessons((prev) => new Set(prev).add(nextIdx));
  }

  function removeLessonDraft(idx: number) {
    setLessons((prev) => prev.filter((_, i) => i !== idx));
    setExpandedLessons((prev) => {
      const next = new Set<number>();
      for (const i of prev) {
        if (i < idx) next.add(i);
        else if (i > idx) next.add(i - 1);
      }
      if (next.size === 0) next.add(0);
      return next;
    });
  }

  function moveLessonDraft(idx: number, dir: -1 | 1) {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    setLessons((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
    setExpandedLessons((prev) => {
      const next = new Set(prev);
      const aOpen = prev.has(idx);
      const bOpen = prev.has(targetIdx);
      if (bOpen) next.add(idx);
      else next.delete(idx);
      if (aOpen) next.add(targetIdx);
      else next.delete(targetIdx);
      return next;
    });
  }

  function handleConfirmNewCategory() {
    const clean = newCategoryName.trim();
    if (clean.length < 2 || clean.length > 50) {
      setCourseError('Nama kategori baru harus 2–50 karakter.');
      return;
    }
    setCourseError('');
    const existing = availableCategories.find(
      (cat) => cat.toLowerCase() === clean.toLowerCase()
    );
    const chosen = existing ?? clean;
    if (!existing) {
      setExtraCategories((prev) => [...prev, chosen]);
    }
    setCourseCategory(chosen);
    setNewCategoryName('');
    setAddingCategory(false);
  }

  function startEditCourse(course: CourseItem) {
    setEditingCourseId(course.id);
    setCourseTitle(course.title);
    setCourseCategory(course.category);
    setAddingCategory(false);
    setNewCategoryName('');
    setCourseLevel(course.level);
    setCourseDesc(course.description);
    setLessons(
      course.lessons.length > 0
        ? course.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            minutes: l.minutes,
            module: l.module ?? '',
            youtubeUrl: l.youtubeUrl ?? '',
            paragraph1: l.paragraphs[0] ?? '',
            paragraph2: l.paragraphs[1] ?? '',
            exercise: l.exercise ?? '',
          }))
        : [emptyLesson()]
    );
    setExpandedLessons(new Set([0]));
    setCourseError('');
    setLastCreatedCourseId(null);
    setWasEdited(false);
    setAdminTab('course');
    courseFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function cancelEditCourse() {
    setEditingCourseId(null);
    setCourseTitle('');
    setCourseCategory('Desain');
    setAddingCategory(false);
    setNewCategoryName('');
    setCourseLevel('Pemula');
    setCourseDesc('');
    setLessons([emptyLesson()]);
    setExpandedLessons(new Set([0]));
    setCourseError('');
  }

  async function handleSubmitCourse(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin) return;
    setCourseError('');
    setLastCreatedCourseId(null);

    let effectiveCategory = courseCategory;
    if (addingCategory) {
      const clean = newCategoryName.trim();
      if (clean.length < 2 || clean.length > 50) {
        setCourseError('Nama kategori baru harus 2–50 karakter.');
        return;
      }
      const existing = availableCategories.find(
        (cat) => cat.toLowerCase() === clean.toLowerCase()
      );
      effectiveCategory = existing ?? clean;
      if (!existing) {
        setExtraCategories((prev) => [...prev, effectiveCategory]);
      }
      setCourseCategory(effectiveCategory);
      setNewCategoryName('');
      setAddingCategory(false);
    }

    const isEditing = Boolean(editingCourseId);
    setCourseBusy(true);
    try {
      let savedCourse: CourseItem;
      if (editingCourseId) {
        const existingCourse = customCourses.find((c) => c.id === editingCourseId);
        if (!existingCourse) {
          setCourseError('Kursus yang dipilih tidak ditemukan.');
          return;
        }
        savedCourse = await updateFirestoreCourse(editingCourseId, existingCourse, {
          title: courseTitle,
          category: effectiveCategory,
          level: courseLevel,
          description: courseDesc,
          lessons,
        });
      } else {
        savedCourse = await createFirestoreCourse(firebaseUser.uid, {
          title: courseTitle,
          category: effectiveCategory,
          level: courseLevel,
          description: courseDesc,
          lessons,
        });
      }

      await onRefreshCustomContent();
      setEditingCourseId(null);
      setCourseTitle('');
      setCourseCategory('Desain');
      setCourseLevel('Pemula');
      setCourseDesc('');
      setLessons([emptyLesson()]);
      setExpandedLessons(new Set([0]));
      setWasEdited(isEditing);
      setLastCreatedCourseId(savedCourse.id);
      onNotify(
        isEditing
          ? `Kursus "${savedCourse.title}" berhasil diperbarui.`
          : `Kursus "${savedCourse.title}" berhasil ditambahkan ke Jelajahi Kelas.`
      );
    } catch (err) {
      setCourseError(
        err instanceof Error ? err.message : 'Terjadi gangguan saat menyimpan kursus.'
      );
    } finally {
      setCourseBusy(false);
    }
  }

  async function handleDeleteCourse(courseId: string, title: string) {
    if (!firebaseUser || !isAdmin) return;
    try {
      await deleteFirestoreCourse(courseId);
      if (editingCourseId === courseId) {
        cancelEditCourse();
      }
      await onRefreshCustomContent();
      onNotify(`Kursus "${title}" dihapus.`);
    } catch {
      setCourseError('Gagal menghapus kursus.');
    }
  }

  async function handleCreateCatalogItem(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin) return;
    setItemError('');
    setLastCreatedSectionId(null);
    setItemBusy(true);
    try {
      const savedItem = await createFirestoreCatalogItem(firebaseUser.uid, {
        sectionId,
        subIndex,
        title: itemTitle,
        description: itemDesc,
        url: itemUrl,
      });

      await onRefreshCustomContent();
      setItemTitle('');
      setItemDesc('');
      setItemUrl('');
      setLastCreatedSectionId(savedItem.sectionId);
      onNotify(`"${savedItem.title}" ditambahkan ke kategori ${savedItem.sectionName}.`);
    } catch (err) {
      setItemError(
        err instanceof Error ? err.message : 'Terjadi gangguan saat menyimpan item.'
      );
    } finally {
      setItemBusy(false);
    }
  }

  async function handleDeleteCatalogItem(itemId: string, title: string) {
    if (!firebaseUser || !isAdmin) return;
    try {
      await deleteFirestoreCatalogItem(itemId);
      await onRefreshCustomContent();
      onNotify(`Item "${title}" dihapus dari katalog.`);
    } catch {
      setItemError('Gagal menghapus item katalog.');
    }
  }

  async function handleGrantFullAccess(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin) return;
    setMemberError('');
    setMemberSuccess('');
    setMemberBusy(true);
    try {
      const granted = await grantFullAccessMember(
        firebaseUser.uid,
        memberEmail,
        memberNote
      );
      await onRefreshFullAccessMembers();
      setMemberEmail('');
      setMemberNote('');
      setMemberSuccess(`Akses penuh aktif untuk ${granted.email}.`);
      onNotify(`Full Akses diberikan kepada ${granted.email}.`);
    } catch (err) {
      setMemberError(
        err instanceof Error
          ? err.message
          : 'Gagal menambahkan member Full Akses.'
      );
    } finally {
      setMemberBusy(false);
    }
  }

  async function handleRevokeFullAccess(memberItem: FullAccessMemberItem) {
    if (!firebaseUser || !isAdmin) return;
    setMemberError('');
    setMemberSuccess('');
    try {
      await revokeFullAccessMember(memberItem.id);
      await onRefreshFullAccessMembers();
      onNotify(`Full Akses untuk ${memberItem.email} dicabut.`);
    } catch {
      setMemberError('Gagal mencabut status Full Akses.');
    }
  }

  async function handleRefreshUsersList() {
    setUserListError('');
    setUsersRefreshing(true);
    try {
      await Promise.all([
        onRefreshRegisteredUsers(),
        onRefreshFullAccessMembers(),
      ]);
    } catch {
      setUserListError('Gagal memuat ulang data pengguna.');
    } finally {
      setUsersRefreshing(false);
    }
  }

  async function handleQuickGrantUser(userItem: RegisteredUserItem) {
    if (!firebaseUser || !isAdmin) return;
    setUserListError('');
    setUserBusyUid(userItem.uid);
    try {
      await grantFullAccessMember(
        firebaseUser.uid,
        userItem.email,
        'Diaktifkan dari Data Pengguna Admin'
      );
      await Promise.all([
        onRefreshFullAccessMembers(),
        onRefreshRegisteredUsers(),
      ]);
      onNotify(`Full Akses diaktifkan untuk ${userItem.email}.`);
    } catch (err) {
      setUserListError(
        err instanceof Error ? err.message : 'Gagal mengaktifkan Full Akses.'
      );
    } finally {
      setUserBusyUid(null);
    }
  }

  async function handleQuickRevokeUser(userItem: RegisteredUserItem) {
    if (!firebaseUser || !isAdmin) return;
    setUserListError('');
    setUserBusyUid(userItem.uid);
    try {
      const key = await emailToMemberKey(userItem.email);
      await revokeFullAccessMember(key);
      await Promise.all([
        onRefreshFullAccessMembers(),
        onRefreshRegisteredUsers(),
      ]);
      onNotify(`Full Akses untuk ${userItem.email} dikembalikan ke Gratis.`);
    } catch {
      setUserListError('Gagal mencabut status Full Akses.');
    } finally {
      setUserBusyUid(null);
    }
  }

  function openAddUserForm() {
    setEditingUserUid(null);
    setEditingUserOrigEmail('');
    setEditingUserWasFull(false);
    setEditingUserIsAdmin(false);
    setUserFormName('');
    setUserFormEmail('');
    setUserFormAccess('free');
    setUserFormProvider('password');
    setUserFormVerified(true);
    setUserFormRole('');
    setUserFormCity('');
    setUserFormPhone('');
    setUserFormError('');
    setConfirmDeleteUid(null);
    setShowUserForm(true);
    setTimeout(() => {
      userFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  }

  function openEditUserForm(
    userItem: RegisteredUserItem & { isAdminRow: boolean; isFull: boolean }
  ) {
    setEditingUserUid(userItem.uid);
    setEditingUserOrigEmail(userItem.email.trim().toLowerCase());
    setEditingUserWasFull(userItem.isFull);
    setEditingUserIsAdmin(userItem.isAdminRow);
    setUserFormName(userItem.name);
    setUserFormEmail(userItem.email);
    setUserFormAccess(userItem.isFull ? 'full' : 'free');
    setUserFormProvider(userItem.authProvider);
    setUserFormVerified(userItem.emailVerified);
    setUserFormRole(userItem.role);
    setUserFormCity(userItem.city);
    setUserFormPhone(userItem.phone);
    setUserFormError('');
    setConfirmDeleteUid(null);
    setShowUserForm(true);
    setTimeout(() => {
      userFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  }

  function closeUserForm() {
    setShowUserForm(false);
    setEditingUserUid(null);
    setUserFormError('');
  }

  async function handleSubmitUserForm(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser || !isAdmin) return;
    setUserFormError('');
    setUserListError('');

    const cleanEmail = userFormEmail.trim().toLowerCase();
    const duplicate = registeredUsers.find(
      (u) =>
        u.email.trim().toLowerCase() === cleanEmail && u.uid !== editingUserUid
    );
    if (duplicate) {
      setUserFormError(
        `Email ${cleanEmail} sudah terdaftar atas nama "${duplicate.name}". Silakan edit data yang ada.`
      );
      return;
    }

    setUserFormBusy(true);
    try {
      const isEditing = Boolean(editingUserUid);
      if (editingUserUid) {
        await updateRegisteredUserByAdmin(editingUserUid, {
          name: userFormName,
          email: editingUserIsAdmin ? editingUserOrigEmail : cleanEmail,
          authProvider: userFormProvider,
          emailVerified: editingUserIsAdmin ? true : userFormVerified,
          role: userFormRole,
          city: userFormCity,
          phone: userFormPhone,
        });
      } else {
        await createRegisteredUserByAdmin({
          name: userFormName,
          email: cleanEmail,
          authProvider: userFormProvider,
          emailVerified: userFormVerified,
          role: userFormRole,
          city: userFormCity,
          phone: userFormPhone,
        });
      }

      if (!editingUserIsAdmin) {
        if (
          isEditing &&
          editingUserWasFull &&
          editingUserOrigEmail &&
          editingUserOrigEmail !== cleanEmail
        ) {
          const oldKey = await emailToMemberKey(editingUserOrigEmail);
          await revokeFullAccessMember(oldKey);
        }

        if (userFormAccess === 'full') {
          await grantFullAccessMember(
            firebaseUser.uid,
            cleanEmail,
            isEditing
              ? 'Diperbarui dari Data Pengguna Admin'
              : 'Ditambahkan dari Data Pengguna Admin'
          );
        } else if (isEditing && editingUserWasFull) {
          const targetKey = await emailToMemberKey(cleanEmail);
          await revokeFullAccessMember(targetKey);
        }
      }

      await Promise.all([
        onRefreshRegisteredUsers(),
        onRefreshFullAccessMembers(),
      ]);
      closeUserForm();
      onNotify(
        isEditing
          ? `Data pengguna "${userFormName.trim()}" berhasil diperbarui.`
          : `Pengguna baru "${userFormName.trim()}" berhasil ditambahkan.`
      );
    } catch (err) {
      setUserFormError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan data pengguna.'
      );
    } finally {
      setUserFormBusy(false);
    }
  }

  async function handleConfirmDeleteUser(
    userItem: RegisteredUserItem & { isFull: boolean }
  ) {
    if (!firebaseUser || !isAdmin) return;
    setUserListError('');
    setUserBusyUid(userItem.uid);
    try {
      await deleteRegisteredUserByAdmin(userItem.uid);
      if (userItem.isFull && userItem.email) {
        const key = await emailToMemberKey(userItem.email);
        await revokeFullAccessMember(key);
      }
      if (editingUserUid === userItem.uid) {
        closeUserForm();
      }
      setConfirmDeleteUid(null);
      await Promise.all([
        onRefreshRegisteredUsers(),
        onRefreshFullAccessMembers(),
      ]);
      onNotify(`Data pengguna "${userItem.name}" dihapus.`);
    } catch (err) {
      setUserListError(
        err instanceof Error ? err.message : 'Gagal menghapus data pengguna.'
      );
    } finally {
      setUserBusyUid(null);
    }
  }

  const selectedSectionMeta =
    CATALOG_SECTIONS.find((s) => s.id === sectionId) ?? CATALOG_SECTIONS[0];

  if (!authReady) {
    return (
      <div className="mx-auto grid min-h-[calc(100vh-180px)] w-full max-w-md place-items-center py-8">
        <section className="w-full rounded-2xl border border-[#eae0d0] bg-white p-8 text-center text-sm text-[#6e5357]">
          Memeriksa status Panel Admin...
        </section>
      </div>
    );
  }

  if (!firebaseUser || !isAdmin) {
    return (
      <section className="mx-auto grid min-h-[calc(100vh-180px)] w-full max-w-md place-content-center gap-6 py-8">
        <div className="text-center">
          <p className="text-xs font-bold tracking-wide text-[#9a7414]">Manajemen Konten</p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
            Panel Admin
          </h1>
          <p className="mt-2 text-sm text-[#6e5357]">
            Kelola dan tambahkan kursus interaktif baru maupun tautan eCourse / produk digital sesuai kategorinya.
          </p>
        </div>

        <div className="w-full rounded-2xl border border-[#eae0d0] bg-white p-6 text-center shadow-xs sm:p-7">
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-[#e5ced2] bg-[#f8ecee] text-[#6b1420]">
            <KeyRound className="h-5 w-5" />
          </div>

          <h2 className="mt-4 text-xl font-extrabold text-[#2d0a10]">
            Masuk sebagai Admin
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#6e5357]">
            Masuk menggunakan akun Google Admin yang berwenang untuk mengelola kursus, katalog produk, dan data pengguna di cloud.
          </p>

          {firebaseUser && !isAdmin && (
            <div
              role="alert"
              className="mt-4 grid gap-1.5 rounded-xl border border-[#f0c7d0] bg-[#fff0f2] p-3.5 text-left text-xs text-[#932e4c]"
            >
              <p className="font-bold">Akun Google ini belum memiliki izin Admin.</p>
              <p className="break-all text-[11px]">
                Akun saat ini: {firebaseUser.email || 'Tidak tersedia'}
              </p>
              <p className="text-[11px]">
                Silakan keluar dan masuk kembali menggunakan akun Google Admin utama yang terdaftar.
              </p>
            </div>
          )}

          {authError && (
            <div
              role="alert"
              className="mt-4 grid gap-2.5 rounded-xl border border-[#f0c7d0] bg-[#fff0f2] p-3.5 text-left text-xs text-[#932e4c]"
            >
              <p className="font-semibold">{authError}</p>
              {unauthorizedHost && (
                <div className="grid gap-2 border-t border-[#f0c7d0] pt-2.5 text-[11px] text-[#4d2c31]">
                  <p>
                    Salin domain berikut lalu tambahkan ke{' '}
                    <strong className="text-[#2d0a10]">
                      Authentication → Settings → Authorized domains
                    </strong>
                    :
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="font-mono-code min-w-0 flex-1 truncate rounded-md border border-[#e5ced2] bg-white px-2.5 py-1.5 font-semibold text-[#2d0a10]">
                      {unauthorizedHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyUnauthorizedHost}
                      className="inline-flex h-8 items-center gap-1 rounded-md border border-[#e5ced2] bg-white px-2.5 text-[11px] font-bold text-[#6b1420] hover:bg-[#f8ecee] whitespace-nowrap shrink-0"
                    >
                      {copiedHost ? (
                        <>
                          <Check className="h-3 w-3" />
                          Disalin
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Salin
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-fit items-center gap-1 font-bold text-[#6b1420] hover:underline"
                  >
                    Buka Authorized Domains di Firebase Console
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
            </div>
          )}

          <div className="mt-5 grid gap-2.5">
            {firebaseUser && !isAdmin ? (
              <button
                type="button"
                onClick={handleAdminSignOut}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
              >
                <LogOut className="h-4 w-4" />
                Keluar & Ganti Akun Google
              </button>
            ) : (
              <button
                type="button"
                disabled={authBusy}
                onClick={handleAdminGoogleLogin}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
              >
                <ShieldCheck className="h-4 w-4" />
                {authBusy ? 'Menghubungkan Google...' : 'Masuk Admin dengan Google'}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setShowForgotAdminEmail((prev) => !prev);
                setAdminHintFeedback(null);
              }}
              className="mx-auto mt-1 text-xs font-bold text-[#6b1420] hover:underline"
            >
              {showForgotAdminEmail ? 'Tutup bantuan Lupa Nama Email' : 'Lupa Nama Email?'}
            </button>
          </div>

          {showForgotAdminEmail && (
            <div className="mt-4 grid gap-3 rounded-xl border border-[#e3cc98] bg-[#fbf7ec] p-4 text-left text-xs text-[#4d2c31]">
              <div>
                <p className="font-extrabold text-[#2d0a10]">Lupa Nama Email Admin?</p>
                <p className="mt-1 text-[11px] leading-relaxed text-[#6e5357]">
                  Demi keamanan, alamat email Admin tidak ditampilkan secara terbuka. Jika kamu mengingat sebagian huruf awal atau nama depan emailnya, cek kecocokannya di bawah:
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const clean = adminHintQuery.trim().toLowerCase();
                  if (clean.length < 3) {
                    setAdminHintFeedback({
                      matched: false,
                      message: 'Masukkan minimal 3 huruf awal email atau kata kunci yang kamu ingat.',
                    });
                    return;
                  }
                  const [localPart, domainPart = 'gmail.com'] = ADMIN_BOOTSTRAP_EMAIL.split('@');
                  if (localPart.startsWith(clean) || ADMIN_BOOTSTRAP_EMAIL === clean) {
                    const maskedLocal = `${localPart.slice(0, 3)}***${localPart.slice(-2)}`;
                    const maskedDomain = `${domainPart.slice(0, 2)}***.com`;
                    setAdminHintFeedback({
                      matched: true,
                      message: `Cocok! Petunjuk email terdaftar: ${maskedLocal}@${maskedDomain}. Gunakan akun Google tersebut saat masuk.`,
                    });
                  } else {
                    setAdminHintFeedback({
                      matched: false,
                      message: 'Kata kunci tidak cocok dengan akun Admin utama. Coba pilih akun lewat tombol Masuk Google atau cek Firebase Console.',
                    });
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={adminHintQuery}
                  onChange={(e) => setAdminHintQuery(e.target.value)}
                  placeholder="Ketik 3+ huruf awal email..."
                  aria-label="Cek petunjuk nama email admin"
                  className="h-9 min-w-0 flex-1 rounded-lg border border-[#dfd2bd] bg-white px-3 text-xs text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 items-center rounded-lg bg-[#570d14] px-3 text-[11px] font-bold text-[#e5bc5b] hover:bg-[#42080e] whitespace-nowrap shrink-0"
                >
                  Cek Petunjuk
                </button>
              </form>

              {adminHintFeedback && (
                <p
                  role="status"
                  className={`rounded-lg px-3 py-2 text-[11px] font-semibold ${
                    adminHintFeedback.matched
                      ? 'border border-[#c7e2cf] bg-[#eaf6ee] text-[#246047]'
                      : 'border border-[#f0c7d0] bg-[#fff0f2] text-[#932e4c]'
                  }`}
                >
                  {adminHintFeedback.message}
                </p>
              )}

              <div className="grid gap-1 border-t border-[#e3cc98]/70 pt-2.5 text-[11px] leading-relaxed text-[#6e5357]">
                <p>
                  • Atau cari kata kunci <strong className="text-[#2d0a10]">Mesin Digital</strong> / <strong className="text-[#2d0a10]">firebase</strong> di kotak masuk Gmail kamu.
                </p>
                <p>
                  • Pemilik project juga bisa mengecek daftar akun langsung di{' '}
                  <a
                    href={`https://console.firebase.google.com/project/${FIREBASE_PROJECT_ID}/authentication/users`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 font-bold text-[#6b1420] hover:underline"
                  >
                    Firebase Authentication Users
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  .
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto grid w-full max-w-[1160px] gap-7">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#246047]">
            <ShieldCheck className="h-4 w-4" />
            Sesi Admin Aktif · {firebaseUser.email}
          </p>
          <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
            Kelola Kursus & Katalog
          </h1>
          <p className="mt-1.5 text-sm text-[#6e5357]">
            Tambahkan kursus interaktif lengkap dengan materi pelajaran, atau tambahkan eCourse & aset baru ke kategori Produk Digital.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdminSignOut}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#6e5357] hover:border-[#f0c7d0] hover:bg-[#fff0f2] hover:text-[#932e4c] whitespace-nowrap shrink-0"
        >
          <LogOut className="h-4 w-4" />
          Keluar Admin
        </button>
      </div>

      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="Jenis input admin"
        className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#eae0d0] bg-white p-1.5 w-fit"
      >
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'course'}
          onClick={() => setAdminTab('course')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
            adminTab === 'course'
              ? 'bg-[#6b1420] text-white'
              : 'text-[#6e5357] hover:bg-[#fbf8f3]'
          }`}
        >
          <BookPlus className="h-4 w-4" />
          Input Kursus Interaktif ({customCourses.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'ecourse'}
          onClick={() => setAdminTab('ecourse')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
            adminTab === 'ecourse'
              ? 'bg-[#6b1420] text-white'
              : 'text-[#6e5357] hover:bg-[#fbf8f3]'
          }`}
        >
          <FolderPlus className="h-4 w-4" />
          Input Produk ({customCatalogItems.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'users'}
          onClick={() => setAdminTab('users')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
            adminTab === 'users'
              ? 'bg-[#6b1420] text-white'
              : 'text-[#6e5357] hover:bg-[#fbf8f3]'
          }`}
        >
          <Users className="h-4 w-4" />
          Data Pengguna ({registeredUsers.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'members'}
          onClick={() => setAdminTab('members')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
            adminTab === 'members'
              ? 'bg-[#6b1420] text-white'
              : 'text-[#6e5357] hover:bg-[#fbf8f3]'
          }`}
        >
          <Crown className="h-4 w-4" />
          Whitelist Full Akses ({fullAccessMembers.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={adminTab === 'promo'}
          onClick={() => setAdminTab('promo')}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors whitespace-nowrap ${
            adminTab === 'promo'
              ? 'bg-[#6b1420] text-white'
              : 'text-[#6e5357] hover:bg-[#fbf8f3]'
          }`}
        >
          <ImageIcon className="h-4 w-4" />
          Promo Medsos (3)
        </button>
      </div>

      {/* TAB 1: Interactive Course Input */}
      {adminTab === 'course' ? (
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.9fr] lg:items-start">
          <form
            ref={courseFormRef}
            onSubmit={handleSubmitCourse}
            className="scroll-mt-24 grid gap-5 rounded-2xl border border-[#eae0d0] bg-white p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-[#2d0a10]">
                  {editingCourseId
                    ? 'Edit Kursus'
                    : 'Tambah Kursus Baru (Jelajahi Kelas)'}
                </h2>
                <p className="mt-1 text-xs text-[#6e5357]">
                  {editingCourseId
                    ? 'Perbarui judul, kategori, materi pelajaran, atau tautan YouTube kursus terpilih.'
                    : 'Kursus yang disimpan langsung tampil di menu Jelajahi Kelas lengkap dengan pembaca materi dan pelacak progres.'}
                </p>
              </div>
              {editingCourseId && (
                <button
                  type="button"
                  onClick={cancelEditCourse}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#eae0d0] bg-[#fbf8f3] px-3 text-xs font-bold text-[#6e5357] hover:border-[#d6be90] hover:text-[#6b1420] whitespace-nowrap shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                  Batal edit
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10] sm:col-span-2">
                Judul kursus
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="Contoh: Strategi Konten Instagram untuk Kreator"
                  className="h-11 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                />
              </label>

              <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="course-category-input"
                    className="text-xs font-semibold text-[#2d0a10]"
                  >
                    Kategori
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCourseError('');
                      setAddingCategory((prev) => !prev);
                      setNewCategoryName('');
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#6b1420] hover:underline"
                  >
                    {addingCategory ? 'Pilih dari daftar' : '+ Tambah kategori'}
                  </button>
                </div>

                {addingCategory ? (
                  <div className="flex items-center gap-2">
                    <input
                      id="course-category-input"
                      type="text"
                      minLength={2}
                      maxLength={50}
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleConfirmNewCategory();
                        }
                      }}
                      placeholder="Nama kategori baru"
                      className="h-11 min-w-0 flex-1 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmNewCategory}
                      className="inline-flex h-11 items-center rounded-lg bg-[#6b1420] px-3.5 text-xs font-bold text-white hover:bg-[#510d16] whitespace-nowrap shrink-0"
                    >
                      Pakai
                    </button>
                  </div>
                ) : (
                  <select
                    id="course-category-input"
                    value={courseCategory}
                    onChange={(e) => {
                      if (e.target.value === '__new__') {
                        setCourseError('');
                        setAddingCategory(true);
                        setNewCategoryName('');
                      } else {
                        setCourseCategory(e.target.value);
                      }
                    }}
                    className="h-11 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                  >
                    {availableCategories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                    <option value="__new__">+ Tambah kategori baru...</option>
                  </select>
                )}
              </div>

              <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                Tingkat
                <select
                  value={courseLevel}
                  onChange={(e) => setCourseLevel(e.target.value)}
                  className="h-11 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                >
                  <option value="Pemula">Pemula</option>
                  <option value="Menengah">Menengah</option>
                  <option value="Lanjutan">Lanjutan</option>
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10] sm:col-span-2">
                Deskripsi singkat
                <textarea
                  required
                  minLength={10}
                  maxLength={300}
                  rows={2}
                  value={courseDesc}
                  onChange={(e) => setCourseDesc(e.target.value)}
                  placeholder="Ringkas manfaat utama kursus ini dalam 1–2 kalimat."
                  className="rounded-lg border border-[#dfd2bd] p-3 text-sm focus:border-[#6b1420] focus:outline-none"
                />
              </label>
            </div>

            {/* Lessons builder */}
            <div className="grid gap-3 border-t border-[#eae0d0] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#2d0a10]">
                    Daftar Materi / Pelajaran ({lessons.length}/50)
                  </h3>
                  <p className="text-[11px] text-[#6e5357]">
                    Semua materi di bawah ini tergabung dalam kursus di atas. Kamu juga bisa mengelompokkannya per Bab/Modul.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {lessons.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (expandedLessons.size === lessons.length) {
                          setExpandedLessons(new Set());
                        } else {
                          setExpandedLessons(new Set(lessons.map((_, i) => i)));
                        }
                      }}
                      className="inline-flex h-9 items-center rounded-lg border border-[#eae0d0] bg-white px-2.5 text-[11px] font-bold text-[#6e5357] hover:bg-[#fbf8f3] whitespace-nowrap"
                    >
                      {expandedLessons.size === lessons.length ? 'Ringkas semua' : 'Buka semua'}
                    </button>
                  )}
                  {lessons.length < 50 && (
                    <button
                      type="button"
                      onClick={addLessonDraft}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-3 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5 text-[#9a7414]" />
                      Tambah materi
                    </button>
                  )}
                </div>
              </div>

              <datalist id="course-module-options">
                {lessonModuleSuggestions.map((mod) => (
                  <option key={mod} value={mod} />
                ))}
              </datalist>

              {lessons.map((lesson, idx) => {
                const isExpanded = expandedLessons.has(idx);
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#eae0d0] bg-[#fbf8f3] overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleLessonExpanded(idx)}
                        aria-expanded={isExpanded}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span className="font-mono-code rounded bg-[#f8ecee] px-2 py-0.5 text-[11px] font-bold text-[#6b1420] shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-extrabold text-[#2d0a10]">
                            {lesson.title.trim() || `Materi ke-${idx + 1}`}
                          </span>
                          <span className="block truncate text-[11px] text-[#6e5357]">
                            {lesson.module.trim() ? `${lesson.module.trim()} · ` : ''}
                            {lesson.minutes} menit
                            {lesson.youtubeUrl.trim() ? ' · Video' : ''}
                          </span>
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-[#6e5357]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#6e5357]" />
                        )}
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {lessons.length > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveLessonDraft(idx, -1)}
                              aria-label={`Pindah materi ${idx + 1} ke atas`}
                              className="inline-grid h-7 w-7 place-items-center rounded border border-[#eae0d0] bg-white text-[#6e5357] hover:text-[#2d0a10] disabled:opacity-35"
                            >
                              <ChevronUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === lessons.length - 1}
                              onClick={() => moveLessonDraft(idx, 1)}
                              aria-label={`Pindah materi ${idx + 1} ke bawah`}
                              className="inline-grid h-7 w-7 place-items-center rounded border border-[#eae0d0] bg-white text-[#6e5357] hover:text-[#2d0a10] disabled:opacity-35"
                            >
                              <ChevronDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLessonDraft(idx)}
                              aria-label={`Hapus materi ${idx + 1}`}
                              className="inline-grid h-7 w-7 place-items-center rounded border border-[#eae0d0] bg-white text-[#932e4c] hover:bg-[#fff0f2]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="grid gap-3 border-t border-[#eae0d0] p-4">
                        <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                          <input
                            type="text"
                            required
                            value={lesson.title}
                            onChange={(e) => updateLesson(idx, { title: e.target.value })}
                            placeholder="Judul pelajaran (mis. Pengenalan HTML & Struktur)"
                            className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                          />
                          <input
                            type="number"
                            required
                            min={1}
                            max={180}
                            value={lesson.minutes}
                            onChange={(e) =>
                              updateLesson(idx, { minutes: Number(e.target.value) || 5 })
                            }
                            aria-label="Durasi menit"
                            className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm tabular-nums focus:border-[#6b1420] focus:outline-none"
                          />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="grid gap-1">
                            <label className="text-[11px] font-semibold text-[#6e5357]">
                              Kelompok / Bab (opsional)
                            </label>
                            <input
                              type="text"
                              list="course-module-options"
                              maxLength={60}
                              value={lesson.module}
                              onChange={(e) => updateLesson(idx, { module: e.target.value })}
                              placeholder="Contoh: Bab 1 · Dasar Website"
                              className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                            />
                          </div>

                          <div className="grid gap-1">
                            <label className="text-[11px] font-semibold text-[#6e5357]">
                              Link YouTube materi (opsional)
                            </label>
                            <input
                              type="url"
                              value={lesson.youtubeUrl}
                              onChange={(e) => updateLesson(idx, { youtubeUrl: e.target.value })}
                              placeholder="https://www.youtube.com/watch?v=..."
                              className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                            />
                          </div>
                        </div>

                        <textarea
                          required={!lesson.youtubeUrl.trim()}
                          rows={2}
                          value={lesson.paragraph1}
                          onChange={(e) => updateLesson(idx, { paragraph1: e.target.value })}
                          placeholder="Materi / ringkasan utama (wajib jika tanpa link YouTube)"
                          className="rounded-lg border border-[#dfd2bd] bg-white p-2.5 text-sm focus:border-[#6b1420] focus:outline-none"
                        />

                        <textarea
                          rows={2}
                          value={lesson.paragraph2}
                          onChange={(e) => updateLesson(idx, { paragraph2: e.target.value })}
                          placeholder="Paragraf materi lanjutan / catatan praktik (opsional)"
                          className="rounded-lg border border-[#dfd2bd] bg-white p-2.5 text-sm focus:border-[#6b1420] focus:outline-none"
                        />

                        <input
                          type="text"
                          value={lesson.exercise}
                          onChange={(e) => updateLesson(idx, { exercise: e.target.value })}
                          placeholder="Latihan singkat untuk pembaca (opsional)"
                          className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}

              {lessons.length < 50 && (
                <button
                  type="button"
                  onClick={addLessonDraft}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#d6be90] bg-[#fbf8f3] text-xs font-bold text-[#6b1420] hover:border-[#6b1420] hover:bg-[#f8ecee]"
                >
                  <Plus className="h-4 w-4 text-[#9a7414]" />
                  Tambah materi ke-{lessons.length + 1}
                </button>
              )}
            </div>

            {courseError && (
              <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
                {courseError}
              </p>
            )}

            {lastCreatedCourseId && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#eaf6ee] px-4 py-3 text-xs font-bold text-[#246047]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  {wasEdited ? 'Perubahan kursus berhasil disimpan!' : 'Kursus berhasil disimpan!'}
                </span>
                <button
                  type="button"
                  onClick={() => onOpenCourse(lastCreatedCourseId)}
                  className="inline-flex items-center gap-1 underline"
                >
                  Lihat di Jelajahi Kelas
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={courseBusy}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
              >
                <BookPlus className="h-4 w-4" />
                {courseBusy
                  ? 'Menyimpan...'
                  : editingCourseId
                    ? 'Simpan Perubahan Kursus'
                    : 'Simpan & Terbitkan Kursus'}
              </button>
              {editingCourseId && (
                <button
                  type="button"
                  onClick={cancelEditCourse}
                  className="inline-flex h-11 items-center justify-center rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#6e5357] hover:bg-[#fbf8f3] whitespace-nowrap"
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          {/* List of Admin-Created Interactive Courses */}
          <div className="grid gap-3 rounded-2xl border border-[#eae0d0] bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-extrabold text-[#2d0a10]">
                Daftar Kursus ({customCourses.length})
              </h3>
              {editingCourseId && (
                <button
                  type="button"
                  onClick={cancelEditCourse}
                  className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#6b1420] px-2.5 text-xs font-bold text-white hover:bg-[#510d16] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 text-[#e3bc55]" />
                  Buat Kursus Baru
                </button>
              )}
            </div>
            {customCourses.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#6e5357]">
                Belum ada kursus yang diinput. Kursus yang kamu tambahkan lewat formulir di samping akan langsung muncul di sini dan di halaman Jelajahi Kelas.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {customCourses.map((course) => {
                  const isBeingEdited = editingCourseId === course.id;
                  return (
                    <div
                      key={course.id}
                      className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 transition-colors ${
                        isBeingEdited
                          ? 'border-[#6b1420] bg-[#f8ecee]'
                          : 'border-[#eae0d0] bg-[#fbf8f3]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#9a7414]">
                          {course.category} · {course.lessons.length} pelajaran
                        </p>
                        <p className="mt-0.5 truncate text-sm font-extrabold text-[#2d0a10]">
                          {course.title}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenCourse(course.id)}
                          className="inline-flex h-8 items-center rounded-lg border border-[#eae0d0] bg-white px-2.5 text-xs font-bold text-[#6b1420] hover:bg-[#f8ecee]"
                        >
                          Buka
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditCourse(course)}
                          aria-label={`Edit ${course.title}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-2.5 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8]"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCourse(course.id, course.title)}
                          aria-label={`Hapus ${course.title}`}
                          className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#932e4c] hover:bg-[#fff0f2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : adminTab === 'ecourse' ? (
        /* TAB 2: Categorized eCourse / Digital Catalog Item Input */
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.9fr] lg:items-start">
          <form
            onSubmit={handleCreateCatalogItem}
            className="grid gap-4 rounded-2xl border border-[#eae0d0] bg-white p-6"
          >
            <div>
              <h2 className="text-lg font-extrabold text-[#2d0a10]">
                Tambah eCourse / Item Produk Digital
              </h2>
              <p className="mt-1 text-xs text-[#6e5357]">
                Cocok untuk menambahkan tautan eCourse (Google Drive, Notion, halaman kelas), web tools, eBook, atau aset desain ke kategori tertentu.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                Kategori utama
                <select
                  value={sectionId}
                  onChange={(e) => {
                    setSectionId(e.target.value);
                    setSubIndex(0);
                  }}
                  className="h-11 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                >
                  {CATALOG_SECTIONS.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                Sub-kategori
                <select
                  value={subIndex}
                  onChange={(e) => setSubIndex(Number(e.target.value))}
                  className="h-11 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                >
                  {selectedSectionMeta.subs.map((sub, idx) => (
                    <option key={sub} value={idx}>
                      {sub}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Judul item / eCourse
              <input
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                placeholder="Contoh: Meta Ads Mastery 2026"
                className="h-11 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Deskripsi singkat
              <textarea
                required
                minLength={10}
                maxLength={350}
                rows={3}
                value={itemDesc}
                onChange={(e) => setItemDesc(e.target.value)}
                placeholder="Jelaskan isi materi, format folder, atau kegunaan produk ini."
                className="rounded-lg border border-[#dfd2bd] p-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Tautan sumber (URL https://)
              <input
                type="url"
                required
                value={itemUrl}
                onChange={(e) => setItemUrl(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="h-11 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            {itemError && (
              <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
                {itemError}
              </p>
            )}

            {lastCreatedSectionId && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#eaf6ee] px-4 py-3 text-xs font-bold text-[#246047]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" />
                  Item ditambahkan ke kategori!
                </span>
                <button
                  type="button"
                  onClick={() => onOpenCatalogSection(lastCreatedSectionId)}
                  className="inline-flex items-center gap-1 underline"
                >
                  Lihat di Produk Digital
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={itemBusy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60"
            >
              <FolderPlus className="h-4 w-4" />
              {itemBusy ? 'Menyimpan item...' : 'Tambahkan ke Kategori'}
            </button>
          </form>

          {/* List of Admin-Created Catalog Items */}
          <div className="grid gap-3 rounded-2xl border border-[#eae0d0] bg-white p-5">
            <h3 className="text-base font-extrabold text-[#2d0a10]">
              Item Tambahan Admin ({customCatalogItems.length})
            </h3>
            {customCatalogItems.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#6e5357]">
                Belum ada item katalog tambahan. Setiap item yang kamu input akan langsung muncul di kategori terkait pada menu Produk Digital.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {customCatalogItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#eae0d0] bg-[#fbf8f3] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold text-[#9a7414]">
                        {item.sectionName} · {item.subName}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-extrabold text-[#2d0a10]">
                        {item.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <a
                        href={getSafeHref(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Buka ${item.title}`}
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#6b1420] hover:bg-[#f8ecee]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleDeleteCatalogItem(item.id, item.title)}
                        aria-label={`Hapus ${item.title}`}
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#932e4c] hover:bg-[#fff0f2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : adminTab === 'users' ? (
        /* TAB 3: Registered Verified Users Directory (Gratis vs Full Akses) */
        (() => {
          const fullAccessEmailSet = new Set(
            fullAccessMembers.map((m) => m.email.trim().toLowerCase())
          );
          const enrichedUsers = registeredUsers.map((u) => {
            const cleanEmail = u.email.trim().toLowerCase();
            const isAdminRow = cleanEmail === ADMIN_BOOTSTRAP_EMAIL.toLowerCase();
            const isFull = isAdminRow || fullAccessEmailSet.has(cleanEmail);
            return { ...u, isAdminRow, isFull };
          });
          const freeCount = enrichedUsers.filter((u) => !u.isFull).length;
          const fullCount = enrichedUsers.filter((u) => u.isFull).length;
          const q = userSearch.trim().toLowerCase();
          const filteredUsers = enrichedUsers.filter((u) => {
            if (userFilter === 'free' && u.isFull) return false;
            if (userFilter === 'full' && !u.isFull) return false;
            if (!q) return true;
            return (
              u.name.toLowerCase().includes(q) ||
              u.email.toLowerCase().includes(q) ||
              u.city.toLowerCase().includes(q) ||
              u.role.toLowerCase().includes(q)
            );
          });

          return (
            <div className="grid gap-6">
              {/* Summary Row */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#eae0d0] bg-white p-5">
                  <p className="text-xs font-bold text-[#6e5357]">Total Terdaftar &amp; Aktif</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-[#2d0a10] tabular-nums">
                    {enrichedUsers.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#eae0d0] bg-white p-5">
                  <p className="text-xs font-bold text-[#246047]">Pengguna Gratis</p>
                  <p className="mt-1.5 text-2xl font-extrabold text-[#246047] tabular-nums">
                    {freeCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] p-5">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9a7414]">
                    <Crown className="h-3.5 w-3.5" />
                    Member Full Akses
                  </p>
                  <p className="mt-1.5 text-2xl font-extrabold text-[#6b1420] tabular-nums">
                    {fullCount}
                  </p>
                </div>
              </div>

              {/* Add / Edit User Form */}
              {showUserForm && (
                <form
                  ref={userFormRef}
                  onSubmit={handleSubmitUserForm}
                  className="scroll-mt-24 grid gap-4 rounded-2xl border border-[#d6be90] bg-white p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-extrabold text-[#2d0a10]">
                        {editingUserUid ? 'Edit Data Pengguna' : 'Tambah Pengguna Baru'}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6e5357]">
                        {editingUserUid
                          ? 'Perbarui nama, email, profil, metode masuk, atau status paket pengguna.'
                          : 'Tambahkan data pengguna baru ke direktori Admin sekaligus tentukan paket Gratis atau Full Akses.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeUserForm}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#eae0d0] bg-[#fbf8f3] px-3 text-xs font-bold text-[#6e5357] hover:text-[#6b1420] whitespace-nowrap"
                    >
                      <X className="h-3.5 w-3.5" />
                      Tutup
                    </button>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      Nama lengkap
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={80}
                        value={userFormName}
                        onChange={(e) => setUserFormName(e.target.value)}
                        placeholder="Contoh: Budi Santoso"
                        className="h-10 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      Alamat email
                      <input
                        type="email"
                        required
                        maxLength={120}
                        disabled={editingUserIsAdmin}
                        value={userFormEmail}
                        onChange={(e) => setUserFormEmail(e.target.value)}
                        placeholder="nama@email.com"
                        className="h-10 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none disabled:bg-[#fbf8f3] disabled:text-[#6e5357]"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      Paket akses
                      <select
                        disabled={editingUserIsAdmin}
                        value={editingUserIsAdmin ? 'full' : userFormAccess}
                        onChange={(e) =>
                          setUserFormAccess(e.target.value === 'full' ? 'full' : 'free')
                        }
                        className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none disabled:bg-[#fbf8f3] disabled:text-[#6e5357]"
                      >
                        <option value="free">Gratis</option>
                        <option value="full">Full Akses</option>
                      </select>
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      Metode login
                      <select
                        value={userFormProvider}
                        onChange={(e) =>
                          setUserFormProvider(
                            e.target.value === 'google' ? 'google' : 'password'
                          )
                        }
                        className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                      >
                        <option value="password">Email &amp; Password</option>
                        <option value="google">Google</option>
                      </select>
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      Status verifikasi email
                      <select
                        disabled={editingUserIsAdmin}
                        value={userFormVerified ? 'verified' : 'pending'}
                        onChange={(e) =>
                          setUserFormVerified(e.target.value === 'verified')
                        }
                        className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none disabled:bg-[#fbf8f3] disabled:text-[#6e5357]"
                      >
                        <option value="verified">Aktif (Terverifikasi)</option>
                        <option value="pending">Belum Aktivasi</option>
                      </select>
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      No. HP / WhatsApp (opsional)
                      <input
                        type="text"
                        maxLength={20}
                        value={userFormPhone}
                        onChange={(e) => setUserFormPhone(e.target.value)}
                        placeholder="08123456789"
                        className="h-10 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
                      Peran / Profesi (opsional)
                      <input
                        type="text"
                        maxLength={60}
                        value={userFormRole}
                        onChange={(e) => setUserFormRole(e.target.value)}
                        placeholder="Contoh: Kreator Konten / UMKM"
                        className="h-10 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                      />
                    </label>

                    <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10] sm:col-span-2">
                      Kota / Domisili (opsional)
                      <input
                        type="text"
                        maxLength={60}
                        value={userFormCity}
                        onChange={(e) => setUserFormCity(e.target.value)}
                        placeholder="Contoh: Bandung"
                        className="h-10 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                      />
                    </label>
                  </div>

                  {userFormError && (
                    <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
                      {userFormError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="submit"
                      disabled={userFormBusy}
                      className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
                    >
                      <UserPlus className="h-4 w-4 text-[#e3bc55]" />
                      {userFormBusy
                        ? 'Menyimpan...'
                        : editingUserUid
                          ? 'Simpan Perubahan'
                          : 'Tambah Pengguna'}
                    </button>
                    <button
                      type="button"
                      onClick={closeUserForm}
                      className="inline-flex h-10 items-center rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#6e5357] hover:bg-[#fbf8f3] whitespace-nowrap"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}

              {/* Filter + Search Bar */}
              <div className="grid gap-4 rounded-2xl border border-[#eae0d0] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#2d0a10]">
                      Daftar Pengguna Terverifikasi
                    </h2>
                    <p className="mt-0.5 text-xs text-[#6e5357]">
                      Semua akun yang sudah melewati aktivasi email, login Google, atau ditambahkan admin tercatat di sini.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={openAddUserForm}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6b1420] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
                    >
                      <UserPlus className="h-3.5 w-3.5 text-[#e3bc55]" />
                      Tambah Pengguna
                    </button>

                    <button
                      type="button"
                      onClick={handleRefreshUsersList}
                      disabled={usersRefreshing}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#eae0d0] bg-[#fbf8f3] px-3 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] disabled:opacity-60 whitespace-nowrap"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${usersRefreshing ? 'animate-spin' : ''}`} />
                      {usersRefreshing ? 'Memuat...' : 'Muat ulang'}
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eae0d0] pt-4">
                  <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[#eae0d0] bg-[#fbf8f3] p-1">
                    {(
                      [
                        { id: 'all', label: `Semua (${enrichedUsers.length})` },
                        { id: 'free', label: `Gratis (${freeCount})` },
                        { id: 'full', label: `Full Akses (${fullCount})` },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setUserFilter(tab.id)}
                        className={`h-8 rounded-lg px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                          userFilter === tab.id
                            ? 'bg-white text-[#6b1420] shadow-xs'
                            : 'text-[#6e5357] hover:text-[#2d0a10]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3 focus-within:border-[#6b1420] sm:w-72">
                    <Search className="h-4 w-4 shrink-0 text-[#8c7275]" />
                    <input
                      type="search"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Cari nama atau email..."
                      className="w-full min-w-0 bg-transparent text-xs text-[#2d0a10] placeholder:text-[#8c7275] focus:outline-none"
                    />
                  </div>
                </div>

                {userListError && (
                  <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
                    {userListError}
                  </p>
                )}

                {filteredUsers.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#eae0d0] bg-[#fbf8f3] px-5 py-10 text-center text-xs text-[#6e5357]">
                    {enrichedUsers.length === 0
                      ? 'Belum ada data pengguna terverifikasi yang tersimpan di cloud.'
                      : 'Tidak ada pengguna yang cocok dengan filter atau pencarian saat ini.'}
                  </div>
                ) : (
                  <div className="grid gap-2.5">
                    {filteredUsers.map((u) => {
                      const joinedStr = u.createdAtMs
                        ? new Date(u.createdAtMs).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })
                        : 'Baru';
                      const isRowBusy = userBusyUid === u.uid;
                      const isConfirmingDelete = confirmDeleteUid === u.uid;

                      return (
                        <div
                          key={u.uid}
                          className={`flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center ${
                            editingUserUid === u.uid
                              ? 'border-[#6b1420] bg-[#f8ecee]'
                              : 'border-[#eae0d0] bg-[#fbf8f3]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-extrabold text-[#2d0a10]">
                                {u.name}
                              </span>
                              <span aria-hidden="true" className="text-[#8c7275]">·</span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  u.emailVerified ? 'text-[#246047]' : 'text-[#9a7414]'
                                }`}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                {u.emailVerified ? 'Aktif' : 'Belum Aktivasi'} ({u.authProvider === 'google' ? 'Google' : 'Email'})
                              </span>
                              <span aria-hidden="true" className="text-[#8c7275]">·</span>
                              {u.isAdminRow ? (
                                <span className="font-bold text-[#6b1420]">Admin</span>
                              ) : u.isFull ? (
                                <span className="inline-flex items-center gap-1 font-bold text-[#9a7414]">
                                  <Crown className="h-3.5 w-3.5" />
                                  Full Akses
                                </span>
                              ) : (
                                <span className="font-bold text-[#6e5357]">Gratis</span>
                              )}
                            </div>

                            <p className="mt-1 break-all text-xs font-semibold text-[#4d2c31]">
                              {u.email}
                            </p>

                            <p className="mt-1 text-[11px] text-[#6e5357] tabular-nums">
                              Daftar {joinedStr} · {u.completedLessonsCount} materi selesai
                              {u.role ? ` · ${u.role}` : ''}
                              {u.city ? ` · ${u.city}` : ''}
                              {u.phone ? ` · ${u.phone}` : ''}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            {!u.isAdminRow &&
                              (u.isFull ? (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleQuickRevokeUser(u)}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#eae0d0] bg-white px-3 text-xs font-bold text-[#932e4c] hover:bg-[#fff0f2] disabled:opacity-60 whitespace-nowrap"
                                >
                                  {isRowBusy ? 'Memproses...' : 'Kembalikan ke Gratis'}
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => handleQuickGrantUser(u)}
                                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6b1420] px-3 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
                                >
                                  <Crown className="h-3.5 w-3.5 text-[#e3bc55]" />
                                  {isRowBusy ? 'Memproses...' : 'Aktifkan Full Akses'}
                                </button>
                              ))}

                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => openEditUserForm(u)}
                              aria-label={`Edit ${u.name}`}
                              className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-2.5 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] disabled:opacity-60 whitespace-nowrap"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                              Edit
                            </button>

                            {!u.isAdminRow &&
                              (isConfirmingDelete ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => handleConfirmDeleteUser(u)}
                                    className="inline-flex h-9 items-center rounded-lg bg-[#932e4c] px-2.5 text-xs font-bold text-white hover:bg-[#771e38] disabled:opacity-60 whitespace-nowrap"
                                  >
                                    {isRowBusy ? '...' : 'Yakin hapus'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isRowBusy}
                                    onClick={() => setConfirmDeleteUid(null)}
                                    className="inline-flex h-9 items-center rounded-lg border border-[#eae0d0] bg-white px-2.5 text-xs font-bold text-[#6e5357] hover:bg-[#fbf8f3] whitespace-nowrap"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  disabled={isRowBusy}
                                  onClick={() => setConfirmDeleteUid(u.uid)}
                                  aria-label={`Hapus ${u.name}`}
                                  title="Hapus pengguna"
                                  className="inline-grid h-9 w-9 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#932e4c] hover:bg-[#fff0f2] disabled:opacity-60"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : adminTab === 'members' ? (
        /* TAB 4: Full Access Member Whitelist */
        <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-start">
          <form
            onSubmit={handleGrantFullAccess}
            className="grid gap-4 rounded-2xl border border-[#eae0d0] bg-white p-6"
          >
            <div>
              <h2 className="text-lg font-extrabold text-[#2d0a10]">
                Aktifkan Member Full Akses
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
                Masukkan email pembeli yang sudah menyelesaikan pembayaran di Lynk.id. Saat pembeli masuk menggunakan email tersebut (baik Google maupun Email teraktivasi), seluruh kelas dan 9 kategori Produk Digital otomatis terbuka.
              </p>
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Email Pembeli
              <input
                type="email"
                required
                maxLength={120}
                value={memberEmail}
                onChange={(e) => {
                  setMemberEmail(e.target.value);
                  setMemberError('');
                  setMemberSuccess('');
                }}
                placeholder="pembeli@gmail.com"
                className="h-11 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Catatan pesanan (opsional)
              <input
                type="text"
                maxLength={140}
                value={memberNote}
                onChange={(e) => setMemberNote(e.target.value)}
                placeholder="Contoh: Order Lynk.id #1024 - Paket Full Akses"
                className="h-11 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            {memberError && (
              <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
                {memberError}
              </p>
            )}

            {memberSuccess && (
              <div className="flex items-center gap-2 rounded-xl bg-[#eaf6ee] px-4 py-3 text-xs font-bold text-[#246047]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{memberSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={memberBusy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60"
            >
              <UserPlus className="h-4 w-4 text-[#e3bc55]" />
              {memberBusy ? 'Mengaktifkan...' : 'Aktifkan Full Akses'}
            </button>
          </form>

          <div className="grid gap-3 rounded-2xl border border-[#eae0d0] bg-white p-5">
            <h3 className="text-base font-extrabold text-[#2d0a10]">
              Daftar Whitelist Full Akses ({fullAccessMembers.length})
            </h3>
            {fullAccessMembers.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#6e5357]">
                Belum ada email pembeli yang ditambahkan. Pengguna yang mendaftar gratis tanpa email di daftar ini hanya bisa mengakses E-Course KELAS EDITING TIKTOK dan 3 kategori Produk Digital gratis.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {fullAccessMembers.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-[#eae0d0] bg-[#fbf8f3] p-3.5"
                  >
                    <div className="min-w-0">
                      <p className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#246047]">
                        <Crown className="h-3 w-3 text-[#9a7414]" />
                        Full Akses Aktif
                      </p>
                      <p className="mt-0.5 truncate text-sm font-extrabold text-[#2d0a10]">
                        {m.email}
                      </p>
                      {m.note && (
                        <p className="mt-0.5 text-[11px] text-[#6e5357]">{m.note}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeFullAccess(m)}
                      aria-label={`Cabut akses ${m.email}`}
                      title="Cabut Full Akses"
                      className="inline-grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#932e4c] hover:bg-[#fff0f2]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 5: Social Media Promo Downloads */
        (() => {
          const promoAssets = [
            {
              id: 'feed-1x1',
              label: 'Feed Kotak (1:1)',
              channels: 'Instagram Feed · Facebook · Threads',
              fileName: 'promo-mesin-digital-feed-1x1.jpg',
              src: promoFeedImg,
              aspectClass: 'aspect-square',
              caption:
                'Masih cari tools, eCourse, dan aset digital secara terpisah? Sekarang semua sudah rapi di 1 portal: Mesin Digital!\n\n✅ Daftar GRATIS (aktivasi email): langsung dapat akses E-Course Editing TikTok + 3 kategori (Direktori AI, Portofolio, Video & Referensi).\n👑 Upgrade FULL AKSES: buka 1.422+ koleksi (14 Tools Web, 14 eBook, 123 eCourse, 371 Aset Digital & Bonus).\n\nCoba gratis sekarang di: https://aset-digital.netlify.app',
            },
            {
              id: 'story-9x16',
              label: 'Story & Reels (9:16)',
              channels: 'IG Story · TikTok · Status WhatsApp',
              fileName: 'promo-mesin-digital-story-9x16.jpg',
              src: promoStoryImg,
              aspectClass: 'aspect-[9/16] max-h-[420px] mx-auto',
              caption:
                'Buat kamu yang lagi bangun bisnis atau konten digital, coba dulu paket GRATIS di Mesin Digital (cukup aktivasi email): langsung kebuka E-Course Editing TikTok + Direktori AI & Portofolio!\n\nMau buka semua 1.422+ produk & eCourse? Tinggal upgrade ke Full Akses.\nCek langsung di: https://aset-digital.netlify.app',
            },
            {
              id: 'banner-16x9',
              label: 'Banner Lebar (16:9)',
              channels: 'Header Facebook · X/Twitter · YouTube · Blog',
              fileName: 'promo-mesin-digital-banner-16x9.jpg',
              src: promoBannerImg,
              aspectClass: 'aspect-video',
              caption:
                'Satu Portal Lengkap untuk Tools Bisnis, eCourse Video & Aset Digital Siap Pakai. Jelajahi 1.422+ koleksi terkurasi di https://aset-digital.netlify.app — daftar gratis sekarang!',
            },
          ];

          async function handleCopyCaption(id: string, text: string) {
            try {
              await navigator.clipboard.writeText(text);
              setCopiedPromoId(id);
              onNotify('Teks caption berhasil disalin.');
              setTimeout(() => setCopiedPromoId(null), 2000);
            } catch {
              setCopiedPromoId(null);
            }
          }

          async function handleDownloadPromo(asset: (typeof promoAssets)[number]) {
            setDownloadingPromoId(asset.id);
            try {
              const ok = await downloadImageSafely({
                src: asset.src,
                fileName: asset.fileName,
                imgEl: promoImgRefs.current[asset.id] ?? null,
                mimeType: 'image/jpeg',
              });
              if (ok) {
                onNotify(`Gambar ${asset.fileName} berhasil diunduh.`);
              } else {
                onNotify('Gagal mengunduh gambar. Coba klik kanan pada gambar lalu pilih Simpan gambar.');
              }
            } finally {
              setDownloadingPromoId(null);
            }
          }

          return (
            <div className="grid gap-6">
              <div className="rounded-2xl border border-[#eae0d0] bg-white p-6">
                <h2 className="text-lg font-extrabold text-[#2d0a10]">
                  Materi Promosi Media Sosial
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
                  Unduh gambar promosi siap pakai di bawah ini untuk dibagikan di Instagram, TikTok, Status WhatsApp, Facebook, atau banner website. Kamu juga bisa langsung menyalin caption-nya.
                </p>

                <div className="mt-6 grid gap-6 lg:grid-cols-3 lg:items-start">
                  {promoAssets.map((asset) => {
                    const isDownloading = downloadingPromoId === asset.id;
                    return (
                      <article
                        key={asset.id}
                        className="flex flex-col gap-3.5 rounded-2xl border border-[#eae0d0] bg-[#fbf8f3] p-4"
                      >
                        <div>
                          <p className="text-sm font-extrabold text-[#2d0a10]">
                            {asset.label}
                          </p>
                          <p className="text-[11px] font-medium text-[#6e5357]">
                            {asset.channels}
                          </p>
                        </div>

                        <div className="overflow-hidden rounded-xl border border-[#eae0d0] bg-[#2d0a10] p-2">
                          <img
                            ref={(el) => {
                              promoImgRefs.current[asset.id] = el;
                            }}
                            src={asset.src}
                            alt={`Gambar promosi ${asset.label} Mesin Digital`}
                            referrerPolicy="no-referrer"
                            className={`w-full rounded-lg object-contain ${asset.aspectClass}`}
                          />
                        </div>

                        <div className="rounded-xl border border-[#eae0d0] bg-white p-3">
                          <p className="text-[11px] font-bold text-[#9a7414]">
                            Saran Caption
                          </p>
                          <p className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-[#4d2c31] line-clamp-5">
                            {asset.caption}
                          </p>
                        </div>

                        <div className="mt-auto grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={isDownloading}
                            onClick={() => handleDownloadPromo(asset)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#6b1420] px-3 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
                          >
                            <Download className="h-3.5 w-3.5 text-[#e3bc55]" />
                            {isDownloading ? 'Mengunduh...' : 'Unduh Gambar'}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleCopyCaption(asset.id, asset.caption)}
                            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#e3cc98] bg-white px-3 text-xs font-bold text-[#6b1420] transition-colors hover:bg-[#fbf3e2] whitespace-nowrap"
                          >
                            {copiedPromoId === asset.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-[#246047]" />
                                Tersalin
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                Salin Caption
                              </>
                            )}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()
      )}
    </section>
  );
}
