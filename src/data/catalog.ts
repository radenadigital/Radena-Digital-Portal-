import rawCatalog from './radenaCatalog.json';

export type CategoryName = 'Produktivitas' | 'Menulis' | 'Desain';

export interface LessonItem {
  id: string;
  title: string;
  minutes: number;
  module?: string;
  youtubeUrl?: string;
  paragraphs: string[];
  exercise: string;
}

export interface CourseItem {
  id: string;
  category: string;
  toneKey: 'design' | 'writing' | 'productivity';
  image: string;
  level: string;
  access: 'free';
  title: string;
  description: string;
  lessons: LessonItem[];
}

export interface CatalogSection {
  id: string;
  name: string;
  code: string;
  col: string;
  desc: string;
  subs: string[];
  count: number;
}

export interface CatalogResourceItem {
  id: string;
  index: number;
  sectionId: string;
  sectionIndex: number;
  sectionName: string;
  sectionCode: string;
  sectionColor: string;
  subIndex: number;
  subName: string;
  title: string;
  description: string;
  url: string;
  image?: string;
  isPdf: boolean;
}

interface RawCatalogShape {
  secs: Array<{
    id: string;
    name: string;
    code: string;
    col: string;
    desc: string;
    subs: string[];
  }>;
  items: Array<[number, number, string, string, string, string?]>;
}

const typedCatalog = rawCatalog as RawCatalogShape;

export const HERO_IMAGE = '/src/assets/images/hero_ruang_belajar_1796699851493.jpg';

export const DEFAULT_COURSE_CATEGORIES: string[] = [
  'Desain',
  'Menulis',
  'Produktivitas',
];

export const COURSE_CATEGORIES: string[] = ['Semua', ...DEFAULT_COURSE_CATEGORIES];

const SECTION_DISPLAY_OVERRIDES: Record<string, { name: string; code?: string }> = {
  ecourse: { name: 'eCourse Download', code: 'EC' },
  bonus: { name: 'Extra Bonus', code: 'XB' },
};

export const CATALOG_SECTIONS: CatalogSection[] = typedCatalog.secs.map((sec, sIdx) => {
  const override = SECTION_DISPLAY_OVERRIDES[sec.id];
  return {
    ...sec,
    name: override?.name ?? sec.name,
    code: override?.code ?? sec.code,
    count: typedCatalog.items.filter((it) => it[0] === sIdx).length,
  };
});

export const CATALOG_ITEMS: CatalogResourceItem[] = typedCatalog.items.map((tuple, idx) => {
  const [secIdx, subIdx, title, description, url, image] = tuple;
  const sec = typedCatalog.secs[secIdx];
  const override = sec ? SECTION_DISPLAY_OVERRIDES[sec.id] : undefined;
  const subName = sec?.subs[subIdx] ?? 'Lainnya';
  return {
    id: `${sec?.id ?? 'item'}-${idx}`,
    index: idx,
    sectionId: sec?.id ?? 'lainnya',
    sectionIndex: secIdx,
    sectionName: override?.name ?? sec?.name ?? 'Katalog',
    sectionCode: override?.code ?? sec?.code ?? 'KT',
    sectionColor: sec?.col ?? '#6b1420',
    subIndex: subIdx,
    subName,
    title,
    description,
    url: url || '',
    image,
    isPdf: Boolean(url && url.endsWith('.pdf')),
  };
});

export const TOTAL_CATALOG_COUNT = CATALOG_ITEMS.length;

export const COURSES: CourseItem[] = [];

export const FAQS: Array<{ question: string; answer: string }> = [
  {
    question: 'Apa perbedaan akses Member Gratis dan Member Full Akses?',
    answer:
      'Akun yang mendaftar gratis dapat langsung mengakses 1 kelas yaitu E-Course KELAS EDITING TIKTOK di Jelajahi Kelas serta 3 kategori Produk Digital: Portofolio, Video & Referensi, dan Direktori AI. Untuk membuka seluruh kelas lainnya beserta 6 kategori Produk Digital premium (Tools & App, eBook & Panduan, eCourse Download, Aset Digital, Extra Bonus, dan Startup Tools), akun perlu di-upgrade ke Full Akses.',
  },
  {
    question: 'Bagaimana cara membeli dan mengaktifkan paket Full Akses?',
    answer:
      'Klik tombol Upgrade Full Akses yang tersedia di sidebar, Akun Saya, atau pada kelas/kategori yang masih terkunci untuk diarahkan ke halaman pemesanan resmi di Lynk.id. Setelah order selesai dan email Google kamu didaftarkan oleh admin, masuklah menggunakan tombol Masuk dengan Google memakai email yang sama agar status Member Full Akses terbuka otomatis.',
  },
  {
    question: 'Saya sudah membeli Full Akses, tapi kelas atau kategori masih terkunci?',
    answer:
      'Pastikan kamu login menggunakan opsi Masuk dengan Google memakai alamat email yang persis sama dengan email saat pemesanan. Jika baru saja melakukan pembayaran, tunggu konfirmasi aktivasi dari admin atau muat ulang halaman setelah masuk kembali.',
  },
  {
    question: 'Bagaimana cara mengakses materi kelas, video, dan menyimpan progres belajar?',
    answer:
      'Buka menu Jelajahi Kelas lalu pilih kelas yang terbuka untuk akunmu. Kamu dapat membaca materi, menonton video tutorial, dan menekan tombol Tandai selesai di bawah setiap pelajaran. Progres belajar serta profil akun akan tersimpan dan dapat dipantau lewat menu Pembelajaran Saya.',
  },
  {
    question: 'Bagaimana cara menjelajahi kategori dan membuka tautan Produk Digital?',
    answer:
      'Pilih salah satu dari 9 kategori atau sub-kategorinya lewat sidebar kiri maupun halaman Produk Digital. Kategori dengan ikon gembok khusus Member Full Akses. Untuk kategori yang terbuka, klik Buka untuk menuju tautan sumber, Salin untuk menyalin link, atau klik judul kartu untuk melihat detail produk.',
  },
  {
    question: 'Bagaimana jika ada tautan eksternal yang rusak atau tidak bisa dibuka?',
    answer:
      'Sebagian besar produk di katalog terhubung ke layanan pihak ketiga (seperti Google Drive, Notion, YouTube, atau situs penyedia alat). Jika menemukan tautan bermasalah atau ingin memahami ketentuan penggunaan aset, silakan baca informasi lengkap pada menu Disclaimer.',
  },
];
