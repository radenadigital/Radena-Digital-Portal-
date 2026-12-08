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
    question: 'Apakah produk digital dan kelasnya gratis?',
    answer:
      'Ya. Semua kelas dasar di Mesin Digital gratis untuk anggota terdaftar, dan seluruh katalog produk digital lintas 9 kategori dapat langsung dibuka setelah masuk ke akun anggota.',
  },
  {
    question: 'Bagaimana cara mengakses katalog berdasarkan kategori?',
    answer:
      'Pilih kategori langsung melalui panel kiri atau tab kategori di halaman Produk Digital—mulai dari Tools & App, eBook & Panduan, eCourse Download, Aset Digital, Extra Bonus, Direktori AI, Startup Tools, Portofolio, hingga Video & Referensi.',
  },
  {
    question: 'Apa saja format produk yang tersedia di katalog?',
    answer:
      'Katalog berisi tautan terkurasi ke web tools, folder materi eCourse Download, eBook panduan PDF, aset desain, direktori AI, portofolio, hingga video referensi.',
  },
  {
    question: 'Bagaimana progres belajar disimpan?',
    answer:
      'Saat membaca materi di menu Jelajahi Kelas, tekan tombol Tandai selesai di bagian bawah pelajaran. Progres belajarmu langsung tersimpan dan dapat dipantau melalui menu Pembelajaran Saya.',
  },
  {
    question: 'Bagaimana cara membuka tautan sumber di tiap kategori?',
    answer:
      'Masuk dengan akun anggota (atau gunakan tombol Masuk cepat sebagai Anggota Demo), lalu klik tombol Buka Tautan atau Salin Tautan pada kartu item maupun jendela detail produk.',
  },
];
