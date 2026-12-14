import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  ExternalLink,
  FileText,
  Heart,
  LayoutGrid,
  List,
  Lock,
  SearchX,
} from 'lucide-react';
import {
  CATALOG_ITEMS,
  CATALOG_SECTIONS,
  type CatalogResourceItem,
} from '../data/catalog';
import {
  UPGRADE_FULL_ACCESS_URL,
  canAccessProductSection,
  isProductSectionFree,
} from '../utils/access';
import { getSafeHref } from '../utils/url';
import type { MemberUser } from './AuthModal';

export type SelectedProductSection = 'all' | string;

interface ProductsViewProps {
  customCatalogItems?: CatalogResourceItem[];
  query: string;
  onClearQuery: () => void;
  selectedSection: SelectedProductSection;
  onSelectSection: (sectionId: SelectedProductSection) => void;
  selectedSubIndex: number;
  onSelectSubIndex: (subIndex: number) => void;
  member: MemberUser | null;
  hasFullAccess?: boolean;
  onInspectCatalogItem: (item: CatalogResourceItem) => void;
  onRequireLogin: () => void;
  onNavigateCourses: () => void;
}

const PAGE_SIZE = 24;
const FAVORITES_STORAGE_KEY = 'rb_catalog_favorites';

function loadFavorites(): Set<string> {
  try {
    const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x) => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function getPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let i = start; i <= end; i++) pages.push(i);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

