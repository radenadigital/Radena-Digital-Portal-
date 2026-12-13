import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Crown, ExternalLink, FileText, Lock, X } from 'lucide-react';
import type { CatalogResourceItem } from '../data/catalog';
import {
  UPGRADE_FULL_ACCESS_URL,
  canAccessProductSection,
} from '../utils/access';
import { getSafeHref } from '../utils/url';
import type { MemberUser } from './AuthModal';

interface CatalogItemModalProps {
  item: CatalogResourceItem | null;
  member: MemberUser | null;
  hasFullAccess?: boolean;
  onClose: () => void;
  onRequireLogin: () => void;
}

export function CatalogItemModal({
  item,
  member,
  hasFullAccess = false,
  onClose,
  onRequireLogin,
}: CatalogItemModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [copied, setCopied] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (item && !dialog.open) {
      dialog.showModal();
    } else if (!item && dialog.open) {
      dialog.close();
    }
    setCopied(false);
    setImgError(false);
  }, [item]);

  if (!item) return null;

  async function handleCopyUrl() {
    if (!item?.url) return;
    const absoluteUrl = item.url.startsWith('/')
      ? `${window.location.origin}${item.url}`
      : item.url;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="catalog-item-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[min(600px,calc(100%-32px))] max-h-[88dvh] rounded-2xl border border-[#eae0d0] bg-white p-0 text-[#2d0a10] shadow-2xl backdrop:bg-[#1f060a]/60 backdrop:backdrop-blur-xs"
    >
      <div className="flex max-h-[88dvh] flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#eae0d0] px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#6e5357]">
              <span className="font-mono-code font-bold text-[#9a7414]">
                {item.sectionCode}
              </span>
              <span aria-hidden="true">·</span>
              <span>{item.sectionName}</span>
              <span aria-hidden="true">·</span>
              <span>{item.subName}</span>
            </div>
            <h2
              id="catalog-item-title"
              className="mt-1.5 text-xl font-extrabold tracking-tight text-[#2d0a10] sm:text-2xl"
            >
              {item.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail item"
            className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#6e5357] transition-colors duration-150 hover:bg-[#f8ecee] hover:text-[#6b1420]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="grid gap-4 overflow-y-auto px-6 py-5">
          {item.image && !imgError ? (
            <div className="overflow-hidden rounded-xl border border-[#eae0d0] bg-[#fbf8f3]">
              <img
                src={item.image}
                alt={item.title}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="aspect-video w-full object-cover"
              />
            </div>
          ) : (
            <div
              className="flex aspect-[2.6/1] flex-col justify-between rounded-xl p-5 text-white"
              style={{ backgroundColor: item.sectionColor }}
            >
              <span className="font-mono-code text-xs font-semibold text-[#f5df9c]">
                {item.sectionCode} · {item.subName}
              </span>
              <p className="text-lg font-extrabold leading-snug text-white">
                {item.title}
              </p>
            </div>
          )}

          <p className="text-sm leading-relaxed text-[#4d2c31]">{item.description}</p>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eae0d0] bg-[#fdfbf7] px-6 py-4">
          {canAccessProductSection(item.sectionId, member, hasFullAccess) ? (
            <>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#2d0a10] transition-colors duration-150 hover:border-[#d6be90] hover:text-[#6b1420] whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#246047]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copied ? 'Tautan tersalin' : 'Salin tautan'}
              </button>

              <a
                href={getSafeHref(item.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs transition-colors duration-150 hover:bg-[#510d16] whitespace-nowrap shrink-0"
              >
                {item.isPdf ? (
                  <FileText className="h-4 w-4" />
                ) : (
                  <ExternalLink className="h-4 w-4" />
                )}
                {item.isPdf ? 'Buka PDF' : 'Buka tautan'}
              </a>
            </>
          ) : member ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#6e5357]">
                Kategori <strong className="text-[#2d0a10]">{item.sectionName}</strong> khusus Member Full Akses.
              </span>
              <a
                href={UPGRADE_FULL_ACCESS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-[#e3bc55] shadow-xs transition-colors duration-150 hover:bg-[#510d16] whitespace-nowrap shrink-0"
              >
                <Crown className="h-4 w-4" />
                Upgrade Full Akses
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <div className="flex w-full flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-medium text-[#6e5357]">
                Masuk sebagai anggota untuk membuka atau menyalin tautan sumber.
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRequireLogin();
                }}
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs transition-colors duration-150 hover:bg-[#510d16] whitespace-nowrap shrink-0"
              >
                <Lock className="h-4 w-4" />
                Masuk anggota
              </button>
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
