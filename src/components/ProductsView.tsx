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
  Download,
  ExternalLink,
  FileText,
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

function CatalogCardCover({ item }: { item: CatalogResourceItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.image && !imgFailed) {
    return (
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#2b070c]">
        <img
          src={item.image}
          alt={item.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <span className="font-mono-code absolute left-2.5 top-2.5 rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white/90">
          {item.sectionCode}
        </span>
      </div>
    );
  }

  return (
    <div
      className="relative flex aspect-[16/9] w-full flex-col justify-between overflow-hidden p-4 text-white"
      style={{ backgroundColor: item.sectionColor }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono-code rounded bg-black/25 px-1.5 py-0.5 text-[10px] font-semibold text-[#f5df9c]">
          {item.sectionCode}
        </span>
        {item.isPdf && (
          <span className="font-mono-code text-[10px] font-semibold text-white/85">
            PDF
          </span>
        )}
      </div>
      <p className="line-clamp-2 text-sm font-extrabold leading-snug text-white">
        {item.title}
      </p>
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
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const catalogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setPage(1);
  }, [selectedSection, query, selectedSubIndex, sortBy]);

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

  // Catalog Items filtering (for any of the 9 sections or global search)
  const filteredCatalogItems = useMemo(() => {
    let list = allCatalogItems.filter((item) => {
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
  }, [allCatalogItems, activeSectionMeta, selectedSubIndex, normalizedQuery, sortBy]);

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

  const showCategoryOverview = selectedSection === 'all' && !normalizedQuery;
  const showCatalogGrid = Boolean(activeSectionMeta) || Boolean(normalizedQuery);

  return (
    <div className="grid gap-8">
      {/* Hero Banner */}
      <section
        aria-labelledby="product-hero-title"
        className="relative flex flex-col justify-between gap-6 overflow-hidden rounded-[18px] bg-gradient-to-br from-[#2b070c] via-[#4a0d16] to-[#6b1420] p-7 text-white sm:flex-row sm:items-center sm:p-10 lg:px-12 lg:py-11"
      >
        <div className="relative z-10 max-w-xl">
          <p className="text-xs font-bold tracking-wide text-[#e3bc55]">
            Perangkat Praktik & Katalog Terindeks
          </p>
          <h1
            id="product-hero-title"
            className="mt-2.5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.04]"
          >
            Produk Digital<span className="text-[#e3bc55]">.</span>
          </h1>
          <p className="mt-3.5 max-w-lg text-sm leading-relaxed text-[#f2e5d8]">
            Jelajahi <span className="font-bold text-white tabular-nums">{totalCatalogCount.toLocaleString('id-ID')}</span>{' '}
            web tools, eBook, eCourse Download, aset desain, dan direktori AI yang tersusun rapi dalam 9 kategori.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-4 text-xs font-extrabold text-[#6b1420] transition-colors duration-150 hover:bg-[#f6ebc8] whitespace-nowrap shrink-0"
            >
              Jelajahi kategori
              <ArrowDown className="h-4 w-4" />
            </button>
            {!member && (
              <button
                type="button"
                onClick={onRequireLogin}
                className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#e3bc55]/45 bg-white/10 px-4 text-xs font-bold text-white transition-colors duration-150 hover:bg-white/15 whitespace-nowrap shrink-0"
              >
                Masuk untuk membuka akses
              </button>
            )}
          </div>
        </div>

        <div className="product-hero-art hidden sm:grid" aria-hidden="true">
          <span className="product-hero-ring" />
          <span className="product-hero-sheet">
            <Download className="h-9 w-9" strokeWidth={1.6} />
          </span>
        </div>
      </section>

      {/* Main Catalog Workspace */}
      <section ref={catalogRef} aria-labelledby="product-catalog-title" className="scroll-mt-24 grid gap-6">
        {/* Category Tab Selector */}
        <div className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              {selectedSection !== 'all' && (
                <div className="mb-1.5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectSection('all')}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6b1420] hover:underline"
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
                className="text-2xl font-extrabold tracking-tight text-[#2d0a10] sm:text-3xl"
              >
                {normalizedQuery
                  ? 'Hasil pencarian produk'
                  : activeSectionMeta
                    ? activeSubName
                      ? `${activeSectionMeta.name} · ${activeSubName}`
                      : activeSectionMeta.name
                    : 'Jelajahi per Kategori'}
              </h2>
              <p className="mt-1 text-sm text-[#6e5357]">
                {normalizedQuery
                  ? `Menampilkan hasil yang cocok dengan "${query.trim()}".`
                  : activeSectionMeta
                    ? activeSectionMeta.desc
                    : 'Pilih kategori produk digital di bawah atau gunakan menu kiri untuk langsung menyaring.'}
              </p>
            </div>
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
                  className="flex flex-col rounded-[14px] border border-[#eae0d0] bg-white p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-[#d6be90] hover:shadow-sm"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      className="font-mono-code grid h-9 w-9 place-items-center rounded-lg text-xs font-bold text-white"
                      style={{ backgroundColor: sec.col }}
                    >
                      {sec.code}
                    </span>
                    <div className="flex items-center gap-2">
                      {secFree ? (
                        <span className="text-[11px] font-bold text-[#246047]">
                          Gratis
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#9a7414]">
                          {!secUnlocked && <Lock className="h-3 w-3" />}
                          Full Akses
                        </span>
                      )}
                      <span className="font-mono-code text-xs font-semibold text-[#6e5357] tabular-nums">
                        {sec.count} item
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-3 text-base font-extrabold text-[#2d0a10]">{sec.name}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#6e5357]">
                    {sec.desc}
                  </p>
                </button>
              );
            })}
          </div>
        )}

        {/* Categorized Radena Catalog Section (9 Categories, 1,419 Items) */}
        {showCatalogGrid && (
          <div className="grid gap-4">

            {/* Toolbar: Count + Sort + View Mode */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span
                aria-live="polite"
                className="text-xs font-semibold text-[#6e5357] tabular-nums"
              >
                {filteredCatalogItems.length > 0
                  ? `Menampilkan ${(safePage - 1) * PAGE_SIZE + 1}–${
                      (safePage - 1) * PAGE_SIZE + paginatedCatalogItems.length
                    } dari ${filteredCatalogItems.length.toLocaleString('id-ID')} item`
                  : '0 item ditemukan'}
              </span>

              <div className="flex items-center gap-2">
                <select
                  aria-label="Urutkan item katalog"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'catalog' | 'az')}
                  className="h-9 rounded-lg border border-[#eae0d0] bg-white px-3 text-xs font-semibold text-[#2d0a10] focus:border-[#6b1420] focus:outline-none"
                >
                  <option value="catalog">Urutan katalog</option>
                  <option value="az">Nama A–Z</option>
                </select>

                <div className="flex items-center rounded-lg border border-[#eae0d0] bg-white p-0.5">
                  <button
                    type="button"
                    aria-pressed={viewMode === 'grid'}
                    aria-label="Tampilan kartu"
                    onClick={() => setViewMode('grid')}
                    className={`inline-grid h-8 w-8 place-items-center rounded-md transition-colors ${
                      viewMode === 'grid'
                        ? 'bg-[#f8ecee] text-[#6b1420]'
                        : 'text-[#6e5357] hover:text-[#2d0a10]'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-pressed={viewMode === 'list'}
                    aria-label="Tampilan daftar"
                    onClick={() => setViewMode('list')}
                    className={`inline-grid h-8 w-8 place-items-center rounded-md transition-colors ${
                      viewMode === 'list'
                        ? 'bg-[#f8ecee] text-[#6b1420]'
                        : 'text-[#6e5357] hover:text-[#2d0a10]'
                    }`}
                  >
                    <List className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Guest / Free Tier Access Notice */}
            {!member && filteredCatalogItems.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e3cc98] bg-[#fbf3e2] px-4 py-3 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#510d16]">
                  <Lock className="h-4 w-4 shrink-0 text-[#9a7414]" />
                  <span>
                    Masuk / daftar gratis untuk membuka kategori <strong>Portofolio</strong>, <strong>Video &amp; Referensi</strong>, dan <strong>Direktori AI</strong>. Kategori lainnya khusus Member Full Akses.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onRequireLogin}
                  className="inline-flex h-8 items-center rounded-lg bg-[#6b1420] px-3.5 text-xs font-bold text-white hover:bg-[#510d16] whitespace-nowrap shrink-0"
                >
                  Masuk anggota
                </button>
              </div>
            )}

            {member &&
              !hasFullAccess &&
              filteredCatalogItems.some((it) => !isProductSectionFree(it.sectionId)) && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e3cc98] bg-[#fbf3e2] px-4 py-3.5 text-xs">
                  <div className="flex items-start gap-2.5 text-[#510d16]">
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
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-[#e3bc55] shadow-xs hover:bg-[#510d16] whitespace-nowrap shrink-0"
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
                    const itemUnlocked = canAccessProductSection(
                      item.sectionId,
                      member,
                      hasFullAccess
                    );
                    return (
                      <article
                        key={item.id}
                        className="group flex flex-col overflow-hidden rounded-[14px] border border-[#eae0d0] bg-white shadow-xs transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={() => onInspectCatalogItem(item)}
                          aria-label={`Lihat detail ${item.title}`}
                          className="w-full text-left focus-visible:outline-offset-[-3px]"
                        >
                          <CatalogCardCover item={item} />
                        </button>

                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6e5357] truncate">
                            <span className="text-[#6b1420]">{item.sectionName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{item.subName}</span>
                          </div>

                          <h4 className="mt-1.5 line-clamp-2 text-[15px] font-extrabold leading-snug text-[#2d0a10]">
                            <button
                              type="button"
                              onClick={() => onInspectCatalogItem(item)}
                              className="text-left transition-colors hover:text-[#6b1420]"
                            >
                              {item.title}
                            </button>
                          </h4>

                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6e5357]">
                            {item.description}
                          </p>

                          <div className="mt-auto flex items-center gap-2 pt-4">
                            <button
                              type="button"
                              onClick={() => onInspectCatalogItem(item)}
                              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#eae0d0] bg-white px-3 text-xs font-bold text-[#2d0a10] transition-colors hover:border-[#d6be90] hover:text-[#6b1420] whitespace-nowrap shrink-0"
                            >
                              Detail
                            </button>

                            {itemUnlocked ? (
                              <>
                                <a
                                  href={getSafeHref(item.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#6b1420] px-3 text-xs font-bold text-white transition-colors hover:bg-[#510d16] whitespace-nowrap"
                                >
                                  {item.isPdf ? (
                                    <FileText className="h-3.5 w-3.5" />
                                  ) : (
                                    <ExternalLink className="h-3.5 w-3.5" />
                                  )}
                                  {item.isPdf ? 'Buka PDF' : 'Buka'}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleCopyItemUrl(item)}
                                  aria-label={`Salin tautan ${item.title}`}
                                  className="inline-grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-[#eae0d0] bg-[#fbf8f3] text-[#6e5357] transition-colors hover:border-[#d6be90] hover:text-[#6b1420]"
                                >
                                  {isCopied ? (
                                    <Check className="h-3.5 w-3.5 text-[#246047]" />
                                  ) : (
                                    <Copy className="h-3.5 w-3.5" />
                                  )}
                                </button>
                              </>
                            ) : member ? (
                              <a
                                href={UPGRADE_FULL_ACCESS_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-3 text-xs font-bold text-[#6b1420] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap"
                              >
                                <Crown className="h-3.5 w-3.5 text-[#9a7414]" />
                                Full Akses
                              </a>
                            ) : (
                              <button
                                type="button"
                                onClick={onRequireLogin}
                                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-3 text-xs font-bold text-[#6b1420] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap"
                              >
                                <Lock className="h-3.5 w-3.5" />
                                Buka akses
                              </button>
                            )}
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
                    const itemUnlocked = canAccessProductSection(
                      item.sectionId,
                      member,
                      hasFullAccess
                    );
                    return (
                      <article
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-[#eae0d0] bg-white px-4 py-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#6e5357]">
                            <span className="font-mono-code font-bold text-[#9a7414]">
                              {item.sectionCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.sectionName}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.subName}</span>
                          </div>
                          <h4 className="mt-1 truncate text-sm font-extrabold text-[#2d0a10]">
                            <button
                              type="button"
                              onClick={() => onInspectCatalogItem(item)}
                              className="text-left hover:text-[#6b1420]"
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
                            onClick={() => onInspectCatalogItem(item)}
                            className="inline-flex h-9 items-center rounded-lg border border-[#eae0d0] px-3 text-xs font-bold text-[#2d0a10] hover:border-[#d6be90] hover:text-[#6b1420] whitespace-nowrap"
                          >
                            Detail
                          </button>

                          {itemUnlocked ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopyItemUrl(item)}
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#eae0d0] px-3 text-xs font-bold text-[#6e5357] hover:text-[#6b1420] whitespace-nowrap"
                              >
                                {isCopied ? (
                                  <Check className="h-3.5 w-3.5 text-[#246047]" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                {isCopied ? 'Tersalin' : 'Salin'}
                              </button>
                              <a
                                href={getSafeHref(item.url)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6b1420] px-3.5 text-xs font-bold text-white hover:bg-[#510d16] whitespace-nowrap"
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
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-3.5 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] whitespace-nowrap"
                            >
                              <Crown className="h-3.5 w-3.5 text-[#9a7414]" />
                              Full Akses
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={onRequireLogin}
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-3.5 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] whitespace-nowrap"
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
              <div className="grid justify-items-center gap-2.5 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
                <SearchX className="h-7 w-7 text-[#6b1420]" />
                <h4 className="text-lg font-bold text-[#2d0a10]">
                  Tidak ada item yang cocok
                </h4>
                <p className="max-w-sm text-sm text-[#6e5357]">
                  Coba kata kunci lain atau lihat seluruh koleksi kategori.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onSelectSubIndex(-1);
                    onSelectSection('all');
                    onClearQuery();
                  }}
                  className="mt-2 inline-flex h-10 items-center justify-center rounded-lg border border-[#e5ced2] bg-white px-4 text-xs font-bold text-[#6b1420] hover:bg-[#f8ecee]"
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
                  className="inline-grid h-10 w-10 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#2d0a10] transition-colors hover:border-[#d6be90] disabled:opacity-40"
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
                      className={`inline-grid h-10 min-w-[40px] place-items-center rounded-lg border px-2 text-xs font-bold tabular-nums transition-colors ${
                        num === safePage
                          ? 'border-[#6b1420] bg-[#6b1420] text-[#e3bc55]'
                          : 'border-[#eae0d0] bg-white text-[#2d0a10] hover:border-[#d6be90]'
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
                  className="inline-grid h-10 w-10 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#2d0a10] transition-colors hover:border-[#d6be90] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </nav>
            )}
          </div>
        )}
      </section>

      {/* Cross-link callout to Courses */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-extrabold text-[#2d0a10]">
            Ingin mempelajari teori dan praktik terstruktur?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
            Buka modul bacaan gratis di katalog kelas untuk mempelajari desain visual, menulis kreatif, dan ritme produktif.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateCourses}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e3cc98] bg-white px-4 text-xs font-extrabold text-[#6b1420] transition-colors duration-150 hover:bg-[#f6ebc8] whitespace-nowrap shrink-0"
        >
          Jelajahi kelas
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>
    </div>
  );
}
