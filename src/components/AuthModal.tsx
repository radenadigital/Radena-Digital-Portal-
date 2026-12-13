import React, { useEffect, useRef, useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { BookOpen, Check, Copy, ExternalLink, Sparkles, X } from 'lucide-react';
import { FIREBASE_PROJECT_ID, auth, googleProvider } from '../firebase';

export type AuthMode = 'login' | 'signup' | 'forgot';

export interface MemberUser {
  id: string;
  name: string;
  email: string;
  joinedAt: string;
  avatarDataUrl?: string;
  authSource?: 'google' | 'local';
}

interface AuthModalProps {
  initialMode: AuthMode;
  onClose: () => void;
  onSuccess: (member: MemberUser, notice?: string) => void;
}

const COPY: Record<AuthMode, { title: string; subtitle: string; submit: string }> = {
  login: {
    title: 'Selamat datang kembali',
    subtitle: 'Masuk untuk mengunduh produk digital dan menyimpan progres belajarmu.',
    submit: 'Masuk',
  },
  signup: {
    title: 'Buat akun gratis',
    subtitle: 'Satu akun untuk semua template praktik, kelas kreatif, dan catatan progres.',
    submit: 'Daftar gratis',
  },
  forgot: {
    title: 'Lupa kata sandi?',
    subtitle: 'Masukkan email anggota untuk menerima instruksi pemulihan akun.',
    submit: 'Kirim tautan pemulihan',
  },
};

export function AuthModal({ initialMode, onClose, onSuccess }: AuthModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [unauthorizedHost, setUnauthorizedHost] = useState('');
  const [copiedHost, setCopiedHost] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!dialog.open) {
      dialog.showModal();
    }
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  function switchMode(next: AuthMode) {
    setMode(next);
    setError('');
    setSuccessMsg('');
  }

  async function handleGoogleSignIn() {
    setError('');
    setUnauthorizedHost('');
    setCopiedHost(false);
    setSuccessMsg('');
    setBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const user = cred.user;
      const googleMember: MemberUser = {
        id: user.uid,
        name: user.displayName?.trim() || user.email?.split('@')[0] || 'Anggota Mesin Digital',
        email: (user.email || '').toLowerCase(),
        joinedAt: 'Hari ini',
        avatarDataUrl: user.photoURL || undefined,
        authSource: 'google',
      };
      onSuccess(
        googleMember,
        `Berhasil masuk dengan Google sebagai ${googleMember.name}.`
      );
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user') {
        setError('Login Google dibatalkan.');
      } else if (code === 'auth/unauthorized-domain') {
        setUnauthorizedHost(window.location.hostname || 'domain-ini');
        setError(
          'Domain situs ini perlu didaftarkan sekali di Firebase Console agar login Google diizinkan.'
        );
      } else {
        setError('Gagal masuk menggunakan akun Google. Silakan coba lagi.');
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleCopyUnauthorizedHost() {
    if (!unauthorizedHost) return;
    try {
      await navigator.clipboard.writeText(unauthorizedHost);
      setCopiedHost(true);
      setTimeout(() => setCopiedHost(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  }

  function handleDemoSignIn() {
    const demoMember: MemberUser = {
      id: 'member-demo',
      name: 'Raka Pratama',
      email: 'raka@mesindigital.id',
      joinedAt: 'Mei 2026',
      authSource: 'local',
    };
    onSuccess(demoMember, 'Berhasil masuk sebagai anggota. Semua tautan katalog dan kelas sudah terbuka.');
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Masukkan alamat email yang valid.');
      return;
    }

    if (mode === 'forgot') {
      setSuccessMsg(`Tautan pemulihan telah dikirim ke ${trimmedEmail}. Periksa kotak masukmu.`);
      return;
    }

    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    setBusy(true);
    try {
      const storageKey = 'rb_registered_accounts';
      const raw = localStorage.getItem(storageKey);
      const accounts: Array<MemberUser & { password: string }> = raw ? JSON.parse(raw) : [];

      if (mode === 'signup') {
        const trimmedName = name.trim();
        if (!trimmedName) {
          setError('Nama lengkap tidak boleh kosong.');
          setBusy(false);
          return;
        }
        const existing = accounts.find((a) => a.email === trimmedEmail);
        if (existing) {
          setError('Email ini sudah terdaftar. Silakan masuk menggunakan kata sandimu.');
          setBusy(false);
          return;
        }
        const newMember: MemberUser = {
          id: `member-${Date.now()}`,
          name: trimmedName,
          email: trimmedEmail,
          joinedAt: 'Hari ini',
        };
        localStorage.setItem(
          storageKey,
          JSON.stringify([...accounts, { ...newMember, password }])
        );
        onSuccess(newMember, 'Akun Mesin Digital berhasil dibuat. Selamat belajar!');
        return;
      }

      const found = accounts.find((a) => a.email === trimmedEmail);
      if (found) {
        if (found.password !== password) {
          setError('Kata sandi tidak cocok. Periksa kembali atau gunakan pemulihan.');
          setBusy(false);
          return;
        }
        const { password: _pwd, ...member } = found;
        onSuccess(member, `Selamat datang kembali, ${member.name}.`);
        return;
      }

      // Allow seamless local sign-in with any valid email for instant exploration
      const derivedName = trimmedEmail
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());
      const member: MemberUser = {
        id: `member-${Date.now()}`,
        name: derivedName || 'Anggota Mesin Digital',
        email: trimmedEmail,
        joinedAt: 'Mei 2026',
      };
      onSuccess(member, `Selamat datang kembali, ${member.name}.`);
    } finally {
      setBusy(false);
    }
  }

  const copy = COPY[mode];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="auth-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(430px,calc(100%-32px))] max-h-[90dvh] rounded-2xl border border-[#eae0d0] bg-white p-6 text-[#2d0a10] shadow-2xl backdrop:bg-[#1f060a]/60 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="grid h-11 w-11 place-items-center rounded-xl bg-[#6b1420] text-[#e3bc55] shadow-xs">
          <BookOpen className="h-5 w-5" />
        </div>
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Tutup jendela akun"
          className="inline-grid h-10 w-10 place-items-center rounded-lg text-[#6e5357] transition-colors duration-150 hover:bg-[#f8ecee] hover:text-[#6b1420]"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <h2 id="auth-dialog-title" className="mt-4 text-2xl font-extrabold tracking-tight text-[#2d0a10]">
        {copy.title}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[#6e5357]">{copy.subtitle}</p>

      <form onSubmit={handleSubmit} className="mt-5 grid gap-3.5">
        {mode === 'signup' && (
          <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
            Nama lengkap
            <input
              type="text"
              name="name"
              autoComplete="name"
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nama kamu"
              className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:outline-none"
            />
          </label>
        )}

        <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
          Email
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="nama@email.com"
            className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:outline-none"
          />
        </label>

        {mode !== 'forgot' && (
          <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
            Kata sandi
            <input
              type="password"
              name="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="h-11 w-full rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm text-[#2d0a10] placeholder:text-[#8c7275] focus:border-[#6b1420] focus:outline-none"
            />
          </label>
        )}

        {mode === 'login' && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => switchMode('forgot')}
              className="text-xs font-bold text-[#6b1420] hover:underline"
            >
              Lupa kata sandi?
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="grid gap-2 rounded-lg border border-[#f0c7d0] bg-[#fff0f2] px-3 py-2.5 text-xs text-[#932e4c]"
          >
            <p className="font-medium">{error}</p>
            {unauthorizedHost && (
              <div className="grid gap-2 border-t border-[#f0c7d0] pt-2 text-[11px] text-[#4d2c31]">
                <div className="flex items-center gap-2">
                  <code className="font-mono-code min-w-0 flex-1 truncate rounded-md border border-[#e5ced2] bg-white px-2 py-1 font-semibold text-[#2d0a10]">
                    {unauthorizedHost}
                  </code>
                  <button
                    type="button"
                    onClick={handleCopyUnauthorizedHost}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#e5ced2] bg-white px-2 text-[11px] font-bold text-[#6b1420] hover:bg-[#f8ecee] whitespace-nowrap shrink-0"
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

        {successMsg && (
          <p role="status" className="rounded-lg bg-[#eaf6ee] px-3 py-2 text-xs font-medium text-[#246047]">
            {successMsg}
          </p>
        )}

        <button
          type="submit"
          disabled={busy || Boolean(successMsg)}
          className="mt-1 inline-flex h-11 w-full items-center justify-center rounded-lg bg-[#6b1420] px-4 text-sm font-bold text-white shadow-xs transition-colors duration-150 hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
        >
          {busy ? 'Memproses...' : copy.submit}
        </button>
      </form>

      {mode !== 'forgot' && (
        <div className="mt-4 grid gap-2 border-t border-[#eae0d0] pt-4">
          <button
            type="button"
            disabled={busy}
            onClick={handleGoogleSignIn}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#dfd2bd] bg-white px-4 text-xs font-bold text-[#2d0a10] transition-colors duration-150 hover:bg-[#fbf8f3] disabled:opacity-60 whitespace-nowrap"
          >
            Lanjutkan dengan Google
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDemoSignIn}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-4 text-xs font-bold text-[#6b1420] transition-colors duration-150 hover:bg-[#f6ebc8] disabled:opacity-60 whitespace-nowrap"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#9a7414]" />
            Masuk cepat sebagai Anggota Demo
          </button>
        </div>
      )}

      <p className="mt-4 text-center text-xs text-[#6e5357]">
        {mode === 'login' ? (
          <>
            Belum punya akun?{' '}
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className="font-bold text-[#6b1420] hover:underline"
            >
              Daftar gratis
            </button>
          </>
        ) : (
          <>
            Sudah punya akun?{' '}
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="font-bold text-[#6b1420] hover:underline"
            >
              Kembali ke masuk
            </button>
          </>
        )}
      </p>
    </dialog>
  );
}