function CatalogCardCover({
  item,
  isFavorite,
  onInspect,
  onToggleFavorite,
}: {
  item: CatalogResourceItem;
  isFavorite: boolean;
  onInspect: () => void;
  onToggleFavorite: () => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[11px] bg-[#2b070c]">
      <button
        type="button"
        onClick={onInspect}
        aria-label={`Lihat detail ${item.title}`}
        className="block h-full w-full text-left focus-visible:outline-offset-[-3px]"
      >
        {item.image && !imgFailed ? (
          <img
            src={item.image}
            alt={item.title}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        ) : (
          <div
            className="flex h-full w-full flex-col justify-end p-4 text-white"
            style={{
              backgroundColor: item.sectionColor,
              backgroundImage:
                'radial-gradient(circle at 85% 20%, rgba(229, 188, 91, 0.25), transparent 60%)',
            }}
          >
            <p className="font-display-serif line-clamp-2 text-sm font-bold leading-snug text-white">
              {item.title}
            </p>
          </div>
        )}
      </button>

      {/* Top-left gold category pill matching reference */}
      <span className="pointer-events-none absolute left-2.5 top-2.5 rounded-full bg-[#e5bc5b] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2d0a10] shadow-xs">
        {item.sectionName}
      </span>

      {/* Top-right favorite heart toggle */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggleFavorite();
        }}
        aria-pressed={isFavorite}
        aria-label={isFavorite ? `Hapus ${item.title} dari favorit` : `Simpan ${item.title} ke favorit`}
        className={`absolute right-2.5 top-2.5 inline-grid h-7 w-7 place-items-center rounded-full border transition-colors ${
          isFavorite
            ? 'border-[#e5bc5b] bg-[#570d14] text-[#e5bc5b]'
            : 'border-white/20 bg-black/45 text-white hover:bg-[#570d14]'
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
      </button>
    </div>
  );
}

export function ProductsView({
  customCatalogItems = [],
  query,
  onClearQuery,
  selectedSection,
  onSelectSection,
  selectedSubIndex,
  onSelectSubIndex,
  member,
  hasFullAccess = false,
  onInspectCatalogItem,
  onRequireLogin,
  onNavigateCourses,
}: ProductsViewProps) {
  const [sortBy, setSortBy] = useState<'catalog' | 'az'>('catalog');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => loadFavorites());
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const catalogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setPage(1);
  }, [selectedSection, query, selectedSubIndex, sortBy, favoritesOnly]);

  function toggleFavorite(itemId: string) {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) next.delete(itemId);
      else next.add(itemId);
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify([...next]));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }

  const allCatalogItems = useMemo(
    () => [...customCatalogItems, ...CATALOG_ITEMS],
    [customCatalogItems]
  );

  const dynamicSections = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of allCatalogItems) {
      counts.set(item.sectionId, (counts.get(item.sectionId) ?? 0) + 1);
    }
    return CATALOG_SECTIONS.map((sec) => ({
      ...sec,
      count: counts.get(sec.id) ?? 0,
    }));
  }, [allCatalogItems]);

  const totalCatalogCount = allCatalogItems.length;

  const normalizedQuery = query.trim().toLocaleLowerCase('id');
  const activeSectionMeta = dynamicSections.find((s) => s.id === selectedSection) ?? null;
  const activeSubName =
    activeSectionMeta && selectedSubIndex >= 0
      ? activeSectionMeta.subs[selectedSubIndex] ?? null
      : null;

  const filteredCatalogItems = useMemo(() => {
    let list = allCatalogItems.filter((item) => {
      if (favoritesOnly && !favoriteIds.has(item.id)) return false;
      if (activeSectionMeta && item.sectionId !== activeSectionMeta.id) return false;
      if (activeSectionMeta && selectedSubIndex >= 0 && item.subIndex !== selectedSubIndex) {
        return false;
      }
      if (!normalizedQuery) return true;
      return `${item.title} ${item.description} ${item.sectionName} ${item.subName}`
        .toLocaleLowerCase('id')
        .includes(normalizedQuery);
    });

    if (sortBy === 'az') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'id'));
    }
    return list;
  }, [
    allCatalogItems,
    favoritesOnly,
    favoriteIds,
    activeSectionMeta,
    selectedSubIndex,
    normalizedQuery,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredCatalogItems.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedCatalogItems = filteredCatalogItems.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  async function handleCopyItemUrl(item: CatalogResourceItem) {
    const absoluteUrl = item.url.startsWith('/')
      ? `${window.location.origin}${item.url}`
      : item.url;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopiedId(item.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1600);
    } catch {
      // Clipboard blocked
    }
  }

  function handleSelectSectionAndScroll(sectionId: SelectedProductSection) {
    onSelectSection(sectionId);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const showCategoryOverview =
    selectedSection === 'all' && !normalizedQuery && !favoritesOnly;
  const showCatalogGrid =
    Boolean(activeSectionMeta) || Boolean(normalizedQuery) || favoritesOnly;

  return (
    <div className="grid gap-7">
      {/* Deep Maroon & Warm Gold Hero Banner */}
      <section
        aria-labelledby="product-hero-title"
        className="relative overflow-hidden rounded-[20px] border border-[#6e1b22] bg-[#570d14] p-6 text-white shadow-sm sm:p-9 lg:px-11 lg:py-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 88% 18%, rgba(214, 132, 46, 0.36) 0%, rgba(114, 22, 29, 0.28) 44%, rgba(68, 8, 14, 0.96) 85%)',
        }}
      >
        <div className="relative z-10 max-w-3xl">
          <span className="inline-flex items-center rounded-full border border-[#e5bc5b]/45 bg-[#3a080d]/50 px-3.5 py-1 text-[10.5px] font-bold tracking-[0.14em] text-[#e5bc5b] uppercase">
            Perangkat Praktik &amp; Katalog Terindeks
          </span>

          <h1
            id="product-hero-title"
            className="font-display-serif mt-3.5 text-3xl font-bold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[42px]"
          >
            Produk Digital <span className="text-[#e5bc5b]">Terlengkap.</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#f2e5d8]/90">
            Jelajahi{' '}
            <span className="font-bold text-white tabular-nums">
              {totalCatalogCount.toLocaleString('id-ID')}
            </span>{' '}
            web tools, eBook, eCourse Download, aset desain, dan direktori AI yang tersusun rapi dalam 9 kategori.
          </p>

          {/* 3-Stat Row + Quick CTAs */}
          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div className="flex flex-wrap items-center gap-7 sm:gap-10">
              <div>
                <p className="font-display-serif text-2xl font-bold leading-none text-[#e5bc5b] tabular-nums sm:text-[28px]">
                  {totalCatalogCount}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#f2e5d8]/80">
                  Total Koleksi
                </p>
              </div>
              <div>
                <p className="font-display-serif text-2xl font-bold leading-none text-[#e5bc5b] tabular-nums sm:text-[28px]">
                  {dynamicSections.length}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#f2e5d8]/80">
                  Kategori
                </p>
              </div>
              <div>
                <p className="font-display-serif text-2xl font-bold leading-none text-[#e5bc5b] tabular-nums sm:text-[28px]">
                  {favoriteIds.size}
                </p>
                <p className="mt-1.5 text-[11px] font-medium text-[#f2e5d8]/80">
                  Favoritmu
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#e5bc5b] px-4 text-xs font-extrabold text-[#2d0a10] shadow-xs transition-colors duration-150 hover:bg-[#d8ab43] whitespace-nowrap shrink-0"
              >
                Jelajahi kategori
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              {!member && (
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e5bc5b]/45 bg-white/10 px-4 text-xs font-bold text-white transition-colors duration-150 hover:bg-white/15 whitespace-nowrap shrink-0"
                >
                  Masuk untuk membuka akses
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Workspace */}
      <section ref={catalogRef} aria-labelledby="product-catalog-title" className="scroll-mt-20 grid gap-5">
        {/* Category Header & Toolbar */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            {(selectedSection !== 'all' || favoritesOnly) && (
              <div className="mb-1.5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setFavoritesOnly(false);
                    onSelectSection('all');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#570d14] hover:underline"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Semua kategori
                </button>
                {activeSectionMeta && activeSubName && (
                  <button
                    type="button"
                    onClick={() => onSelectSubIndex(-1)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9a7414] hover:underline"
                  >
                    Semua di {activeSectionMeta.name}
                  </button>
                )}
              </div>
            )}
            <h2
              id="product-catalog-title"
              className="font-display-serif text-2xl font-bold tracking-tight text-[#2d0a10] sm:text-[28px]"
            >
              {favoritesOnly
                ? 'Koleksi Favoritmu'
                : normalizedQuery
                  ? 'Hasil pencarian produk'
                  : activeSectionMeta
                    ? activeSubName
                      ? `${activeSectionMeta.name} · ${activeSubName}`
                      : activeSectionMeta.name
                    : 'Jelajahi per Kategori'}
            </h2>
            <p className="mt-1 text-xs text-[#6e5357] sm:text-[13px]">
              {favoritesOnly
                ? `Menampilkan ${filteredCatalogItems.length} item favorit yang kamu simpan.`
                : normalizedQuery
                  ? `Menampilkan hasil yang cocok dengan "${query.trim()}".`
                  : activeSectionMeta
                    ? `${activeSectionMeta.desc} — Menampilkan ${filteredCatalogItems.length.toLocaleString('id-ID')} item`
                    : 'Pilih kategori produk digital di bawah atau gunakan menu kiri untuk langsung menyaring.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                favoritesOnly
                  ? 'border-[#570d14] bg-[#570d14] text-[#e5bc5b]'
                  : 'border-[#e6dbc8] bg-white text-[#2d0a10] hover:border-[#d4be96] hover:bg-[#fbf3dc]'
              }`}
            >
              <Heart className={`h-3.5 w-3.5 ${favoritesOnly ? 'fill-current' : 'text-[#570d14]'}`} />
              Favorit
              {favoriteIds.size > 0 && (
                <span className="font-mono-code text-[11px] tabular-nums opacity-85">
                  ({favoriteIds.size})
                </span>
              )}
            </button>

            {showCatalogGrid && (
              <>
                <select
                  aria-label="Urutkan item katalog"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'catalog' | 'az')}
                  className="h-9 rounded-full border border-[#e6dbc8] bg-white px-4 text-xs font-bold text-[#2d0a10] focus:border-[#570d14] focus:outline-none"
                >
                  <option value="catalog">Urutan Asli</option>
                  <option value="az">Nama A–Z</option>
                </select>

                <div className="flex items-center rounded-full border border-[#e6dbc8] bg-white p-0.5">
                  <button
                    type="button"
                    aria-pressed={viewMode === 'grid'}
                    aria-label="Tampilan kartu"
                    onClick={() => setViewMode('grid')}
                    className={`inline-grid h-8 w-8 place-items-center rounded-full transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[#570d14] text-[#e5bc5b]'
                        : 'text-[#6e5357] hover:text-[#2d0a10]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'list'}
                    aria-label="Tampilan daftar"
                    onClick={() => setViewMode('list')}
                    className={`inline-grid h-8 w-8 place-items-center rounded-full transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#570d14] text-[#e5bc5b]'
                        : 'text-[#6e5357] hover:text-[#2d0a10]'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* 9-Category Directory Grid (Shown on Default "Semua Kategori" overview) */}
        {showCategoryOverview && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dynamicSections.map((sec) => {
              const secFree = isProductSectionFree(sec.id);
              const secUnlocked = canAccessProductSection(sec.id, member, hasFullAccess);
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSelectSectionAndScroll(sec.id)}
                  className="group flex flex-col rounded-[16px] border border-[#e6dbc8] bg-white p-5 text-left shadow-[0_2px_10px_rgba(45,10,16,0.03)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#d4be96] hover:shadow-md"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="font-mono-code grid h-9 w-9 place-items-center rounded-xl text-xs font-bold text-white shadow-xs"
                      style={{ backgroundColor: sec.col }}
                    >
                      {sec.code}
                    </span>
                    <div className="flex items-center gap-2">
                      {secFree ? (
                        <span className="rounded-full bg-[#eaf6ee] px-2.5 py-0.5 text-[10.5px] font-bold text-[#246047]">
                          Gratis
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf3dc] px-2.5 py-0.5 text-[10.5px] font-bold text-[#9a7414]">
                          {!secUnlocked && <Lock className="h-3 w-3" />}
                          Full Akses
                        </span>
                      )}
                      <span className="font-mono-code text-xs font-semibold text-[#6e5357] tabular-nums">
                        {sec.count} item
                      </span>
                    </div>
                  </div>
                  <h3 className="font-display-serif mt-3.5 text-[18px] font-bold text-[#2d0a10] group-hover:text-[#570d14]">
                    {sec.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6e5357]">
                    {sec.desc}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-extrabold text-[#570d14]">
                    Jelajahi kategori
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Categorized Radena Catalog Section */}
        {showCatalogGrid && (
          <div className="grid gap-4">
            {/* Guest / Free Tier Access Notice */}
            {!member && filteredCatalogItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3cc98] bg-[#fbf3dc] px-4 py-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#570d14]">
                  <Lock className="h-4 w-4 shrink-0 text-[#9a7414]" />
                  <span>
                    Masuk / daftar gratis untuk membuka kategori <strong>Portofolio</strong>, <strong>Video &amp; Referensi</strong>, dan <strong>Direktori AI</strong>. Kategori lainnya khusus Member Full Akses.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="inline-flex h-8 items-center rounded-full bg-[#570d14] px-4 text-xs font-bold text-[#e5bc5b] hover:bg-[#42080e] whitespace-nowrap shrink-0"
                >
                  Masuk anggota
                </button>
              </div>
            )}

            {member &&
              !hasFullAccess &&
              filteredCatalogItems.some((it) => !isProductSectionFree(it.sectionId)) && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e3cc98] bg-[#fbf3dc] px-4 py-3.5 text-xs">
                  <div className="flex items-start gap-2.5 text-[#570d14]">
                    <Crown className="mt-0.5 h-4 w-4 shrink-0 text-[#9a7414]" />
                    <div className="grid gap-0.5">
                      <span className="font-extrabold">
                        Kategori khusus Member Full Akses
                      </span>
                      <span className="text-[#6e5357]">
                        Akun Gratis hanya dapat membuka kategori <strong>Portofolio</strong>, <strong>Video &amp; Referensi</strong>, dan <strong>Direktori AI</strong>. Upgrade untuk membuka seluruh kategori &amp; semua kelas.
                      </span>
                    </div>
                  </div>
                  <a
                    href={UPGRADE_FULL_ACCESS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#570d14] px-4 text-xs font-bold text-[#e5bc5b] shadow-xs hover:bg-[#42080e] whitespace-nowrap shrink-0"
                  >
                    Beli Full Akses
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

            {/* Items Grid or List */}
            {paginatedCatalogItems.length > 0 ? (
              viewMode === 'grid' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {paginatedCatalogItems.map((item) => {
                    const isCopied = copiedId === item.id;
                    const isFav = favoriteIds.has(item.id);
                    const itemUnlocked = canAccessProductSection(
                      item.sectionId,
                      member,
                      hasFullAccess
                    );
                    return (
                      <article
                        key={item.id}
                        className="group flex flex-col rounded-[16px] border border-[#e6dbc8] bg-white p-2.5 shadow-[0_2px_10px_rgba(45,10,16,0.04)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[#d4be96] hover:shadow-md"
                      >
                        <CatalogCardCover
                          item={item}
                          isFavorite={isFav}
                          onInspect={() => onInspectCatalogItem(item)}
                          onToggleFavorite={() => toggleFavorite(item.id)}
                        />

                        <div className="flex flex-1 flex-col px-2 pt-3 pb-1.5">
                          <h4 className="font-display-serif line-clamp-2 text-[16px] font-bold leading-snug text-[#2d0a10]">
                            <button
                              type="button"
                              onClick={() => onInspectCatalogItem(item)}
                              className="text-left transition-colors hover:text-[#570d14]"
                            >
                              {item.title}
                            </button>
                          </h4>

                          <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[#6e5357]">
                            {item.description}
                          </p>

                          <p className="mt-2 truncate text-[10.5px] font-semibold text-[#9a7414]">
                            {item.subName}
                          </p>

                          <div className="mt-auto flex items-center justify-between gap-2 pt-3.5">
                            <button
                              type="button"
                              onClick={() => onInspectCatalogItem(item)}
                              className="inline-flex items-center gap-1 text-xs font-extrabold text-[#570d14] hover:underline whitespace-nowrap shrink-0"
                            >
                              Lihat detail
                              <ArrowRight className="h-3 w-3" />
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {itemUnlocked ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyItemUrl(item)}
                                    aria-label={`Salin tautan ${item.title}`}
                                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#e6dbc8] bg-[#fbf7ec] px-2.5 text-[11px] font-bold text-[#2d0a10] transition-colors hover:border-[#d4be96] hover:bg-[#f6eedb] whitespace-nowrap shrink-0"
                                  >
                                    {isCopied ? (
                                      <Check className="h-3 w-3 text-[#246047]" />
                                    ) : (
                                      <Copy className="h-3 w-3 text-[#6e5357]" />
                                    )}
                                    {isCopied ? 'Tersalin' : 'Salin Link'}
                                  </button>
                                  <a
                                    href={getSafeHref(item.url)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Buka ${item.title}`}
                                    title={item.isPdf ? 'Buka PDF' : 'Buka tautan'}
                                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#570d14] px-3 text-[11px] font-bold text-[#e5bc5b] transition-colors hover:bg-[#42080e] whitespace-nowrap shrink-0"
                                  >
                                    {item.isPdf ? (
                                      <FileText className="h-3 w-3" />
                                    ) : (
                                      <ExternalLink className="h-3 w-3" />
                                    )}
                                    {item.isPdf ? 'PDF' : 'Buka'}
                                  </a>
                                </>
                              ) : member ? (
                                <a
                                  href={UPGRADE_FULL_ACCESS_URL}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#e3cc98] bg-[#fbf3dc] px-3 text-[11px] font-bold text-[#570d14] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap shrink-0"
                                >
                                  <Crown className="h-3 w-3 text-[#9a7414]" />
                                  Full Akses
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  onClick={onRequireLogin}
                                  className="inline-flex h-8 items-center gap-1 rounded-full border border-[#e3cc98] bg-[#fbf3dc] px-3 text-[11px] font-bold text-[#570d14] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap shrink-0"
                                >
                                  <Lock className="h-3 w-3" />
                                  Buka akses
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="grid gap-2">
                  {paginatedCatalogItems.map((item) => {
                    const isCopied = copiedId === item.id;
                    const isFav = favoriteIds.has(item.id);
                    const itemUnlocked = canAccessProductSection(
                      item.sectionId,
                      member,
                      hasFullAccess
                    );
                    return (
                      <article
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-[#e6dbc8] bg-white px-4 py-3.5 shadow-[0_2px_8px_rgba(45,10,16,0.03)] sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#6e5357]">
                            <span className="rounded-full bg-[#e5bc5b] px-2 py-0.5 text-[10px] font-extrabold text-[#2d0a10]">
                              {item.sectionName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.subName}</span>
                          </div>
                          <h4 className="font-display-serif mt-1.5 truncate text-[16px] font-bold text-[#2d0a10]">
                            <button
                              type="button"
                              onClick={() => onInspectCatalogItem(item)}
                              className="text-left hover:text-[#570d14]"
                            >
                              {item.title}
                            </button>
                          </h4>
                          <p className="mt-0.5 truncate text-xs text-[#6e5357]">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(item.id)}
                            aria-pressed={isFav}
                            aria-label={isFav ? `Hapus favorit ${item.title}` : `Favoritkan ${item.title}`}
                            className={`inline-grid h-9 w-9 place-items-center rounded-full border transition-colors ${
                              isFav
                                ? 'border-[#570d14] bg-[#570d14] text-[#e5bc5b]'
                                : 'border-[#e6dbc8] bg-white text-[#6e5357] hover:text-[#570d14]'
                            }`}
                          >
                            <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} />
                          </button>

                          <button
                            type="button"
                            onClick={() => onInspectCatalogItem(item)}
                            className="inline-flex h-9 items-center rounded-full border border-[#e6dbc8] px-3.5 text-xs font-bold text-[#2d0a10] hover:border-[#d4be96] hover:text-[#570d14] whitespace-nowrap"
                          >
                            Lihat detail
                          </button>

                          {itemUnlocked ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopyItemUrl(item)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e6dbc8] bg-[#fbf7ec] px-3.5 text-xs font-bold text-[#6e5357] hover:text-[#570d14] whitespace-nowrap"
                              >
                                {isCopied ? (
                                  <Check className="h-3.5 w-3.5 text-[#246047]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {isCopied ? 'Tersalin' : 'Salin Link'}
                              </button>
                              <a
                                href={getSafeHref(item.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#570d14] px-4 text-xs font-bold text-[#e5bc5b] hover:bg-[#42080e] whitespace-nowrap"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                {item.isPdf ? 'PDF' : 'Buka'}
                              </a>
                            </>
                          ) : member ? (
                            <a
                              href={UPGRADE_FULL_ACCESS_URL}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e3cc98] bg-[#fbf3dc] px-4 text-xs font-bold text-[#570d14] hover:bg-[#f6ebc8] whitespace-nowrap"
                            >
                              <Crown className="h-3.5 w-3.5 text-[#9a7414]" />
                              Full Akses
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={onRequireLogin}
                              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e3cc98] bg-[#fbf3dc] px-4 text-xs font-bold text-[#570d14] hover:bg-[#f6ebc8] whitespace-nowrap"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              Masuk
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="grid justify-items-center gap-2.5 rounded-2xl border border-[#e6dbc8] bg-white px-6 py-12 text-center">
                <SearchX className="h-7 w-7 text-[#570d14]" />
                <h4 className="font-display-serif text-lg font-bold text-[#2d0a10]">
                  {favoritesOnly
                    ? 'Belum ada item favorit'
                    : 'Tidak ada item yang cocok'}
                </h4>
                <p className="max-w-sm text-sm text-[#6e5357]">
                  {favoritesOnly
                    ? 'Klik ikon hati pada kartu produk untuk menyimpannya di daftar favoritmu.'
                    : 'Coba kata kunci lain atau lihat seluruh koleksi kategori.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFavoritesOnly(false);
                    onSelectSubIndex(-1);
                    onSelectSection('all');
                    onClearQuery();
                  }}
                  className="mt-2 inline-flex h-10 items-center justify-center rounded-full border border-[#e5ced2] bg-white px-5 text-xs font-bold text-[#570d14] hover:bg-[#fbf3dc]"
                >
                  Lihat semua kategori
                </button>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <nav
                aria-label="Navigasi halaman katalog"
                className="mt-2 flex flex-wrap items-center justify-center gap-1.5"
              >
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => {
                    setPage((p) => Math.max(1, p - 1));
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  aria-label="Halaman sebelumnya"
                  className="inline-grid h-10 w-10 place-items-center rounded-full border border-[#e6dbc8] bg-white text-[#2d0a10] transition-colors hover:border-[#d4be96] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {getPageNumbers(safePage, totalPages).map((num, idx) =>
                  num === 'ellipsis' ? (
                    <span
                      key={`e-${idx}`}
                      className="px-2 text-xs font-semibold text-[#6e5357]"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={num}
                      type="button"
                      aria-current={num === safePage ? 'page' : undefined}
                      onClick={() => {
                        setPage(num);
                        catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className={`inline-grid h-10 min-w-[40px] place-items-center rounded-full border px-2 text-xs font-bold tabular-nums transition-colors ${
                        num === safePage
                          ? 'border-[#570d14] bg-[#570d14] text-[#e5bc5b]'
                          : 'border-[#e6dbc8] bg-white text-[#2d0a10] hover:border-[#d4be96]'
                      }`}
                    >
                      {num}
                    </button>
                  )
                )}

                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    setPage((p) => Math.min(totalPages, p + 1));
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  aria-label="Halaman berikutnya"
                  className="inline-grid h-10 w-10 place-items-center rounded-full border border-[#e6dbc8] bg-white text-[#2d0a10] transition-colors hover:border-[#d4be96] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </div>
        )}
      </section>

      {/* Cross-link callout to Courses */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e3cc98] bg-[#fbf3dc] p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-display-serif text-base font-bold text-[#2d0a10]">
            Ingin mempelajari teori dan praktik terstruktur?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
            Buka modul bacaan gratis di katalog kelas untuk mempelajari desain visual, menulis kreatif, dan ritme produktif.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateCourses}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e3cc98] bg-white px-5 text-xs font-extrabold text-[#570d14] transition-colors duration-150 hover:bg-[#e5bc5b] hover:text-[#2d0a10] whitespace-nowrap shrink-0"
        >
          Jelajahi kelas
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
}
