/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signOut, type User as FirebaseUser } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Coffee,
  Compass,
  Crown,
  ExternalLink,
  GraduationCap,
  HelpCircle,
  Home,
  Lock,
  LogOut,
  Menu,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { AdminView } from './components/AdminView';
import { AuthModal, type AuthMode, type MemberUser } from './components/AuthModal';
import { CatalogItemModal } from './components/CatalogItemModal';
import { CoursesView, lessonKey } from './components/CoursesView';
import { FloatingWhatsAppContact } from './components/FloatingWhatsAppContact';
import { IntroView } from './components/IntroView';
import { ProductsView, type SelectedProductSection } from './components/ProductsView';
import { TraktirKopiModal } from './components/TraktirKopiModal';
import {
  AccountView,
  DisclaimerView,
  HelpView,
  MyLearningView,
} from './components/SecondaryViews';
import {
  CATALOG_ITEMS,
  CATALOG_SECTIONS,
  COURSES,
  type CatalogResourceItem,
  type CourseItem,
} from './data/catalog';
import { auth, checkIsAdminUser } from './firebase';
import { UPGRADE_FULL_ACCESS_URL, isProductSectionFree } from './utils/access';
import {
  checkUserHasFullAccess,
  fetchFirestoreCatalogItems,
  fetchFirestoreCourses,
  fetchFullAccessMembers,
  fetchRegisteredUsers,
  loadCloudUserAccount,
  syncCloudUserAccount,
  type FullAccessMemberItem,
  type RegisteredUserItem,
} from './utils/firebaseContent';
import {
  DEFAULT_MEMBER_PROFILE,
  loadMemberProfile,
  saveMemberProfile,
  type MemberProfile,
} from './utils/profile';
import { applyPageSeo } from './utils/seo';

type NavTab =
  | 'intro'
  | 'products'
  | 'explore'
  | 'learning'
  | 'account'
  | 'help'
  | 'disclaimer'
  | 'admin';

const PATH_BY_TAB: Record<NavTab, string> = {
  intro: '/',
  products: '/produk-digital',
  explore: '/jelajahi-kelas',
  learning: '/pembelajaran-saya',
  account: '/akun-saya',
  help: '/bantuan',
  disclaimer: '/disclaimer',
  admin: '/admin',
};

function getInitialTab(): NavTab {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/produk-digital') return 'products';
  if (path === '/jelajahi-kelas') return 'explore';
  if (path === '/pembelajaran-saya') return 'learning';
  if (path === '/akun-saya') return 'account';
  if (path === '/bantuan') return 'help';
  if (path === '/disclaimer') return 'disclaimer';
  if (path === '/admin') return 'admin';
  const params = new URLSearchParams(window.location.search);
  if (params.has('kategori')) return 'products';
  return 'intro';
}

function getInitialSection(): SelectedProductSection {
  const params = new URLSearchParams(window.location.search);
  const kat = params.get('kategori');
  if (!kat) return 'all';
  if (CATALOG_SECTIONS.some((s) => s.id === kat)) return kat;
  return 'all';
}

