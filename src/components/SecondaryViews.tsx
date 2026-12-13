import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  ExternalLink,
  GraduationCap,
  Lock,
  LogOut,
  RotateCcw,
  Trash2,
  User,
} from 'lucide-react';
import { COURSES, FAQS, type CourseItem } from '../data/catalog';
import { UPGRADE_FULL_ACCESS_URL } from '../utils/access';
import {
  INTEREST_OPTIONS,
  LEARNING_GOAL_OPTIONS,
  ROLE_SUGGESTIONS,
  getProfileCompletion,
  isValidOptionalHttpUrl,
  resizeAvatarImage,
  type ExperienceLevel,
  type MemberProfile,
} from '../utils/profile';
import { getSafeHref } from '../utils/url';
import type { MemberUser } from './AuthModal';
import { CourseGrid, lessonKey } from './CoursesView';

export function MyLearningView({
  courses = COURSES,
  member,
  hasFullAccess = false,
  completedLessons,
  onLogin,
  onExploreCourses,
  onExploreProducts,
  onOpenCourse,
}: {
  courses?: CourseItem[];
  member: MemberUser | null;
  hasFullAccess?: boolean;
  completedLessons: Set<string>;
  onLogin: () => void;
  onExploreCourses: () => void;
  onExploreProducts: () => void;
  onOpenCourse: (courseId: string) => void;
}) {
  const activeCourses = courses.filter((course) =>
    course.lessons.some((lesson) => completedLessons.has(lessonKey(course.id, lesson.id)))
  );

  return (
    <section className="grid gap-8">
      <div>
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">Ruang Anggota</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          Pembelajaran Saya
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Pantau kelas yang sedang berjalan dan pelajaran yang sudah kamu selesaikan.
        </p>
      </div>

      {!member ? (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
          <Lock className="h-7 w-7 text-[#6b1420]" />
          <h2 className="text-lg font-extrabold text-[#2d0a10]">
            Ruang belajarmu menunggu
          </h2>
          <p className="max-w-sm text-sm text-[#6e5357]">
            Masuk untuk melihat progres kelas dan menyimpan riwayat belajarmu.
          </p>
          <button
            type="button"
            onClick={onLogin}
            className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
          >
            Masuk
          </button>
        </div>
      ) : (
        <div className="grid gap-8">
          {/* Course Progress */}
          <div>
            <h2 className="mb-4 text-lg font-extrabold text-[#2d0a10]">Progres Kelas</h2>
            {activeCourses.length > 0 ? (
              <CourseGrid
                courses={activeCourses}
                completedLessons={completedLessons}
                onOpenCourse={onOpenCourse}
                member={member}
                hasFullAccess={hasFullAccess}
              />
            ) : (
              <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-10 text-center">
                <GraduationCap className="h-7 w-7 text-[#6b1420]" />
                <h3 className="text-base font-extrabold text-[#2d0a10]">
                  {courses.length === 0 ? 'Belum ada kelas tersedia' : 'Belum ada pelajaran selesai'}
                </h3>
                <p className="max-w-sm text-sm text-[#6e5357]">
                  {courses.length === 0
                    ? 'Admin belum menambahkan materi kelas. Kamu dapat menjelajahi katalog produk digital terlebih dahulu.'
                    : 'Buka salah satu kelas dan tandai pelajaran pertamamu selesai untuk melihat progresnya di sini.'}
                </p>
                <button
                  type="button"
                  onClick={onExploreCourses}
                  className="mt-1 inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
                >
                  Jelajahi kelas
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Katalog Produk Digital */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#eae0d0] bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#2d0a10]">
                Jelajahi Katalog Produk Digital
              </p>
              <p className="mt-1 text-xs text-[#6e5357]">
                {hasFullAccess
                  ? 'Akses 9 kategori tools, eBook, eCourse Download, aset desain, dan direktori AI yang sudah terbuka untuk akunmu.'
                  : 'Akun gratis membuka 3 kategori (Portofolio, Video & Referensi, dan Direktori AI). Upgrade ke Full Akses untuk membuka semua 9 kategori.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!hasFullAccess && (
                <a
                  href={UPGRADE_FULL_ACCESS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6b1420] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
                >
                  <Crown className="h-3.5 w-3.5 text-[#e3bc55]" />
                  Upgrade Full Akses
                </a>
              )}
              <button
                type="button"
                onClick={onExploreProducts}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e5ced2] bg-white px-4 text-xs font-bold text-[#6b1420] hover:bg-[#f8ecee] whitespace-nowrap"
              >
                Buka Produk Digital
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

const EXPERIENCE_LEVELS: ExperienceLevel[] = ['Pemula', 'Menengah', 'Mahir'];

export function AccountView({
  member,
  hasFullAccess = false,
  isAdmin = false,
  profile,
  completedLessonsCount,
  onSaveProfile,
  onNavigateLearning,
  onNavigateProducts,
  onLogin,
  onLogout,
}: {
  member: MemberUser | null;
  hasFullAccess?: boolean;
  isAdmin?: boolean;
  profile: MemberProfile;
  completedLessonsCount: number;
  onSaveProfile: (updates: { name: string; email: string; profile: MemberProfile }) => void;
  onNavigateLearning: () => void;
  onNavigateProducts: () => void;
  onLogin: () => void;
  onLogout: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState(member?.name ?? '');
  const [email, setEmail] = useState(member?.email ?? '');
  const [draft, setDraft] = useState<MemberProfile>(profile);
  const [error, setError] = useState('');
  const [savedBanner, setSavedBanner] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    setName(member?.name ?? '');
    setEmail(member?.email ?? '');
    setDraft(profile);
    setError('');
  }, [member, profile]);

  const initials = (name || member?.name || 'MD')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const completion = getProfileCompletion(name, email, draft);

  const isDirty =
    member !== null &&
    (name.trim() !== member.name ||
      email.trim().toLowerCase() !== member.email.toLowerCase() ||
      JSON.stringify(draft) !== JSON.stringify(profile));

  function updateDraft<K extends keyof MemberProfile>(key: K, value: MemberProfile[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (savedBanner) setSavedBanner('');
    if (error) setError('');
  }

  function toggleInterest(label: string) {
    setDraft((prev) => {
      const exists = prev.interests.includes(label);
      return {
        ...prev,
        interests: exists
          ? prev.interests.filter((item) => item !== label)
          : [...prev.interests, label],
      };
    });
    if (savedBanner) setSavedBanner('');
  }

  async function handlePhotoUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploadingPhoto(true);
    setError('');
    setSavedBanner('');
    try {
      const dataUrl = await resizeAvatarImage(file, 240);
      setDraft((prev) => ({ ...prev, avatarDataUrl: dataUrl }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses foto profil.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  function handleReset() {
    if (!member) return;
    setName(member.name);
    setEmail(member.email);
    setDraft(profile);
    setError('');
    setSavedBanner('');
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSavedBanner('');

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (draft.phone.trim()) {
      const digitsOnly = draft.phone.replace(/[^\d]/g, '');
      if (digitsOnly.length < 8 || digitsOnly.length > 16) {
        setError('Nomor WhatsApp harus berisi 8–16 digit angka.');
        return;
      }
    }
    if (!isValidOptionalHttpUrl(draft.website)) {
      setError('URL Website / Portofolio harus diawali dengan https:// atau http://.');
      return;
    }
    if (!isValidOptionalHttpUrl(draft.socialUrl)) {
      setError('Tautan media sosial harus diawali dengan https:// atau http://.');
      return;
    }

    onSaveProfile({
      name: cleanName,
      email: cleanEmail,
      profile: draft,
    });
    setSavedBanner('Profil kamu berhasil disimpan dan diperbarui.');
  }

  const avatarPreview = draft.avatarDataUrl || '';
  const safeWebsite = draft.website.trim() ? getSafeHref(draft.website) : '#';
  const safeSocial = draft.socialUrl.trim() ? getSafeHref(draft.socialUrl) : '#';

  const summaryMetaParts = [
    draft.role.trim() || 'Anggota Gratis',
    draft.city.trim(),
    member ? `Bergabung ${member.joinedAt}` : '',
  ].filter(Boolean);

  return (
    <section className="grid gap-6">
      <div>
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">Pengaturan Akun</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          Akun Saya
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Lengkapi profil pribadi, profesi, minat kategori, dan target belajarmu di Mesin Digital.
        </p>
      </div>

      {member ? (
        <div className="grid gap-6">
          {/* Identity Header Card */}
          <div className="flex flex-col gap-5 rounded-2xl border border-[#eae0d0] bg-white p-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#e5ced2] bg-[#f8ecee]">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt={`Foto profil ${name || member.name}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="grid h-full w-full place-items-center text-lg font-extrabold text-[#6b1420]">
                    {initials || 'MD'}
                  </div>
                )}
              </div>

              <div className="min-w-0">
                <h2 className="truncate text-lg font-extrabold text-[#2d0a10]">
                  {name.trim() || member.name}
                  {draft.nickname.trim() ? ` (${draft.nickname.trim()})` : ''}
                </h2>
                <p className="mt-0.5 text-sm text-[#6e5357] break-all">
                  {email.trim() || member.email}
                </p>
                <p className="mt-1.5 text-xs font-semibold text-[#9a7414]">
                  {summaryMetaParts.join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingPhoto}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#eae0d0] bg-[#fbf8f3] px-3.5 text-xs font-bold text-[#2d0a10] transition-colors hover:border-[#d5c3a7] hover:bg-[#f6eedf] whitespace-nowrap shrink-0"
              >
                <Camera className="h-3.5 w-3.5 text-[#6b1420]" />
                {uploadingPhoto ? 'Memproses...' : avatarPreview ? 'Ganti Foto' : 'Unggah Foto'}
              </button>

              {avatarPreview && (
                <button
                  type="button"
                  onClick={() => updateDraft('avatarDataUrl', '')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#eae0d0] bg-white px-3 text-xs font-bold text-[#6e5357] transition-colors hover:border-[#f0c7d0] hover:bg-[#fff0f2] hover:text-[#932e4c] whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Foto
                </button>
              )}

              <button
                type="button"
                onClick={onLogout}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e5ced2] bg-white px-4 text-xs font-bold text-[#6b1420] transition-colors duration-150 hover:bg-[#f8ecee] whitespace-nowrap shrink-0"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            </div>
          </div>

          {/* 2-Column Main Profile Form & Account Summary */}
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
            {/* Profile Form */}
            <form
              onSubmit={handleSubmit}
              className="grid gap-6 rounded-2xl border border-[#eae0d0] bg-white p-6"
            >
              {/* Section 1: Informasi Pribadi */}
              <div className="grid gap-4">
                <div>
                  <h3 className="text-base font-extrabold text-[#2d0a10]">
                    Informasi Pribadi
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6e5357]">
                    Data dasar yang tampil pada akun anggota dan aktivitas belajarmu.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Nama Lengkap <span className="text-[#932e4c]">*</span>
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        if (savedBanner) setSavedBanner('');
                        if (error) setError('');
                      }}
                      placeholder="Contoh: Raka Pratama"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Nama Panggilan
                    <input
                      type="text"
                      maxLength={30}
                      value={draft.nickname}
                      onChange={(e) => updateDraft('nickname', e.target.value)}
                      placeholder="Contoh: Raka"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Email Terverifikasi <span className="text-[#932e4c]">*</span>
                    <input
                      type="email"
                      required
                      maxLength={120}
                      value={email}
                      readOnly={Boolean(member?.authSource === 'google' || member?.authSource === 'email')}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (savedBanner) setSavedBanner('');
                        if (error) setError('');
                      }}
                      placeholder="nama@email.com"
                      className={`h-11 w-full rounded-lg border border-[#dfd2bd] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:outline-none ${
                        member?.authSource === 'google' || member?.authSource === 'email'
                          ? 'bg-[#f3ede2] text-[#6e5357] cursor-not-allowed'
                          : 'bg-[#fbf8f3] focus:bg-white'
                      }`}
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Nomor WhatsApp
                    <input
                      type="tel"
                      maxLength={20}
                      value={draft.phone}
                      onChange={(e) => updateDraft('phone', e.target.value)}
                      placeholder="Contoh: 081234567890"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none tabular-nums"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10] sm:col-span-2">
                    Kota / Domisili
                    <input
                      type="text"
                      maxLength={60}
                      value={draft.city}
                      onChange={(e) => updateDraft('city', e.target.value)}
                      placeholder="Contoh: Bandung, Jawa Barat"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Section 2: Profesi & Bio */}
              <div className="grid gap-4 border-t border-[#eae0d0] pt-6">
                <div>
                  <h3 className="text-base font-extrabold text-[#2d0a10]">
                    Profesi & Latar Belakang
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6e5357]">
                    Membantu menyesuaikan kebutuhan materi, tools, dan aset digital yang kamu gunakan.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="grid gap-2 sm:col-span-2">
                    <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                      Profesi / Peran Saat Ini
                      <input
                        type="text"
                        maxLength={60}
                        value={draft.role}
                        onChange={(e) => updateDraft('role', e.target.value)}
                        placeholder="Ketik profesi atau pilih saran di bawah"
                        className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                      />
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {ROLE_SUGGESTIONS.map((suggestion) => {
                        const selected =
                          draft.role.trim().toLowerCase() === suggestion.toLowerCase();
                        return (
                          <button
                            key={suggestion}
                            type="button"
                            onClick={() => updateDraft('role', suggestion)}
                            className={`h-8 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                              selected
                                ? 'border-[#2d0a10] bg-[#2d0a10] text-[#e3bc55]'
                                : 'border-[#eae0d0] bg-[#fbf8f3] text-[#6e5357] hover:border-[#d5c3a7] hover:text-[#2d0a10]'
                            }`}
                          >
                            {suggestion}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Nama Bisnis / Studio / Instansi
                    <input
                      type="text"
                      maxLength={80}
                      value={draft.company}
                      onChange={(e) => updateDraft('company', e.target.value)}
                      placeholder="Opsional, contoh: Studio Karya"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <div className="grid gap-1.5">
                    <span className="text-xs font-bold text-[#2d0a10]">
                      Tingkat Pengalaman Digital
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-[#eae0d0] bg-[#fbf8f3] p-1">
                      {EXPERIENCE_LEVELS.map((lvl) => {
                        const active = draft.experienceLevel === lvl;
                        return (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() => updateDraft('experienceLevel', lvl)}
                            className={`h-9 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                              active
                                ? 'bg-[#6b1420] text-white shadow-xs'
                                : 'text-[#6e5357] hover:text-[#2d0a10]'
                            }`}
                          >
                            {lvl}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10] sm:col-span-2">
                    <span className="flex items-center justify-between gap-2">
                      <span>Bio Singkat</span>
                      <span className="font-mono-code text-[11px] font-medium text-[#8c7275] tabular-nums">
                        {draft.bio.length}/280
                      </span>
                    </span>
                    <textarea
                      rows={3}
                      maxLength={280}
                      value={draft.bio}
                      onChange={(e) => updateDraft('bio', e.target.value)}
                      placeholder="Ceritakan singkat fokus karyamu, bisnis, atau hal yang sedang kamu kembangkan."
                      className="w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] p-3.5 text-sm font-medium leading-relaxed text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Section 3: Kebutuhan Belajar & Minat Katalog */}
              <div className="grid gap-4 border-t border-[#eae0d0] pt-6">
                <div>
                  <h3 className="text-base font-extrabold text-[#2d0a10]">
                    Target Belajar & Minat Kategori
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6e5357]">
                    Tentukan fokus utama serta topik produk digital yang paling kamu butuhkan.
                  </p>
                </div>

                <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                  Target Utama di Mesin Digital
                  <select
                    value={LEARNING_GOAL_OPTIONS.includes(draft.learningGoal) ? draft.learningGoal : draft.learningGoal ? '__custom__' : ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== '__custom__') {
                        updateDraft('learningGoal', val);
                      }
                    }}
                    className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3 text-sm font-medium text-[#2d0a10] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                  >
                    <option value="">Pilih target belajar atau ketik di bawah</option>
                    {LEARNING_GOAL_OPTIONS.map((goal) => (
                      <option key={goal} value={goal}>
                        {goal}
                      </option>
                    ))}
                    {draft.learningGoal && !LEARNING_GOAL_OPTIONS.includes(draft.learningGoal) && (
                      <option value="__custom__">{draft.learningGoal}</option>
                    )}
                  </select>
                </label>

                <input
                  type="text"
                  maxLength={120}
                  value={draft.learningGoal}
                  onChange={(e) => updateDraft('learningGoal', e.target.value)}
                  placeholder="Atau tuliskan target belajarmu secara spesifik..."
                  aria-label="Target belajar spesifik"
                  className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                />

                <div className="grid gap-2">
                  <span className="text-xs font-bold text-[#2d0a10]">
                    Minat Kategori Produk & Kelas
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {INTEREST_OPTIONS.map((topic) => {
                      const active = draft.interests.includes(topic);
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => toggleInterest(topic)}
                          aria-pressed={active}
                          className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                            active
                              ? 'border-[#6b1420] bg-[#6b1420] text-white'
                              : 'border-[#eae0d0] bg-[#fbf8f3] text-[#6e5357] hover:border-[#d5c3a7] hover:text-[#2d0a10]'
                          }`}
                        >
                          {active && <Check className="h-3.5 w-3.5 text-[#e3bc55]" />}
                          {topic}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Section 4: Tautan & Portofolio */}
              <div className="grid gap-4 border-t border-[#eae0d0] pt-6">
                <div>
                  <h3 className="text-base font-extrabold text-[#2d0a10]">
                    Tautan & Portofolio
                  </h3>
                  <p className="mt-0.5 text-xs text-[#6e5357]">
                    Simpan tautan website, landing page, atau akun profesionalmu.
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Website / Portofolio
                    <input
                      type="url"
                      maxLength={200}
                      value={draft.website}
                      onChange={(e) => updateDraft('website', e.target.value)}
                      placeholder="https://portofoliomu.com"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                    Instagram / LinkedIn / TikTok
                    <input
                      type="url"
                      maxLength={200}
                      value={draft.socialUrl}
                      onChange={(e) => updateDraft('socialUrl', e.target.value)}
                      placeholder="https://instagram.com/username"
                      className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-[#fbf8f3] px-3.5 text-sm font-medium text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-[#f0c7d0] bg-[#fff0f2] px-4 py-3 text-xs font-semibold text-[#932e4c]"
                >
                  {error}
                </div>
              )}

              {savedBanner && (
                <div
                  role="status"
                  className="flex items-center gap-2 rounded-lg border border-[#c7e2cf] bg-[#eaf6ee] px-4 py-3 text-xs font-semibold text-[#246047]"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{savedBanner}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eae0d0] pt-5">
                <p className="text-xs text-[#6e5357]">
                  {isDirty
                    ? 'Ada perubahan yang belum disimpan.'
                    : draft.updatedAt
                      ? `Terakhir diperbarui ${new Date(draft.updatedAt).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}`
                      : 'Lengkapi data profil sesuai kebutuhanmu.'}
                </p>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleReset}
                    disabled={!isDirty}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#6e5357] transition-colors hover:bg-[#fbf8f3] hover:text-[#2d0a10] disabled:opacity-45 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </button>
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#510d16] whitespace-nowrap shrink-0"
                  >
                    <Check className="h-4 w-4" />
                    Simpan Profil
                  </button>
                </div>
              </div>
            </form>

            {/* Right Summary Column */}
            <aside className="grid gap-5">
              {/* Profile Completion */}
              <div className="grid gap-4 rounded-2xl border border-[#eae0d0] bg-white p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#2d0a10]">
                    Kelengkapan Profil
                  </h3>
                  <span className="font-mono-code text-sm font-bold text-[#6b1420] tabular-nums">
                    {completion.percent}%
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-[#f3eadb]">
                  <div
                    className="h-full rounded-full bg-[#6b1420] transition-all duration-200"
                    style={{ width: `${completion.percent}%` }}
                  />
                </div>

                <p className="text-xs text-[#6e5357] tabular-nums">
                  {completion.filled} dari {completion.total} informasi profil terisi.
                </p>

                {completion.missingLabels.length > 0 ? (
                  <div className="border-t border-[#eae0d0] pt-3">
                    <p className="text-[11px] font-bold text-[#8c7275]">Belum dilengkapi</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
                      {completion.missingLabels.join(' · ')}
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 border-t border-[#eae0d0] pt-3 text-xs font-bold text-[#246047]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Profil kamu sudah lengkap.</span>
                  </div>
                )}
              </div>

              {/* Membership & Learning Summary */}
              <div className="grid gap-4 rounded-2xl border border-[#eae0d0] bg-white p-5">
                <h3 className="text-sm font-extrabold text-[#2d0a10]">
                  Ringkasan Anggota
                </h3>

                <dl className="grid gap-3 border-t border-[#eae0d0] pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#6e5357]">Status Keanggotaan</dt>
                    {isAdmin ? (
                      <dd className="font-bold text-[#6b1420]">Admin</dd>
                    ) : hasFullAccess ? (
                      <dd className="inline-flex items-center gap-1 font-bold text-[#246047]">
                        <Crown className="h-3.5 w-3.5" />
                        Member Full Akses
                      </dd>
                    ) : (
                      <dd className="font-bold text-[#9a7414]">Member Gratis</dd>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#6e5357]">Level Pengalaman</dt>
                    <dd className="font-bold text-[#2d0a10]">{draft.experienceLevel}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#6e5357]">Pelajaran Selesai</dt>
                    <dd className="font-bold text-[#2d0a10] tabular-nums">
                      {completedLessonsCount} pelajaran
                    </dd>
                  </div>
                  {draft.company.trim() && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-[#6e5357]">Brand / Usaha</dt>
                      <dd className="truncate font-bold text-[#2d0a10]">{draft.company}</dd>
                    </div>
                  )}
                </dl>

                {!hasFullAccess && !isAdmin && (
                  <div className="grid gap-2.5 rounded-xl border border-[#e3cc98] bg-[#fbf3e2] p-3.5">
                    <p className="text-xs font-extrabold text-[#2d0a10]">
                      Upgrade ke Full Akses
                    </p>
                    <p className="text-[11px] leading-relaxed text-[#6e5357]">
                      Buka seluruh kelas premium dan 9 kategori Produk Digital tanpa batas.
                    </p>
                    <a
                      href={UPGRADE_FULL_ACCESS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#6b1420] px-3 text-xs font-extrabold text-white hover:bg-[#510d16] whitespace-nowrap"
                    >
                      Beli Full Akses
                      <ExternalLink className="h-3.5 w-3.5 text-[#e3bc55]" />
                    </a>
                  </div>
                )}

                {draft.interests.length > 0 && (
                  <div className="border-t border-[#eae0d0] pt-3">
                    <p className="text-[11px] font-bold text-[#8c7275]">Minat Terpilih</p>
                    <p className="mt-1 text-xs leading-relaxed font-semibold text-[#2d0a10]">
                      {draft.interests.join(' · ')}
                    </p>
                  </div>
                )}

                {(safeWebsite !== '#' || safeSocial !== '#') && (
                  <div className="grid gap-1.5 border-t border-[#eae0d0] pt-3">
                    <p className="text-[11px] font-bold text-[#8c7275]">Tautan Aktif</p>
                    {safeWebsite !== '#' && (
                      <a
                        href={safeWebsite}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6b1420] hover:underline truncate"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Website / Portofolio</span>
                      </a>
                    )}
                    {safeSocial !== '#' && (
                      <a
                        href={safeSocial}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6b1420] hover:underline truncate"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">Media Sosial</span>
                      </a>
                    )}
                  </div>
                )}

                <div className="grid gap-2 border-t border-[#eae0d0] pt-3">
                  <button
                    type="button"
                    onClick={onNavigateLearning}
                    className="inline-flex h-10 w-full items-center justify-between rounded-lg border border-[#eae0d0] bg-[#fbf8f3] px-3.5 text-xs font-bold text-[#2d0a10] transition-colors hover:border-[#d5c3a7] hover:bg-[#f6eedf] whitespace-nowrap"
                  >
                    <span>Pembelajaran Saya</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#6b1420]" />
                  </button>
                  <button
                    type="button"
                    onClick={onNavigateProducts}
                    className="inline-flex h-10 w-full items-center justify-between rounded-lg border border-[#eae0d0] bg-[#fbf8f3] px-3.5 text-xs font-bold text-[#2d0a10] transition-colors hover:border-[#d5c3a7] hover:bg-[#f6eedf] whitespace-nowrap"
                  >
                    <span>Jelajahi Produk Digital</span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#6b1420]" />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      ) : (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
          <User className="h-7 w-7 text-[#6b1420]" />
          <h2 className="text-lg font-extrabold text-[#2d0a10]">Kamu belum masuk</h2>
          <p className="max-w-sm text-sm text-[#6e5357]">
            Masuk dengan akun anggota untuk mengisi dan mengelola profil, mengunduh produk digital,
            dan menyimpan progres kelas.
          </p>
          <button
            type="button"
            onClick={onLogin}
            className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
          >
            Masuk
          </button>
        </div>
      )}
    </section>
  );
}

export function HelpView({
  hasFullAccess = false,
  onNavigateDisclaimer,
}: {
  hasFullAccess?: boolean;
  onNavigateDisclaimer?: () => void;
}) {
  return (
    <section className="grid gap-6">
      <div className="border-b border-[#eae0d0] pb-5">
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">Pusat Bantuan</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          Ada yang bisa dibantu?
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Panduan lengkap mengenai akses Gratis vs Full Akses, aktivasi pembeli lewat Google, kelas, dan katalog Produk Digital di Mesin Digital.
        </p>
      </div>

      {/* Quick Access Summary */}
      <div className="grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-[#eae0d0] bg-white p-5">
          <p className="text-xs font-bold text-[#246047]">Akun Daftar Gratis</p>
          <h2 className="mt-1 text-base font-extrabold text-[#2d0a10]">
            Akses 1 Kelas &amp; 3 Kategori Produk
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#6e5357]">
            Langsung terbuka setelah daftar atau masuk: kelas{' '}
            <strong className="text-[#2d0a10]">E-Course KELAS EDITING TIKTOK</strong> serta
            kategori <strong className="text-[#2d0a10]">Portofolio</strong>,{' '}
            <strong className="text-[#2d0a10]">Video &amp; Referensi</strong>, dan{' '}
            <strong className="text-[#2d0a10]">Direktori AI</strong>.
          </p>
        </div>

        <div className="rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] p-5">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9a7414]">
            <Crown className="h-3.5 w-3.5" />
            Member Full Akses
          </p>
          <h2 className="mt-1 text-base font-extrabold text-[#2d0a10]">
            Buka Semua Kelas &amp; 9 Kategori Penuh
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#4d2c31]">
            Membuka semua kelas interaktif beserta 6 kategori premium lainnya. Aktif otomatis saat masuk dengan akun Google yang terdaftar setelah pemesanan.
          </p>
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="grid max-w-4xl gap-2.5">
        {FAQS.map((faq) => (
          <details
            key={faq.question}
            className="group rounded-2xl border border-[#eae0d0] bg-white px-5"
          >
            <summary className="flex min-h-[54px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-extrabold text-[#2d0a10] [&::-webkit-details-marker]:hidden">
              <span>{faq.question}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#6e5357] transition-transform duration-150 group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-sm leading-relaxed text-[#6e5357]">{faq.answer}</p>
          </details>
        ))}
      </div>

      {/* Bottom Action Callout */}
      <div className="flex max-w-4xl flex-col items-start justify-between gap-4 rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-extrabold text-[#2d0a10]">
            {hasFullAccess
              ? 'Status akunmu sudah Full Akses'
              : 'Ingin membuka semua kelas & 9 kategori Produk Digital?'}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
            {hasFullAccess
              ? 'Pelajari juga ketentuan penggunaan materi dan tautan pihak ketiga pada halaman Disclaimer.'
              : 'Lakukan pemesanan Full Akses melalui Lynk.id menggunakan email Google aktifmu, atau baca ketentuan di Disclaimer.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!hasFullAccess && (
            <a
              href={UPGRADE_FULL_ACCESS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6b1420] px-4 text-xs font-extrabold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
            >
              Beli Full Akses
              <ExternalLink className="h-3.5 w-3.5 text-[#e3bc55]" />
            </a>
          )}
          {onNavigateDisclaimer && (
            <button
              type="button"
              onClick={onNavigateDisclaimer}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e3cc98] bg-white px-4 text-xs font-extrabold text-[#6b1420] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap"
            >
              Baca Disclaimer
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

const DISCLAIMER_ITEMS: Array<{ number: string; title: string; body: string }> = [
  {
    number: '01.',
    title: 'Bukan jaminan kesuksesan.',
    body: 'Semua materi dan produk di Mesin Digital (kelas, eCourse, tools, eBook, template, direktori AI, dan aset digital) hanyalah alat bantu belajar dan kerja. Tidak ada satu pun produk yang menjamin kesuksesan, penghasilan, atau hasil tertentu. Berhasil atau tidaknya kembali kepada usaha, konsistensi, strategi, dan keputusan masing-masing pengguna.',
  },
  {
    number: '02.',
    title: 'Asal produk beragam.',
    body: 'Sebagian produk di portal ini adalah hasil kreasi kami sendiri, dan sebagian lainnya merupakan produk kurasi maupun pembelian lisensi dari pihak ketiga. Hak cipta dan ketentuan penggunaan tetap mengikuti masing-masing pemilik aslinya.',
  },
  {
    number: '03.',
    title: 'Sebagian besar produk berasal dari tautan luar.',
    body: 'Banyak materi dan aset di sini disimpan atau dikelola di situs dan layanan pihak lain (seperti Google Drive, Notion, YouTube, dan platform eksternal lainnya), sehingga ketersediaannya tidak sepenuhnya berada di bawah kendali kami.',
  },
  {
    number: '04.',
    title: 'Tautan bisa rusak atau hilang.',
    body: 'Jika sewaktu-waktu ada tautan yang mati (broken link), hilang, dipindahkan, dibatasi aksesnya, atau dihapus oleh pemilik layanan asalnya, hal tersebut berada di luar kendali kami. Mohon dimaklumi dan silakan laporkan melalui menu Bantuan bila menemukannya.',
  },
  {
    number: '05.',
    title: 'Penyalahgunaan adalah tanggung jawab pengguna.',
    body: 'Segala bentuk penyalahgunaan produk, alat, maupun materi yang tersedia di portal ini bukan merupakan tanggung jawab Mesin Digital, melainkan sepenuhnya menjadi tanggung jawab pengguna.',
  },
  {
    number: '06.',
    title: 'Gunakan dengan bijak.',
    body: 'Gunakan seluruh produk sesuai aturan hukum yang berlaku, termasuk menghormati hak cipta, batas penggunaan pribadi/komersial, serta ketentuan lisensi dari masing-masing pemilik produk.',
  },
  {
    number: '07.',
    title: 'Ketentuan akun Gratis & Full Akses.',
    body: 'Pendaftaran gratis hanya membuka E-Course KELAS EDITING TIKTOK serta 3 kategori Produk Digital (Portofolio, Video & Referensi, dan Direktori AI). Akses penuh seluruh kelas dan 9 kategori hanya aktif untuk anggota berbayar yang masuk menggunakan email Google terdaftar saat pembelian.',
  },
  {
    number: '08.',
    title: 'Pembaruan katalog & materi berkala.',
    body: 'Daftar kelas, materi pelajaran, direktori AI, dan item katalog dapat ditambah, diperbarui, atau disesuaikan sewaktu-waktu oleh pengelola untuk menjaga kualitas serta relevansi portal.',
  },
];

export function DisclaimerView({
  onNavigateHelp,
}: {
  onNavigateHelp?: () => void;
}) {
  return (
    <section className="grid gap-6">
      <div className="border-b border-[#eae0d0] pb-5">
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">
          Penafian &amp; Ketentuan Penggunaan
        </p>
        <h1 className="mt-1.5 flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          <AlertTriangle className="h-7 w-7 shrink-0 text-[#d97706]" aria-hidden="true" />
          <span>Disclaimer (Penafian)</span>
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Mohon dibaca sebentar ya, supaya kita sama-sama paham sebelum menggunakan materi dan produk di Mesin Digital.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {DISCLAIMER_ITEMS.map((item) => (
          <article
            key={item.number}
            className="flex flex-col rounded-2xl border border-[#eae0d0] bg-white p-6"
          >
            <h2 className="flex items-baseline gap-2 text-base font-extrabold tracking-tight text-[#2d0a10]">
              <span className="font-mono-code text-xs font-bold text-[#9a7414] tabular-nums shrink-0">
                {item.number}
              </span>
              <span>{item.title}</span>
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#6e5357]">{item.body}</p>
          </article>
        ))}
      </div>

      {onNavigateHelp && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] p-5 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-extrabold text-[#2d0a10]">
              Ada pertanyaan atau menemukan tautan bermasalah?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
              Cek panduan penggunaan, info aktivasi Full Akses, dan pertanyaan umum di Pusat Bantuan.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateHelp}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e3cc98] bg-white px-4 text-xs font-extrabold text-[#6b1420] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap shrink-0"
          >
            Buka Pusat Bantuan
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </section>
  );
}

