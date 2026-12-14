import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coffee,
  Compass,
  Crown,
  ExternalLink,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { HERO_IMAGE } from '../data/catalog';
import { UPGRADE_FULL_ACCESS_URL } from '../utils/access';
import type { MemberUser } from './AuthModal';

interface IntroViewProps {
  totalCatalogCount: number;
  totalCoursesCount: number;
  sectionsSummary: Array<{
    id: string;
    name: string;
    count: number;
    isFree: boolean;
  }>;
  member: MemberUser | null;
  hasFullAccess: boolean;
  onEnterProducts: (sectionId?: string) => void;
  onEnterCourses: () => void;
  onRequireAuth: (mode: 'login' | 'signup') => void;
  onOpenHelp: () => void;
  onOpenDisclaimer: () => void;
  onOpenTraktir: () => void;
}

export function IntroView({
  totalCatalogCount,
  totalCoursesCount,
  sectionsSummary,
  member,
  hasFullAccess,
  onEnterProducts,
  onEnterCourses,
  onRequireAuth,
  onOpenHelp,
  onOpenDisclaimer,
  onOpenTraktir,
}: IntroViewProps) {
  const countMap = new Map(sectionsSummary.map((s) => [s.id, s.count]));
  const toolsCount = countMap.get('tools') ?? 14;
  const ebookCount = countMap.get('ebook') ?? 14;
  const ecourseCount = countMap.get('ecourse') ?? 123;
  const asetCount = countMap.get('aset') ?? 371;
  const bonusTotal =
    (countMap.get('bonus') ?? 517) +
    (countMap.get('ai') ?? 40) +
    (countMap.get('startup') ?? 318);

  return (
    <div
      className="min-h-screen text-white"
      style={{
        backgroundColor: '#3a0910',
        backgroundImage:
          'radial-gradient(circle at 86% 24%, rgba(196, 86, 26, 0.42) 0%, rgba(107, 20, 32, 0.25) 40%, rgba(45, 10, 16, 0.96) 82%), radial-gradient(rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
        backgroundSize: '100% 100%, 22px 22px',
      }}
    >
      {/* Top Bar (3-zone contract) */}
      <header className="mx-auto flex h-[72px] w-full max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onEnterProducts();
          }}
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
        >
          <span className="grid h-9 w-9 place-items-center rounded-[10px] border border-[#e3bc55]/35 bg-[#5c101a] text-[#e3bc55] shadow-xs">
            <BookOpen className="h-[18px] w-[18px]" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-white">
            Mesin <span className="text-[#f4b41a]">Digital</span>
          </span>
        </a>

        <nav
          aria-label="Navigasi pembuka"
          className="hidden items-center gap-7 text-xs font-semibold text-white/80 md:flex"
        >
          <button
            type="button"
            onClick={() => onEnterProducts()}
            className="transition-colors hover:text-[#f4b41a] whitespace-nowrap shrink-0"
          >
            Produk Digital
          </button>
          <button
            type="button"
            onClick={onEnterCourses}
            className="transition-colors hover:text-[#f4b41a] whitespace-nowrap shrink-0"
          >
            Jelajahi Kelas
          </button>
          <button
            type="button"
            onClick={onOpenHelp}
            className="transition-colors hover:text-[#f4b41a] whitespace-nowrap shrink-0"
          >
            Bantuan
          </button>
          <button
            type="button"
            onClick={onOpenTraktir}
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#f4b41a] whitespace-nowrap shrink-0"
          >
            <Coffee className="h-3.5 w-3.5 text-[#f4b41a]" />
            Traktir Kopi
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {member ? (
            <button
              type="button"
              onClick={() => onEnterProducts()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#f4b41a] px-4 text-xs font-extrabold text-[#2d0a10] shadow-xs transition-colors hover:bg-[#e1a20e] whitespace-nowrap shrink-0"
            >
              Masuk Portal
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onRequireAuth('login')}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#f4b41a]/45 bg-[#2d0a10]/60 px-4 text-xs font-extrabold text-[#f4b41a] transition-colors hover:bg-[#f4b41a] hover:text-[#2d0a10] whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              Masuk Member
            </button>
          )}
        </div>
      </header>

      {/* Main Hero Opening */}
      <main className="mx-auto w-full max-w-[1280px] px-5 pt-6 pb-16 sm:px-8 sm:pt-12 lg:pt-14">
        <section className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          {/* Left Copy Column */}
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e5bc5b]/45 bg-[#3a080d]/50 px-3.5 py-1 text-[10.5px] font-bold tracking-[0.14em] text-[#e5bc5b] uppercase">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>
                Portal Resmi Mesin Digital · {sectionsSummary.length} Kategori &amp; {totalCoursesCount} Kelas Interaktif
              </span>
            </span>

            <h1 className="font-display-serif mt-4 max-w-2xl text-[clamp(2.15rem,4.2vw,3.55rem)] font-bold leading-[1.09] tracking-tight text-white">
              Satu Katalog Lengkap untuk{' '}
              <span className="text-[#e5bc5b]">
                Tools, Kelas Video,
              </span>{' '}
              dan Aset Digital Siap Pakai.
            </h1>

            <p className="mt-5 max-w-[560px] text-sm leading-relaxed text-white/80 sm:text-[15px]">
              Seluruh tools web produktivitas, eBook panduan, materi eCourse download, aset desain, direktori AI, hingga kelas video interaktif tersusun rapi di portal ini. Daftar gratis dengan aktivasi email untuk mengakses kelas Editing TikTok &amp; 3 kategori pilihan, atau upgrade Full Akses untuk seluruh koleksi.
            </p>

            {/* Primary Action Cluster */}
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onEnterProducts()}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#f4b41a] px-6 text-xs font-extrabold text-[#2d0a10] shadow-lg transition-colors duration-150 hover:bg-[#e1a20e] whitespace-nowrap shrink-0 sm:text-[13px]"
              >
                Jelajahi {totalCatalogCount.toLocaleString('id-ID')}+ Koleksi
                <ArrowRight className="h-4 w-4" />
              </button>

              <a
                href={UPGRADE_FULL_ACCESS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 text-xs font-bold text-white backdrop-blur-xs transition-colors duration-150 hover:bg-white/15 whitespace-nowrap shrink-0 sm:text-[13px]"
              >
                <Crown className="h-4 w-4 text-[#f4b41a]" />
                Beli Full Akses
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>

              {member ? (
                <button
                  type="button"
                  onClick={onEnterCourses}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#f4b41a]/40 bg-[#2d0a10]/55 px-5 text-xs font-bold text-[#f4b41a] transition-colors duration-150 hover:bg-[#2d0a10]/85 whitespace-nowrap shrink-0 sm:text-[13px]"
                >
                  <Compass className="h-4 w-4" />
                  Buka Jelajahi Kelas
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequireAuth('signup')}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#f4b41a]/40 bg-[#2d0a10]/55 px-5 text-xs font-bold text-[#f4b41a] transition-colors duration-150 hover:bg-[#2d0a10]/85 whitespace-nowrap shrink-0 sm:text-[13px]"
                >
                  <LogIn className="h-4 w-4" />
                  Daftar Gratis / Masuk
                </button>
              )}
            </div>

            {/* Fact-based Metrics Row */}
            <div className="mt-9 grid grid-cols-1 gap-5 border-t border-white/15 pt-6 sm:grid-cols-3">
              <div>
                <p className="text-2xl font-extrabold text-[#f4b41a] tabular-nums">
                  {totalCatalogCount.toLocaleString('id-ID')}+
                </p>
                <p className="mt-1 text-xs text-white/70">
                  Produk &amp; aset terkurasi
                </p>
              </div>

              <div>
                <p className="text-2xl font-extrabold text-white tabular-nums">
                  {sectionsSummary.length} Kategori
                </p>
                <p className="mt-1 text-xs text-white/70">
                  {totalCoursesCount > 0
                    ? `Plus ${totalCoursesCount} kelas video & materi`
                    : 'Tools, AI, eCourse & Aset'}
                </p>
              </div>

              <div>
                <p className="inline-flex items-center gap-1.5 text-2xl font-extrabold text-[#f4b41a]">
                  {member ? (
                    hasFullAccess ? (
                      <>
                        <ShieldCheck className="h-5 w-5" />
                        Full Akses
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-5 w-5" />
                        Gratis Aktif
                      </>
                    )
                  ) : (
                    <>
                      <Lock className="h-5 w-5" />
                      Member
                    </>
                  )}
                </p>
                <p className="mt-1 text-xs text-white/70">
                  {member
                    ? hasFullAccess
                      ? 'Seluruh koleksi terbuka'
                      : '1 kelas & 3 kategori gratis'
                    : 'Aktivasi email untuk akses'}
                </p>
              </div>
            </div>
          </div>

          {/* Right Showcase Card */}
          <div className="relative overflow-hidden rounded-2xl border border-[#e3bc55]/25 bg-[#1b0508] shadow-2xl">
            <div className="relative aspect-[4/3] w-full sm:aspect-[5/4]">
              <img
                src={HERO_IMAGE}
                alt="Ruang belajar kreatif Mesin Digital"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#190407]/95 via-[#190407]/45 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7">
                <p className="text-xs font-bold tracking-wide text-[#f4b41a]">
                  Ekosistem Digital Radena Agency
                </p>
                <p className="mt-1.5 text-base font-extrabold leading-snug text-white sm:text-lg tabular-nums">
                  {toolsCount} Tools Web, {ebookCount} eBook, {ecourseCount} eCourse, {asetCount} Aset Digital &amp; {bonusTotal}+ Direktori &amp; Bonus Siap Pakai
                </p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3 text-xs text-white/80">
                  <span className="font-mono-code">
                    Gratis Daftar · Full Akses via Lynk.id
                  </span>
                  <button
                    type="button"
                    onClick={() => onEnterProducts()}
                    className="inline-flex items-center gap-1 font-extrabold text-[#f4b41a] hover:underline whitespace-nowrap"
                  >
                    Buka Katalog
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Access Tier Overview & Category Preview */}
        <section className="mt-14 grid gap-6 border-t border-white/15 pt-10 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/15 bg-[#2d0a10]/70 p-6">
            <p className="text-xs font-bold text-[#f4b41a]">Paket Gratis (Aktivasi Email)</p>
            <h2 className="mt-1.5 text-xl font-extrabold text-white">
              Coba Dulu Tanpa Biaya
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/75 sm:text-[13px]">
              Daftar gratis dan aktivasi lewat tautan email atau akun Google untuk langsung membuka kelas{' '}
              <strong className="text-white">E-Course KELAS EDITING TIKTOK</strong> serta 3 kategori Produk Digital pilihan:
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {sectionsSummary
                .filter((s) => s.isFree)
                .map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => onEnterProducts(sec.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs font-bold text-white transition-colors hover:border-[#f4b41a]/50 hover:text-[#f4b41a]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#f4b41a]" />
                    <span>{sec.name}</span>
                    <span className="font-mono-code text-[11px] text-white/65 tabular-nums">
                      ({sec.count})
                    </span>
                  </button>
                ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#e3bc55]/35 bg-[#4e0e18]/80 p-6">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold text-[#f4b41a]">
              <Crown className="h-3.5 w-3.5" />
              Member Full Akses
            </p>
            <h2 className="mt-1.5 text-xl font-extrabold text-white">
              Buka Seluruh {totalCatalogCount.toLocaleString('id-ID')}+ Produk &amp; Semua Kelas
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/80 sm:text-[13px]">
              Sekali upgrade melalui Lynk.id, akunmu langsung terbuka penuh untuk seluruh kategori premium: Tools &amp; App, eBook, 123 eCourse Download, 371 Aset Digital, Extra Bonus, dan Startup Tools.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={UPGRADE_FULL_ACCESS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#f4b41a] px-4 text-xs font-extrabold text-[#2d0a10] transition-colors hover:bg-[#e1a20e] whitespace-nowrap"
              >
                Pesan Full Akses via Lynk.id
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={onEnterCourses}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/20 px-4 text-xs font-bold text-white transition-colors hover:bg-white/10 whitespace-nowrap"
              >
                Lihat Daftar Kelas
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Quiet Footer */}
        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-white/60">
          <p>© {new Date().getFullYear()} Mesin Digital · Radena Digital Agency</p>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onOpenHelp}
              className="hover:text-white transition-colors"
            >
              Pusat Bantuan
            </button>
            <button
              type="button"
              onClick={onOpenDisclaimer}
              className="hover:text-white transition-colors"
            >
              Disclaimer
            </button>
            <button
              type="button"
              onClick={onOpenTraktir}
              className="hover:text-[#f4b41a] transition-colors"
            >
              Traktir Kopi
            </button>
          </div>
        </footer>
      </main>
    </div>
  );
}