function getInitialSubIndex(sectionId: SelectedProductSection): number {
  if (sectionId === 'all') return -1;
  const sec = CATALOG_SECTIONS.find((s) => s.id === sectionId);
  if (!sec || sec.subs.length <= 1) return -1;
  const raw = new URLSearchParams(window.location.search).get('sub');
  if (raw === null) return -1;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= 0 && parsed < sec.subs.length ? parsed : -1;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>(getInitialTab);
  const [selectedSection, setSelectedSection] =
    useState<SelectedProductSection>(getInitialSection);
  const [selectedSubIndex, setSelectedSubIndex] = useState<number>(() =>
    getInitialSubIndex(getInitialSection())
  );
  const [expandedSidebarSection, setExpandedSidebarSection] = useState<string | null>(() => {
    const initial = getInitialSection();
    return initial !== 'all' ? initial : null;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isFirebaseAdmin, setIsFirebaseAdmin] = useState(false);
  const [hasPaidFullAccess, setHasPaidFullAccess] = useState(false);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [fullAccessMembers, setFullAccessMembers] = useState<FullAccessMemberItem[]>([]);
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUserItem[]>([]);
  const [customCourses, setCustomCourses] = useState<CourseItem[]>([]);
  const [customCatalogItems, setCustomCatalogItems] = useState<CatalogResourceItem[]>([]);

  const hasFullAccess = isFirebaseAdmin || hasPaidFullAccess;

  async function refreshCustomContent() {
    try {
      const [coursesList, catalogList] = await Promise.all([
        fetchFirestoreCourses(),
        fetchFirestoreCatalogItems(),
      ]);
      setCustomCourses(coursesList);
      setCustomCatalogItems(catalogList);
    } catch {
      // Ignore transient load error
    }
  }

  async function refreshFullAccessMembers() {
    try {
      const list = await fetchFullAccessMembers();
      setFullAccessMembers(list);
    } catch {
      setFullAccessMembers([]);
    }
  }

  async function refreshRegisteredUsers() {
    try {
      const list = await fetchRegisteredUsers();
      setRegisteredUsers(list);
    } catch {
      setRegisteredUsers([]);
    }
  }

  useEffect(() => {
    refreshCustomContent();
  }, []);

  const allCourses = [...customCourses, ...COURSES];
  const totalLessonsCount = allCourses.reduce((sum, c) => sum + c.lessons.length, 0);
  const totalCatalogCount =
    customCatalogItems.length +
    CATALOG_SECTIONS.reduce((sum, s) => sum + s.count, 0);

  const sectionCountsMap = new Map<string, number>();
  for (const s of CATALOG_SECTIONS) sectionCountsMap.set(s.id, s.count);
  for (const item of customCatalogItems) {
    sectionCountsMap.set(item.sectionId, (sectionCountsMap.get(item.sectionId) ?? 0) + 1);
  }

  const sectionSubCountsMap = new Map<string, Map<number, number>>();
  for (const item of [...CATALOG_ITEMS, ...customCatalogItems]) {
    let inner = sectionSubCountsMap.get(item.sectionId);
    if (!inner) {
      inner = new Map<number, number>();
      sectionSubCountsMap.set(item.sectionId, inner);
    }
    inner.set(item.subIndex, (inner.get(item.subIndex) ?? 0) + 1);
  }

  const [member, setMember] = useState<MemberUser | null>(() => {
    try {
      const raw = localStorage.getItem('rb_member_session');
      if (!raw) return null;
      const parsed = JSON.parse(raw) as MemberUser;
      return parsed.authSource === 'google' || parsed.authSource === 'email' ? parsed : null;
    } catch {
      return null;
    }
  });
  const [memberProfile, setMemberProfile] = useState<MemberProfile>(() => {
    try {
      const raw = localStorage.getItem('rb_member_session');
      if (!raw) return { ...DEFAULT_MEMBER_PROFILE };
      const parsed = JSON.parse(raw) as MemberUser;
      return parsed && (parsed.authSource === 'google' || parsed.authSource === 'email')
        ? loadMemberProfile(parsed.id)
        : { ...DEFAULT_MEMBER_PROFILE };
    } catch {
      return { ...DEFAULT_MEMBER_PROFILE };
    }
  });

  const [authModalMode, setAuthModalMode] = useState<AuthMode | null>(null);
  const [inspectItem, setInspectItem] = useState<CatalogResourceItem | null>(null);
  const [traktirOpen, setTraktirOpen] = useState(false);
  const [notice, setNotice] = useState<string>('');

  const [productQuery, setProductQuery] = useState('');
  const [courseQuery, setCourseQuery] = useState('');

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);

  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());

  const searchInputRef = useRef<HTMLInputElement>(null);

  function navigateTo(
    tab: NavTab,
    courseId: string | null = null,
    lessonId: string | null = null,
    sectionOverride?: SelectedProductSection,
    subOverride = -1
  ) {
    setActiveTab(tab);
    setSelectedCourseId(courseId);
    setSelectedLessonId(lessonId);
    setMobileMenuOpen(false);

    const nextSection = sectionOverride ?? (tab === 'products' ? selectedSection : 'all');
    const nextSub = sectionOverride !== undefined ? subOverride : selectedSubIndex;
    if (sectionOverride !== undefined) {
      setSelectedSection(sectionOverride);
      setSelectedSubIndex(subOverride);
      setExpandedSidebarSection(sectionOverride !== 'all' ? sectionOverride : null);
    }

    const basePath = PATH_BY_TAB[tab];
    const params = new URLSearchParams();
    if (tab === 'products' && nextSection !== 'all') {
      params.set('kategori', nextSection);
      if (nextSub >= 0) params.set('sub', String(nextSub));
    }
    const queryStr = params.toString();
    const targetUrl = queryStr ? `${basePath}?${queryStr}` : basePath;

    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState({ tab, section: nextSection, sub: nextSub }, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectProductSection(sectionId: SelectedProductSection, subIndex = -1) {
    const cleanSub = sectionId === 'all' ? -1 : subIndex;
    setSelectedSection(sectionId);
    setSelectedSubIndex(cleanSub);
    setExpandedSidebarSection(sectionId !== 'all' ? sectionId : null);
    setActiveTab('products');
    setMobileMenuOpen(false);

    const params = new URLSearchParams();
    if (sectionId !== 'all') {
      params.set('kategori', sectionId);
      if (cleanSub >= 0) params.set('sub', String(cleanSub));
    }
    const queryStr = params.toString();
    const targetUrl = queryStr ? `/produk-digital?${queryStr}` : '/produk-digital';

    if (`${window.location.pathname}${window.location.search}` !== targetUrl) {
      window.history.pushState(
        { tab: 'products', section: sectionId, sub: cleanSub },
        '',
        targetUrl
      );
    }
  }

  useEffect(() => {
    function onPopState() {
      const nextTab = getInitialTab();
      const nextSection = getInitialSection();
      setActiveTab(nextTab);
      setSelectedSection(nextSection);
      setSelectedSubIndex(getInitialSubIndex(nextSection));
      setExpandedSidebarSection(nextSection !== 'all' ? nextSection : null);
      setSelectedCourseId(null);
      setSelectedLessonId(null);
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  async function activateVerifiedFirebaseUser(user: FirebaseUser) {
    setPendingVerificationEmail(null);

    let adminStatus = false;
    try {
      adminStatus = await checkIsAdminUser(user);
      setIsFirebaseAdmin(adminStatus);
    } catch {
      setIsFirebaseAdmin(false);
    }

    if (adminStatus) {
      void refreshFullAccessMembers();
      void refreshRegisteredUsers();
    } else {
      setFullAccessMembers([]);
      setRegisteredUsers([]);
    }

    if (user.emailVerified && user.email) {
      try {
        const paid = await checkUserHasFullAccess(user.email);
        setHasPaidFullAccess(paid);
      } catch {
        setHasPaidFullAccess(false);
      }
    } else {
      setHasPaidFullAccess(false);
    }

    try {
      const localProfile = loadMemberProfile(user.uid);
      const cloudAccount = await loadCloudUserAccount(user.uid);
      const resolvedName =
        cloudAccount?.name ||
        user.displayName?.trim() ||
        user.email?.split('@')[0] ||
        'Anggota Mesin Digital';
      const resolvedEmail = (
        user.email ||
        cloudAccount?.email ||
        ''
      ).toLowerCase();
      const mergedProfile: MemberProfile = cloudAccount?.profile
        ? {
            ...localProfile,
            ...cloudAccount.profile,
          }
        : localProfile;

      if (cloudAccount?.profile) {
        saveMemberProfile(user.uid, mergedProfile);
      }

      const authProvider: 'google' | 'password' = user.providerData.some(
        (p) => p.providerId === 'google.com'
      )
        ? 'google'
        : 'password';

      let localLessons: string[] = [];
      try {
        const rawLessons = localStorage.getItem(`rb_lessons_${user.uid}`);
        localLessons = rawLessons ? (JSON.parse(rawLessons) as string[]) : [];
      } catch {
        localLessons = [];
      }

      const mergedLessons = Array.from(
        new Set([...(cloudAccount?.completedLessons ?? []), ...localLessons])
      );

      if (
        resolvedEmail &&
        (!cloudAccount ||
          cloudAccount.emailVerified !== true ||
          cloudAccount.authProvider !== authProvider)
      ) {
        void syncCloudUserAccount(user.uid, {
          name: resolvedName,
          email: resolvedEmail,
          emailVerified: true,
          authProvider,
          profile: mergedProfile,
          completedLessons: mergedLessons,
        }).catch(() => {
          // Keep session smooth even if cloud write fails transiently
        });
      }

      const verifiedMember: MemberUser = {
        id: user.uid,
        name: resolvedName,
        email: resolvedEmail,
        joinedAt: 'Hari ini',
        avatarDataUrl: localProfile.avatarDataUrl || user.photoURL || undefined,
        authSource: authProvider === 'google' ? 'google' : 'email',
      };
      setMember(verifiedMember);
      setMemberProfile(mergedProfile);
      localStorage.setItem('rb_member_session', JSON.stringify(verifiedMember));

      if (mergedLessons.length > 0) {
        const nextSet = new Set(mergedLessons);
        setCompletedLessons(nextSet);
        localStorage.setItem(
          `rb_lessons_${user.uid}`,
          JSON.stringify([...nextSet])
        );
      }
    } catch {
      // Fallback cleanly to local session
    } finally {
      setAuthReady(true);
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setMember(null);
        localStorage.removeItem('rb_member_session');
        setIsFirebaseAdmin(false);
        setHasPaidFullAccess(false);
        setFullAccessMembers([]);
        setRegisteredUsers([]);
        setPendingVerificationEmail(null);
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        setMember(null);
        localStorage.removeItem('rb_member_session');
        setIsFirebaseAdmin(false);
        setHasPaidFullAccess(false);
        setFullAccessMembers([]);
        setRegisteredUsers([]);
        setPendingVerificationEmail((user.email || 'email-kamu').toLowerCase());
        setAuthReady(true);
        return;
      }

      await activateVerifiedFirebaseUser(user);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!member) {
      setCompletedLessons(new Set());
      setMemberProfile({ ...DEFAULT_MEMBER_PROFILE });
      return;
    }
    setMemberProfile(loadMemberProfile(member.id));
    try {
      const savedLessons = localStorage.getItem(`rb_lessons_${member.id}`);
      setCompletedLessons(savedLessons ? new Set(JSON.parse(savedLessons)) : new Set());
    } catch {
      setCompletedLessons(new Set());
    }
  }, [member]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key !== '/' ||
        authModalMode ||
        inspectItem ||
        traktirOpen ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.matches('input, textarea, select, [contenteditable]')) return;
      event.preventDefault();
      searchInputRef.current?.focus();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [authModalMode, inspectItem, traktirOpen]);

  function handleAuthSuccess(loggedInMember: MemberUser, message?: string) {
    const existingProfile = loadMemberProfile(loggedInMember.id);
    const syncedMember: MemberUser = {
      ...loggedInMember,
      avatarDataUrl: existingProfile.avatarDataUrl || loggedInMember.avatarDataUrl,
    };
    setMember(syncedMember);
    setMemberProfile(existingProfile);
    localStorage.setItem('rb_member_session', JSON.stringify(syncedMember));
    setPendingVerificationEmail(null);
    setAuthModalMode(null);
    if (message) setNotice(message);

    if (auth.currentUser?.emailVerified) {
      void activateVerifiedFirebaseUser(auth.currentUser);
    }
  }

  function handleSaveMemberProfile(updates: {
    name: string;
    email: string;
    profile: MemberProfile;
  }) {
    if (!member) return;
    const savedProfile = saveMemberProfile(member.id, updates.profile);
    const verifiedEmail = (firebaseUser?.email || member.email).toLowerCase();
    const updatedMember: MemberUser = {
      ...member,
      name: updates.name,
      email: verifiedEmail,
      avatarDataUrl: savedProfile.avatarDataUrl || undefined,
    };
    setMember(updatedMember);
    setMemberProfile(savedProfile);
    localStorage.setItem('rb_member_session', JSON.stringify(updatedMember));

    if (firebaseUser && member.id === firebaseUser.uid && firebaseUser.emailVerified) {
      const authProvider: 'google' | 'password' = firebaseUser.providerData.some(
        (p) => p.providerId === 'google.com'
      )
        ? 'google'
        : 'password';
      void syncCloudUserAccount(firebaseUser.uid, {
        name: updatedMember.name,
        email: verifiedEmail,
        emailVerified: true,
        authProvider,
        profile: savedProfile,
        completedLessons: [...completedLessons],
      }).catch(() => {
        // Local profile already saved
      });
    }

    setNotice('Profil akun kamu berhasil diperbarui.');
  }

  function handleLogout() {
    setMember(null);
    localStorage.removeItem('rb_member_session');
    if (firebaseUser) {
      void signOut(auth);
    }
    setNotice('Kamu telah keluar dari akun Mesin Digital.');
  }

  function handleToggleLesson(courseId: string, lessonId: string) {
    if (!member) {
      setAuthModalMode('login');
      return;
    }
    const key = lessonKey(courseId, lessonId);
    setCompletedLessons((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      const nextList = [...next];
      localStorage.setItem(`rb_lessons_${member.id}`, JSON.stringify(nextList));
      if (firebaseUser && member.id === firebaseUser.uid) {
        void syncCloudUserAccount(firebaseUser.uid, {
          name: member.name,
          email: member.email,
          profile: memberProfile,
          completedLessons: nextList,
        }).catch(() => {
          // Local progress already saved
        });
      }
      return next;
    });
  }

  const activeSectionObj = CATALOG_SECTIONS.find((s) => s.id === selectedSection) ?? null;
  const activeCategoryLabel = activeSectionObj?.name ?? 'Produk Digital';
  const activeSubLabel =
    activeSectionObj && selectedSubIndex >= 0
      ? activeSectionObj.subs[selectedSubIndex] ?? null
      : null;

  const isCourseDetail = activeTab === 'explore' && Boolean(selectedCourseId);
  const topbarTitle = isCourseDetail
    ? 'Detail Kelas'
    : activeTab === 'products'
      ? selectedSection === 'all'
        ? 'Produk Digital'
        : activeSubLabel
          ? `Produk Digital · ${activeCategoryLabel} · ${activeSubLabel}`
          : `Produk Digital · ${activeCategoryLabel}`
      : activeTab === 'explore'
        ? 'Jelajahi Kelas'
        : activeTab === 'learning'
          ? 'Pembelajaran Saya'
          : activeTab === 'account'
            ? 'Akun Saya'
            : activeTab === 'disclaimer'
              ? 'Disclaimer'
              : activeTab === 'admin'
                ? 'Panel Admin'
                : 'Bantuan';

  useEffect(() => {
    const activeCourse = selectedCourseId
      ? allCourses.find((c) => c.id === selectedCourseId)
      : undefined;
    const formattedTotal = totalCatalogCount.toLocaleString('id-ID');

    if (activeTab === 'intro') {
      applyPageSeo({
        title: 'Mesin Digital — Mesin Aset Digital & Kelas Kreatif',
        description: `Portal Mesin Aset Digital & Kelas Kreatif dari Radena Digital: ${formattedTotal}+ tools bisnis, eBook, eCourse, aset desain, AI & portofolio.`,
        canonicalPath: '/',
      });
      return;
    }

    if (activeTab === 'products') {
      if (selectedSection === 'all') {
        applyPageSeo({
          title: 'Katalog Produk Digital — Mesin Digital',
          description: `Jelajahi ${formattedTotal}+ koleksi Mesin Aset Digital siap pakai: tools web, eBook, eCourse, aset desain, direktori AI, dan portofolio.`,
          canonicalPath: '/produk-digital',
        });
      } else {
        const sectionTitle = activeSubLabel
          ? `${activeCategoryLabel} (${activeSubLabel}) — Mesin Digital`
          : `${activeCategoryLabel} — Mesin Digital`;
        const canonicalParams = new URLSearchParams({ kategori: selectedSection });
        if (selectedSubIndex >= 0) canonicalParams.set('sub', String(selectedSubIndex));
        applyPageSeo({
          title: sectionTitle,
          description:
            activeSectionObj?.desc ||
            `Koleksi ${activeCategoryLabel} terkurasi di portal Mesin Aset Digital Radena Digital.`,
          canonicalPath: `/produk-digital?${canonicalParams.toString()}`,
        });
      }
      return;
    }

    if (activeTab === 'explore') {
      applyPageSeo({
        title: activeCourse
          ? `${activeCourse.title} — Mesin Digital`
          : 'Jelajahi Kelas Video & Materi — Mesin Digital',
        description:
          activeCourse?.description ||
          'Belajar desain visual, editing video, dan produktivitas digital lewat kelas terstruktur di portal Mesin Digital.',
        canonicalPath: '/jelajahi-kelas',
      });
      return;
    }

    if (activeTab === 'help') {
      applyPageSeo({
        title: 'Pusat Bantuan & FAQ — Mesin Digital',
        description:
          'Panduan lengkap akses gratis, aktivasi member Full Akses, kelas video, dan penggunaan katalog Mesin Aset Digital.',
        canonicalPath: '/bantuan',
      });
      return;
    }

    if (activeTab === 'disclaimer') {
      applyPageSeo({
        title: 'Disclaimer & Ketentuan — Mesin Digital',
        description:
          'Ketentuan penggunaan katalog aset digital, tautan eksternal, dan hak cipta di portal Mesin Digital.',
        canonicalPath: '/disclaimer',
      });
      return;
    }

    applyPageSeo({
      title: `${topbarTitle} — Mesin Digital`,
      description: 'Halaman pengelolaan akun dan pembelajaran anggota Mesin Digital.',
      canonicalPath: PATH_BY_TAB[activeTab],
      noIndex: true,
    });
  }, [
    activeTab,
    selectedSection,
    selectedSubIndex,
    selectedCourseId,
    activeCategoryLabel,
    activeSubLabel,
    activeSectionObj,
    topbarTitle,
    totalCatalogCount,
    allCourses,
  ]);

  const isProductsContext = activeTab === 'products';
  const searchValue = isProductsContext ? productQuery : courseQuery;
  const searchPlaceholder = isProductsContext
    ? 'Cari produk, tools, eCourse Download...'
    : 'Cari kelas...';

  function handleSearchChange(value: string) {
    if (isProductsContext) {
      setProductQuery(value);
    } else {
      setCourseQuery(value);
      if (activeTab !== 'explore' || selectedCourseId) {
        setActiveTab('explore');
        setSelectedCourseId(null);
        setSelectedLessonId(null);
      }
    }
  }

  const memberInitials = member
    ? member.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    : '';

  const menuNav: Array<{ id: NavTab; label: string; icon: typeof Package }> = [
    { id: 'intro', label: 'Beranda', icon: Home },
    { id: 'explore', label: 'Jelajahi Kelas', icon: Compass },
    { id: 'products', label: 'Produk Digital', icon: Package },
    { id: 'learning', label: 'Pembelajaran Saya', icon: GraduationCap },
  ];

  const secondaryNav: Array<{ id: NavTab; label: string; icon: typeof User }> = [
    { id: 'account', label: 'Akun Saya', icon: User },
    { id: 'help', label: 'Bantuan', icon: HelpCircle },
    { id: 'disclaimer', label: 'Disclaimer', icon: AlertTriangle },
    ...(isFirebaseAdmin
      ? [{ id: 'admin' as const, label: 'Panel Admin', icon: ShieldCheck }]
      : []),
  ];

  const introSectionsSummary = CATALOG_SECTIONS.map((sec) => ({
    id: sec.id,
    name: sec.name,
    count: sectionCountsMap.get(sec.id) ?? sec.count,
    isFree: isProductSectionFree(sec.id),
  }));

  return (
    <div className="min-h-screen bg-[#fbf7ec] text-[#2d0a10]">
      {activeTab === 'intro' ? (
        <IntroView
          totalCatalogCount={totalCatalogCount}
          totalCoursesCount={allCourses.length}
          sectionsSummary={introSectionsSummary}
          member={member}
          hasFullAccess={hasFullAccess}
          onEnterProducts={(sectionId) =>
            navigateTo('products', null, null, sectionId ?? 'all')
          }
          onEnterCourses={() => navigateTo('explore')}
          onRequireAuth={(mode) => setAuthModalMode(mode)}
          onOpenHelp={() => navigateTo('help')}
          onOpenDisclaimer={() => navigateTo('disclaimer')}
          onOpenTraktir={() => setTraktirOpen(true)}
        />
      ) : (
        <>
          {/* Mobile Drawer Backdrop */}
          {mobileMenuOpen && (
            <button
              type="button"
              aria-label="Tutup menu samping"
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 z-30 bg-[#1f060a]/55 lg:hidden"
            />
          )}

          {/* Fixed Deep Maroon Sidebar */}
          <aside
            aria-label="Navigasi utama"
            className={`sidebar-scroll fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col overflow-x-hidden overflow-y-auto border-r border-[#3a070d] bg-[#4e0b12] px-2.5 py-4 text-[#f6eadc] transition-transform duration-200 lg:translate-x-0 ${
              mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
          >
            {/* Brand Lockup */}
            <div className="flex items-center justify-between px-1.5">
              <button
                type="button"
                onClick={() => navigateTo('intro')}
                className="flex items-center gap-2.5 rounded-lg text-left"
              >
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-[#e5bc5b]/40 bg-[#66141d] text-[#e5bc5b] shadow-xs">
                  <Sparkles className="h-[17px] w-[17px]" />
                </span>
                <span className="grid">
                  <span className="font-display-serif text-[18px] font-bold leading-tight tracking-tight text-[#e5bc5b] whitespace-nowrap">
                    Mesin Digital
                  </span>
                  <span className="text-[9.5px] font-bold tracking-[0.16em] text-[#f3e6d8]/75 uppercase whitespace-nowrap">
                    Digital Hub Portal
                  </span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Tutup menu"
                className="inline-grid h-9 w-9 place-items-center rounded-lg text-[#f3e6d8]/80 hover:bg-white/10 hover:text-white lg:hidden"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Integrated Sidebar Search Bar */}
            <div className="mt-4">
              <div className="flex h-10 items-center gap-2 rounded-xl border border-white/20 bg-[#661921]/75 px-3 transition-colors focus-within:border-[#e5bc5b] focus-within:bg-[#6d1b24]">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#f3e6d8]/65" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchValue}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  className="w-full min-w-0 bg-transparent text-xs text-white placeholder:text-[#f3e6d8]/55 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />
                {searchValue ? (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Hapus pencarian"
                    className="text-[#f3e6d8]/70 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <kbd className="font-mono-code hidden h-5 w-5 shrink-0 place-items-center rounded border border-white/20 bg-white/10 text-[10px] text-[#f3e6d8]/70 sm:grid">
                    /
                  </kbd>
                )}
              </div>
            </div>

            <nav className="mt-5 grid w-full min-w-0 gap-5" aria-label="Menu Mesin Digital">
              <div className="min-w-0">
                <p className="mb-1.5 px-2.5 text-[10.5px] font-bold tracking-[0.12em] text-[#e5bc5b]/75 uppercase">
                  Menu
                </p>
                <div className="grid min-w-0 gap-1">
                  {menuNav.map(({ id, label, icon: Icon }) => {
                    const isActive =
                      activeTab === id && (id !== 'products' || selectedSection === 'all');
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() =>
                          id === 'products'
                            ? navigateTo('products', null, null, 'all')
                            : navigateTo(id)
                        }
                        className={`flex min-h-[38px] w-full min-w-0 items-center gap-2.5 rounded-[10px] px-2.5 text-left text-[12.5px] transition-colors duration-150 whitespace-nowrap ${
                          isActive
                            ? 'bg-[#e5bc5b] font-extrabold text-[#2d0a10] shadow-xs'
                            : 'font-medium text-[#f5e8da]/90 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon
                          className={`h-[16px] w-[16px] shrink-0 ${
                            isActive ? 'text-[#4e0b12]' : 'text-[#e5bc5b]/85'
                          }`}
                        />
                        <span className="min-w-0 truncate">{label}</span>
                        {id === 'products' && (
                          <span
                            className={`font-mono-code ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                              isActive
                                ? 'bg-[#4e0b12]/15 text-[#2d0a10]'
                                : 'bg-[#38070c]/85 text-[#f3e6d8]/85'
                            }`}
                          >
                            {totalCatalogCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Categorized Digital Products Index */}
              <div className="min-w-0">
                <p className="mb-1.5 px-2.5 text-[10.5px] font-bold tracking-[0.12em] text-[#e5bc5b]/75 uppercase">
                  Kategori Produk
                </p>
                <div className="grid min-w-0 gap-1">
                  {CATALOG_SECTIONS.map((sec) => {
                    const isActive =
                      activeTab === 'products' && selectedSection === sec.id;
                    const hasSubs = sec.subs.length > 1;
                    const isExpanded = hasSubs && expandedSidebarSection === sec.id;
                    const subCounts = sectionSubCountsMap.get(sec.id);

                    return (
                      <div key={sec.id} className="min-w-0">
                        <div
                          className={`flex min-h-[36px] w-full min-w-0 items-center rounded-[10px] transition-colors ${
                            isActive
                              ? 'bg-[#e5bc5b] text-[#2d0a10] shadow-xs'
                              : 'text-[#f5e8da]/90 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          <button
                            type="button"
                            aria-current={isActive && selectedSubIndex === -1 ? 'page' : undefined}
                            onClick={() => handleSelectProductSection(sec.id, -1)}
                            className={`flex min-w-0 flex-1 items-center gap-1.5 py-1.5 pl-2.5 pr-1 text-left text-[12px] whitespace-nowrap ${
                              isActive ? 'font-extrabold' : 'font-medium'
                            }`}
                          >
                            <span
                              className={`font-mono-code w-5 shrink-0 text-[10px] font-bold ${
                                isActive ? 'text-[#4e0b12]' : 'text-[#e5bc5b]'
                              }`}
                            >
                              {sec.code}
                            </span>
                            <span className="min-w-0 truncate">{sec.name}</span>
                            {!isProductSectionFree(sec.id) && !hasFullAccess && (
                              <Lock
                                className={`h-3 w-3 shrink-0 ${
                                  isActive ? 'text-[#4e0b12]/80' : 'text-[#e5bc5b]/80'
                                }`}
                                aria-label="Khusus Member Full Akses"
                              />
                            )}
                            <span
                              className={`font-mono-code ml-auto shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                                isActive
                                  ? 'bg-[#4e0b12]/15 text-[#2d0a10]'
                                  : 'bg-[#38070c]/85 text-[#f3e6d8]/85'
                              }`}
                            >
                              {sectionCountsMap.get(sec.id) ?? sec.count}
                            </span>
                          </button>

                          {hasSubs ? (
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? 'Tutup' : 'Buka'} sub kategori ${sec.name}`}
                              onClick={() =>
                                setExpandedSidebarSection((prev) =>
                                  prev === sec.id ? null : sec.id
                                )
                              }
                              className={`mr-1 inline-grid h-6 w-6 shrink-0 place-items-center rounded-md ${
                                isActive
                                  ? 'text-[#2d0a10] hover:bg-[#4e0b12]/10'
                                  : 'text-[#f3e6d8]/75 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <ChevronDown
                                className={`h-3.5 w-3.5 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                              />
                            </button>
                          ) : (
                            <span className="w-1.5 shrink-0" />
                          )}
                        </div>

                        {isExpanded && (
                          <div className="ml-3.5 mt-1 mb-1.5 grid min-w-0 gap-0.5 border-l border-white/15 pl-2">
                            <button
                              type="button"
                              aria-current={
                                isActive && selectedSubIndex === -1 ? 'page' : undefined
                              }
                              onClick={() => handleSelectProductSection(sec.id, -1)}
                              className={`flex min-h-[30px] w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 text-left text-[11.5px] transition-colors ${
                                isActive && selectedSubIndex === -1
                                  ? 'bg-[#38070c] font-bold text-[#e5bc5b]'
                                  : 'font-medium text-[#f3e6d8]/80 hover:bg-white/10 hover:text-white'
                              }`}
                            >
                              <span className="min-w-0 truncate">Semua</span>
                              <span className="font-mono-code shrink-0 text-[10px] opacity-80 tabular-nums">
                                {sectionCountsMap.get(sec.id) ?? sec.count}
                              </span>
                            </button>

                            {sec.subs.map((subName, idx) => {
                              const isSubActive = isActive && selectedSubIndex === idx;
                              const subCount = subCounts?.get(idx) ?? 0;
                              return (
                                <button
                                  key={`${sec.id}-sub-${idx}`}
                                  type="button"
                                  aria-current={isSubActive ? 'page' : undefined}
                                  onClick={() => handleSelectProductSection(sec.id, idx)}
                                  className={`flex min-h-[30px] w-full min-w-0 items-center justify-between gap-2 rounded-lg px-2 text-left text-[11.5px] transition-colors ${
                                    isSubActive
                                      ? 'bg-[#38070c] font-bold text-[#e5bc5b]'
                                      : 'font-medium text-[#f3e6d8]/80 hover:bg-white/10 hover:text-white'
                                  }`}
                                >
                                  <span className="min-w-0 truncate">{subName}</span>
                                  <span className="font-mono-code shrink-0 text-[10px] opacity-80 tabular-nums">
                                    {subCount}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="min-w-0">
                <p className="mb-1.5 px-2.5 text-[10.5px] font-bold tracking-[0.12em] text-[#e5bc5b]/75 uppercase">
                  Lainnya
                </p>
                <div className="grid min-w-0 gap-1">
                  {secondaryNav.map(({ id, label, icon: Icon }) => {
                    const isActive = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => navigateTo(id)}
                        className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[12.5px] transition-colors duration-150 whitespace-nowrap ${
                          isActive
                            ? 'bg-[#e5bc5b] font-extrabold text-[#2d0a10] shadow-xs'
                            : 'font-medium text-[#f5e8da]/90 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        <Icon
                          className={`h-[16px] w-[16px] shrink-0 ${
                            isActive ? 'text-[#4e0b12]' : 'text-[#e5bc5b]/85'
                          }`}
                        />
                        <span className="truncate">{label}</span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setTraktirOpen(true);
                    }}
                    className="flex min-h-[38px] w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[12.5px] font-medium text-[#f5e8da]/90 transition-colors duration-150 hover:bg-white/10 hover:text-[#e5bc5b] whitespace-nowrap"
                  >
                    <Coffee className="h-[16px] w-[16px] shrink-0 text-[#e5bc5b]" />
                    <span className="truncate">Traktir Kopi</span>
                  </button>
                  {member && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex min-h-[38px] w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[12.5px] font-medium text-[#ffb8c2] transition-colors duration-150 hover:bg-white/10 hover:text-white whitespace-nowrap"
                    >
                      <LogOut className="h-[16px] w-[16px] shrink-0" />
                      <span className="truncate">Keluar</span>
                    </button>
                  )}
                </div>
              </div>
            </nav>

            <div className="mt-auto pt-6">
              <div className="side-promo rounded-[14px] border border-[#e5bc5b]/30 bg-[#3a070d]/90 p-4">
                <div className="mb-2.5 grid h-8 w-8 place-items-center rounded-lg bg-[#e5bc5b] text-[#3a070d] shadow-xs">
                  {member && !hasFullAccess ? (
                    <Crown className="h-4 w-4" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                </div>
                <strong className="block text-xs font-extrabold text-white">
                  {member
                    ? hasFullAccess
                      ? 'Progres belajarmu'
                      : 'Paket Gratis Aktif'
                    : 'Akses kelas & produk'}
                </strong>
                <p className="mt-1 text-[11px] leading-relaxed text-[#f3e6d8]/75">
                  {member
                    ? hasFullAccess
                      ? totalLessonsCount > 0
                        ? `${completedLessons.size} dari ${totalLessonsCount} pelajaran selesai.`
                        : 'Akses penuh ke seluruh kelas dan 9 kategori aktif.'
                      : 'Terbatas ke E-Course Editing TikTok & 3 kategori produk. Upgrade untuk Full Akses.'
                    : 'Daftar gratis untuk 1 kelas & 3 kategori pilihan, atau beli Full Akses.'}
                </p>
                {member && !hasFullAccess ? (
                  <a
                    href={UPGRADE_FULL_ACCESS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#e5bc5b] hover:underline whitespace-nowrap"
                  >
                    Upgrade Full Akses
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      member ? navigateTo('learning') : setAuthModalMode('signup')
                    }
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#e5bc5b] hover:underline whitespace-nowrap"
                  >
                    {member ? 'Lihat progres' : 'Daftar gratis'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <small className="mt-4 block px-1 text-[11px] text-[#f3e6d8]/55">
                © {new Date().getFullYear()} Mesin Digital
              </small>
            </div>
          </aside>

          {/* Main Workspace */}
          <div className="lg:pl-[264px]">
            {/* Slim Warm-Cream Utility Bar */}
            <header className="sticky top-0 z-20 flex h-[50px] items-center justify-between gap-4 border-b border-[#e6dbc8] bg-[#fbf7ec]/95 px-4 backdrop-blur-xs sm:px-6">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu navigasi"
                  className="inline-grid h-9 w-9 shrink-0 place-items-center rounded-lg text-[#570d14] hover:bg-[#efe6d4] lg:hidden"
                >
                  <Menu className="h-5 w-5" />
                </button>
                <span className="truncate text-xs font-bold tracking-wide text-[#570d14] sm:text-[13px]">
                  {topbarTitle}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => navigateTo('intro')}
                  className="hidden h-8 items-center gap-1.5 rounded-full border border-[#e6dbc8] bg-white px-3 text-[11.5px] font-bold text-[#570d14] transition-colors hover:border-[#d4be96] hover:bg-[#fbf3dc] sm:inline-flex whitespace-nowrap shrink-0"
                >
                  <Home className="h-3.5 w-3.5 text-[#9a7414]" />
                  Beranda
                </button>

                {member ? (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigateTo('account')}
                      className="flex h-8 items-center gap-2 rounded-full border border-[#e6dbc8] bg-white pl-1 pr-2.5 text-[11.5px] font-extrabold text-[#570d14] transition-colors duration-150 hover:border-[#d4be96] hover:bg-[#fbf3dc] whitespace-nowrap shrink-0"
                    >
                      {memberProfile.avatarDataUrl || member.avatarDataUrl ? (
                        <img
                          src={memberProfile.avatarDataUrl || member.avatarDataUrl}
                          alt={member.name}
                          referrerPolicy="no-referrer"
                          className="h-6 w-6 rounded-full object-cover"
                        />
                      ) : (
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#570d14] text-[#e5bc5b] text-[10px] font-extrabold">
                          {memberInitials || 'MD'}
                        </span>
                      )}
                      <span className="hidden max-w-[120px] truncate sm:inline">
                        {member.name}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      aria-label="Keluar dari akun"
                      title="Keluar"
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#e6dbc8] bg-white px-2.5 text-[11.5px] font-bold text-[#6e5357] transition-colors duration-150 hover:border-[#f0c7d0] hover:bg-[#fff0f2] hover:text-[#932e4c] whitespace-nowrap shrink-0"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Keluar</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setAuthModalMode('login')}
                    className="inline-flex h-8 items-center justify-center rounded-full bg-[#570d14] px-3.5 text-[11.5px] font-extrabold text-[#e5bc5b] shadow-xs transition-colors duration-150 hover:bg-[#42080e] whitespace-nowrap shrink-0"
                  >
                    Masuk
                  </button>
                )}
              </div>
            </header>

            {/* Main Content */}
            <main className="w-full px-4 pt-4 pb-24 sm:px-6 sm:pt-5 sm:pb-24">
              {pendingVerificationEmail && !member && (
                <div
                  role="status"
                  className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e3cc98] bg-[#fbf3dc] px-4 py-3 text-xs text-[#4d2c31]"
                >
                  <div>
                    <p className="font-extrabold text-[#2d0a10]">
                      Aktivasi email diperlukan untuk {pendingVerificationEmail}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6e5357]">
                      Klik tautan aktivasi di kotak masuk emailmu (cek juga folder Spam), lalu tekan tombol Verifikasi Email.
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setAuthModalMode('verify')}
                      className="inline-flex h-9 items-center rounded-lg bg-[#570d14] px-3.5 text-xs font-bold text-white hover:bg-[#42080e] whitespace-nowrap"
                    >
                      Verifikasi Email
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        void signOut(auth);
                        setPendingVerificationEmail(null);
                      }}
                      className="inline-flex h-9 items-center rounded-lg border border-[#e3cc98] bg-white px-3 text-xs font-bold text-[#6e5357] hover:text-[#932e4c] whitespace-nowrap"
                    >
                      Keluar
                    </button>
                  </div>
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-[#e3cc98] bg-[#fbf3dc] px-4 py-2.5 text-xs font-bold text-[#570d14]"
                >
                  <span>{notice}</span>
                  <button
                    type="button"
                    onClick={() => setNotice('')}
                    aria-label="Tutup pemberitahuan"
                    className="inline-grid h-7 w-7 shrink-0 place-items-center rounded-md hover:bg-white/60"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

          {activeTab === 'products' && (
            <ProductsView
              customCatalogItems={customCatalogItems}
              query={productQuery}
              onClearQuery={() => setProductQuery('')}
              selectedSection={selectedSection}
              onSelectSection={(secId) => handleSelectProductSection(secId, -1)}
              selectedSubIndex={selectedSubIndex}
              onSelectSubIndex={(subIdx) =>
                handleSelectProductSection(selectedSection, subIdx)
              }
              member={member}
              hasFullAccess={hasFullAccess}
              onInspectCatalogItem={(item) => setInspectItem(item)}
              onRequireLogin={() => setAuthModalMode('login')}
              onNavigateCourses={() => navigateTo('explore')}
            />
          )}

          {activeTab === 'explore' && (
            <CoursesView
              courses={allCourses}
              query={courseQuery}
              onClearQuery={() => setCourseQuery('')}
              member={member}
              hasFullAccess={hasFullAccess}
              completedLessons={completedLessons}
              selectedCourseId={selectedCourseId}
              selectedLessonId={selectedLessonId}
              onSelectCourse={(courseId, lessonId = null) => {
                setSelectedCourseId(courseId);
                setSelectedLessonId(lessonId);
              }}
              onToggleLesson={handleToggleLesson}
              onRequireSignup={() => setAuthModalMode('signup')}
              onNavigateProducts={() => navigateTo('products', null, null, 'all')}
              isAdmin={isFirebaseAdmin}
              firebaseUid={firebaseUser?.uid ?? null}
              onCourseUpdated={refreshCustomContent}
              onNotify={(msg) => setNotice(msg)}
            />
          )}

          {activeTab === 'learning' && (
            <MyLearningView
              courses={allCourses}
              member={member}
              hasFullAccess={hasFullAccess}
              completedLessons={completedLessons}
              onLogin={() => setAuthModalMode('login')}
              onExploreCourses={() => navigateTo('explore')}
              onExploreProducts={() => navigateTo('products', null, null, 'all')}
              onOpenCourse={(courseId) => navigateTo('explore', courseId)}
            />
          )}

          {activeTab === 'account' && (
            <AccountView
              member={member}
              hasFullAccess={hasFullAccess}
              isAdmin={isFirebaseAdmin}
              profile={memberProfile}
              completedLessonsCount={completedLessons.size}
              onSaveProfile={handleSaveMemberProfile}
              onNavigateLearning={() => navigateTo('learning')}
              onNavigateProducts={() => navigateTo('products', null, null, 'all')}
              onLogin={() => setAuthModalMode('login')}
              onLogout={handleLogout}
            />
          )}

          {activeTab === 'help' && (
            <HelpView
              hasFullAccess={hasFullAccess}
              onNavigateDisclaimer={() => navigateTo('disclaimer')}
            />
          )}

          {activeTab === 'disclaimer' && (
            <DisclaimerView onNavigateHelp={() => navigateTo('help')} />
          )}

          {activeTab === 'admin' && (
            <AdminView
              authReady={authReady}
              firebaseUser={firebaseUser}
              isAdmin={isFirebaseAdmin}
              customCourses={customCourses}
              customCatalogItems={customCatalogItems}
              registeredUsers={registeredUsers}
              fullAccessMembers={fullAccessMembers}
              onRefreshCustomContent={refreshCustomContent}
              onRefreshRegisteredUsers={refreshRegisteredUsers}
              onRefreshFullAccessMembers={refreshFullAccessMembers}
              onOpenCourse={(courseId) => navigateTo('explore', courseId)}
              onOpenCatalogSection={(secId) =>
                navigateTo('products', null, null, secId)
              }
              onNotify={(msg) => setNotice(msg)}
            />
          )}
        </main>
      </div>
        </>
      )}

      {/* Interactive Modals */}
      {authModalMode && (
        <AuthModal
          initialMode={authModalMode}
          pendingVerificationEmail={
            authModalMode === 'verify' ? pendingVerificationEmail : null
          }
          onClose={() => setAuthModalMode(null)}
          onSuccess={handleAuthSuccess}
        />
      )}

      <CatalogItemModal
        item={inspectItem}
        member={member}
        hasFullAccess={hasFullAccess}
        onClose={() => setInspectItem(null)}
        onRequireLogin={() => setAuthModalMode('login')}
      />

      <TraktirKopiModal
        open={traktirOpen}
        onClose={() => setTraktirOpen(false)}
      />

      <FloatingWhatsAppContact
        hidden={Boolean(authModalMode || inspectItem || traktirOpen)}
      />
    </div>
  );
}
