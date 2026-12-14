import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ExternalLink, MessageCircle, Send, X } from 'lucide-react';
import { WHATSAPP_CONTACT_NUMBER } from '../utils/access';
interface FloatingWhatsAppContactProps {
  hidden?: boolean;
}

const KEPERLUAN_OPTIONS = [
  'Order / Pembelian',
  'Konsultasi Produk Digital',
  'Aktivasi Member Full Akses',
  'Jasa Pembuatan Landing Page / Web',
  'Bantuan Teknis / Laporan Link',
  'Kerja Sama / Affiliate',
] as const;

function WhatsAppIcon({ className = 'h-5 w-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2Zm5.82 14.08c-.24.68-1.42 1.3-1.97 1.38-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.61-.38.81-.38.2 0 .4 0 .58.01.19.01.44-.07.69.53.25.6.86 2.1.94 2.25.08.15.13.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.12 1.35 2.42 1.5.3.15.48.13.65-.08.18-.2.75-.87.95-1.17.2-.3.4-.25.68-.15.28.1 1.75.83 2.05.98.3.15.5.22.58.35.07.12.07.72-.17 1.4Z" />
    </svg>
  );
}

export function FloatingWhatsAppContact({
  hidden = false,
}: FloatingWhatsAppContactProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [needType, setNeedType] = useState<string>(KEPERLUAN_OPTIONS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [preparedWaUrl, setPreparedWaUrl] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function handleOpenModal() {
    setError('');
    setPreparedWaUrl('');
    setOpen(true);
  }

  function handleCloseModal() {
    setOpen(false);
    setError('');
  }

  function buildWhatsAppUrl(): string {
    const lines = [
      'Halo Radena Digital, saya ingin menghubungi melalui Portal Mesin Digital:',
      '',
      `*Nama:* ${fullName.trim()}`,
      `*No. HP / WA:* ${phone.trim()}`,
      `*Asal / Kota:* ${city.trim()}`,
    ];
    if (email.trim()) {
      lines.push(`*Email:* ${email.trim()}`);
    }
    lines.push(`*Jenis Keperluan:* ${needType}`);
    lines.push(`*Pesan:* ${message.trim()}`);
    return `https://wa.me/${WHATSAPP_CONTACT_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const phoneDigits = cleanPhone.replace(/[^\d]/g, '');
    const cleanCity = city.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2) {
      setError('Mohon isi Nama Lengkap terlebih dahulu.');
      return;
    }
    if (phoneDigits.length < 8 || phoneDigits.length > 16) {
      setError('Masukkan No. HP / WA yang valid (minimal 8 digit).');
      return;
    }
    if (cleanCity.length < 2) {
      setError('Mohon isi Asal / Kota Anda.');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Format email tidak valid.');
      return;
    }
    if (cleanMessage.length < 5) {
      setError('Tuliskan isi pesan atau keperluan Anda minimal 5 karakter.');
      return;
    }

    const waUrl = buildWhatsAppUrl();
    setPreparedWaUrl(waUrl);

    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  return (
    <>
      {!hidden && (
        <div className="fixed right-4 bottom-4 z-30 sm:right-5 sm:bottom-5">
          <button
            type="button"
            onClick={handleOpenModal}
            aria-label="Hubungi Kami via WhatsApp"
            aria-haspopup="dialog"
            aria-expanded={open}
            className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e5bc5b]/45 bg-[#15803d] px-3.5 text-xs font-extrabold text-white shadow-lg transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#166534] active:translate-y-0 sm:h-11 sm:px-4 sm:text-[13px] whitespace-nowrap"
          >
            <WhatsAppIcon className="h-[17px] w-[17px] shrink-0 text-white" />
            <span>Hubungi Kami</span>
          </button>
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="wa-contact-title"
        onCancel={(e) => {
          e.preventDefault();
          handleCloseModal();
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) {
            handleCloseModal();
          }
        }}
        className="m-auto w-[min(510px,calc(100%-24px))] max-h-[92dvh] overflow-y-auto rounded-[22px] border border-[#e6dbc8] bg-white p-0 text-[#2d0a10] shadow-2xl backdrop:bg-[#1f060a]/65 backdrop:backdrop-blur-xs"
      >
        {open && (
          <div className="overflow-hidden rounded-[22px] bg-white">
            {/* Maroon-to-Amber Header matching reference popup */}
            <div className="relative bg-gradient-to-r from-[#4e0b12] via-[#6b1420] to-[#984a08] px-6 py-5 text-white">
              <div className="pr-11">
                <h2
                  id="wa-contact-title"
                  className="font-display-serif text-[22px] font-bold leading-tight tracking-tight text-[#e5bc5b] sm:text-[24px]"
                >
                  Hubungi Radena Digital
                </h2>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-[#f5e8da]/90">
                  <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#4ade80]" />
                  <span>Online · Fast Response</span>
                </p>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Tutup form Hubungi Kami"
                className="absolute top-4 right-4 inline-grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white transition-colors duration-150 hover:bg-white/25"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} noValidate className="grid gap-4 px-6 py-5">
              <p className="text-[13px] leading-relaxed text-[#475569]">
                Lengkapi data singkat berikut untuk terhubung langsung via WhatsApp.
              </p>

              <div className="grid gap-3.5 sm:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                  <span>
                    Nama Lengkap <span className="text-[#dc2626]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (error) setError('');
                      if (preparedWaUrl) setPreparedWaUrl('');
                    }}
                    placeholder="Contoh: Budi Santoso"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 text-[13px] font-medium text-[#2d0a10] placeholder:text-[#94a3b8] focus:border-[#c9961a] focus:bg-white focus:outline-none"
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                  <span>
                    No. HP / WA <span className="text-[#dc2626]">*</span>
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={20}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (error) setError('');
                      if (preparedWaUrl) setPreparedWaUrl('');
                    }}
                    placeholder="0812xxxx"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 text-[13px] font-medium text-[#2d0a10] placeholder:text-[#94a3b8] focus:border-[#c9961a] focus:bg-white focus:outline-none tabular-nums"
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                  <span>
                    Asal / Kota <span className="text-[#dc2626]">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={city}
                    onChange={(e) => {
                      setCity(e.target.value);
                      if (error) setError('');
                      if (preparedWaUrl) setPreparedWaUrl('');
                    }}
                    placeholder="Contoh: Bogor"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 text-[13px] font-medium text-[#2d0a10] placeholder:text-[#94a3b8] focus:border-[#c9961a] focus:bg-white focus:outline-none"
                  />
                </label>

                <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                  <span>
                    Email <span className="font-medium text-[#64748b]">(Opsional)</span>
                  </span>
                  <input
                    type="email"
                    maxLength={120}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                      if (preparedWaUrl) setPreparedWaUrl('');
                    }}
                    placeholder="nama@email.com"
                    className="h-10 w-full rounded-xl border border-[#e2e8f0] bg-[#f8fafc] px-3.5 text-[13px] font-medium text-[#2d0a10] placeholder:text-[#94a3b8] focus:border-[#c9961a] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                <span>
                  Jenis Keperluan <span className="text-[#dc2626]">*</span>
                </span>
                <div className="relative">
                  <select
                    value={needType}
                    onChange={(e) => {
                      setNeedType(e.target.value);
                      if (preparedWaUrl) setPreparedWaUrl('');
                    }}
                    className="h-11 w-full appearance-none rounded-full border-2 border-[#b48a12] bg-white pr-10 pl-4 text-[13px] font-semibold text-[#2d0a10] focus:border-[#8f6a08] focus:outline-none"
                  >
                    {KEPERLUAN_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 right-4 h-4 w-4 -translate-y-1/2 text-[#4e0b12]"
                  />
                </div>
              </label>

              <label className="grid gap-1.5 text-xs font-bold text-[#2d0a10]">
                <span>
                  Isi Pesan / Keperluan <span className="text-[#dc2626]">*</span>
                </span>
                <textarea
                  rows={3}
                  required
                  maxLength={600}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (error) setError('');
                    if (preparedWaUrl) setPreparedWaUrl('');
                  }}
                  placeholder="Tuliskan pertanyaan, konsultasi, atau kebutuhan digital Anda..."
                  className="w-full resize-y rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-3.5 text-[13px] font-medium leading-relaxed text-[#2d0a10] placeholder:text-[#94a3b8] focus:border-[#c9961a] focus:bg-white focus:outline-none"
                />
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-[#f0c7d0] bg-[#fff0f2] px-3.5 py-2.5 text-xs font-semibold text-[#932e4c]"
                >
                  {error}
                </div>
              )}

              {preparedWaUrl && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 text-xs text-[#166534]"
                >
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Pesan siap dikirim via WhatsApp.
                  </span>
                  <a
                    href={preparedWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-extrabold underline hover:text-[#14532d] whitespace-nowrap"
                  >
                    Buka WhatsApp Sekarang
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              <button
                type="submit"
                className="mt-1 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#f4b41a] px-6 text-sm font-extrabold text-[#2d0a10] shadow-sm transition-colors duration-150 hover:bg-[#e1a20e] whitespace-nowrap"
              >
                <span>Kirim ke WhatsApp</span>
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </dialog>
    </>
  );
}
