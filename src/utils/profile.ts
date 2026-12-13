export type ExperienceLevel = 'Pemula' | 'Menengah' | 'Mahir';

export interface MemberProfile {
  nickname: string;
  phone: string;
  city: string;
  role: string;
  company: string;
  experienceLevel: ExperienceLevel;
  learningGoal: string;
  interests: string[];
  website: string;
  socialUrl: string;
  bio: string;
  avatarDataUrl?: string;
  updatedAt?: string;
}

export const DEFAULT_MEMBER_PROFILE: MemberProfile = {
  nickname: '',
  phone: '',
  city: '',
  role: '',
  company: '',
  experienceLevel: 'Pemula',
  learningGoal: '',
  interests: [],
  website: '',
  socialUrl: '',
  bio: '',
  avatarDataUrl: '',
};

export const ROLE_SUGGESTIONS = [
  'Kreator Konten',
  'Freelancer',
  'Pemilik UMKM / Bisnis',
  'Desainer Grafis',
  'Web Developer',
  'Digital Marketer',
  'Mahasiswa / Pelajar',
];

export const LEARNING_GOAL_OPTIONS = [
  'Membangun produk digital & aset jualan',
  'Meningkatkan produktivitas dengan AI & tools',
  'Belajar desain grafis, video, & konten',
  'Membuat website & portofolio profesional',
  'Mengembangkan pemasaran & bisnis online',
];

export const INTEREST_OPTIONS = [
  'Tools & App',
  'eBook & Panduan',
  'eCourse Download',
  'Aset Digital',
  'Direktori AI',
  'Startup Tools',
  'Portofolio',
  'Video & Referensi',
  'Desain & Kreatif',
];

const PROFILE_STORAGE_PREFIX = 'rb_profile_';

export function loadMemberProfile(memberId: string): MemberProfile {
  try {
    const raw = localStorage.getItem(`${PROFILE_STORAGE_PREFIX}${memberId}`);
    if (!raw) return { ...DEFAULT_MEMBER_PROFILE };
    const parsed = JSON.parse(raw) as Partial<MemberProfile>;
    return {
      ...DEFAULT_MEMBER_PROFILE,
      ...parsed,
      experienceLevel:
        parsed.experienceLevel === 'Menengah' || parsed.experienceLevel === 'Mahir'
          ? parsed.experienceLevel
          : 'Pemula',
      interests: Array.isArray(parsed.interests)
        ? parsed.interests.filter((item): item is string => typeof item === 'string')
        : [],
    };
  } catch {
    return { ...DEFAULT_MEMBER_PROFILE };
  }
}

export function saveMemberProfile(memberId: string, profile: MemberProfile): MemberProfile {
  const normalized: MemberProfile = {
    ...DEFAULT_MEMBER_PROFILE,
    ...profile,
    nickname: profile.nickname.trim(),
    phone: profile.phone.trim(),
    city: profile.city.trim(),
    role: profile.role.trim(),
    company: profile.company.trim(),
    learningGoal: profile.learningGoal.trim(),
    website: profile.website.trim(),
    socialUrl: profile.socialUrl.trim(),
    bio: profile.bio.trim(),
    interests: [...new Set(profile.interests.map((item) => item.trim()).filter(Boolean))],
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(`${PROFILE_STORAGE_PREFIX}${memberId}`, JSON.stringify(normalized));
  return normalized;
}

export function getProfileCompletion(
  name: string,
  email: string,
  profile: MemberProfile
): { percent: number; filled: number; total: number; missingLabels: string[] } {
  const checks: Array<{ label: string; done: boolean }> = [
    { label: 'Nama lengkap', done: name.trim().length >= 2 },
    { label: 'Email aktif', done: email.trim().includes('@') },
    { label: 'Nomor WhatsApp', done: profile.phone.trim().length >= 8 },
    { label: 'Kota / domisili', done: profile.city.trim().length >= 2 },
    { label: 'Profesi / peran', done: profile.role.trim().length >= 2 },
    { label: 'Target belajar', done: profile.learningGoal.trim().length >= 3 },
    { label: 'Minat kategori', done: profile.interests.length > 0 },
    { label: 'Bio singkat', done: profile.bio.trim().length >= 10 },
  ];

  const filled = checks.filter((item) => item.done).length;
  const total = checks.length;
  const percent = Math.round((filled / total) * 100);
  const missingLabels = checks.filter((item) => !item.done).map((item) => item.label);

  return { percent, filled, total, missingLabels };
}

export function isValidOptionalHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function resizeAvatarImage(file: File, maxSize = 240): Promise<string> {
  return new Promise((resolve, reject) => {
    const validTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!validTypes.has(file.type)) {
      reject(new Error('Format foto harus JPG, PNG, atau WebP.'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran foto maksimal 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak dapat diproses.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = maxSize;
        canvas.height = maxSize;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
