import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer as createViteServer } from 'vite';
import {
  CATALOG_SECTIONS,
  COURSES,
  HERO_IMAGE,
  type CatalogResourceItem,
  type CourseItem,
} from './src/data/catalog.ts';
import { extractYouTubeId } from './src/utils/url.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'admin-store.json');

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface AdminStore {
  adminPasswordHash: string | null;
  customCourses: CourseItem[];
  customCatalogItems: CatalogResourceItem[];
}

function readStore(): AdminStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { adminPasswordHash: null, customCourses: [], customCatalogItems: [] };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<AdminStore>;
    return {
      adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      customCourses: Array.isArray(parsed.customCourses) ? parsed.customCourses : [],
      customCatalogItems: Array.isArray(parsed.customCatalogItems) ? parsed.customCatalogItems : [],
    };
  } catch {
    return { adminPasswordHash: null, customCourses: [], customCatalogItems: [] };
  }
}

function writeStore(store: AdminStore): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function createAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 8 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Sesi admin diperlukan. Silakan masuk terlebih dahulu.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ message: 'Sesi admin berakhir atau tidak valid. Masuk kembali.' });
    return;
  }
  next();
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function slugifyId(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${base || 'item'}-${crypto.randomBytes(3).toString('hex')}`;
}

const PRESET_COURSE_CATEGORY_META: Record<string, { toneKey: CourseItem['toneKey']; defaultImage: string }> = {
  desain: {
    toneKey: 'design',
    defaultImage: '/src/assets/images/course_design_visual_1796699852049.jpg',
  },
  menulis: {
    toneKey: 'writing',
    defaultImage: '/src/assets/images/course_creative_writing_1796699851895.jpg',
  },
  produktivitas: {
    toneKey: 'productivity',
    defaultImage: '/src/assets/images/course_productive_rhythm_1796699852202.jpg',
  },
};

function getCourseVisualMeta(category: string): { toneKey: CourseItem['toneKey']; defaultImage: string } {
  const preset = PRESET_COURSE_CATEGORY_META[category.trim().toLowerCase()];
  if (preset) return preset;
  return {
    toneKey: 'design',
    defaultImage: HERO_IMAGE,
  };
}

function resolveServerPort(isProduction: boolean): number {
  const portFlagIndex = process.argv.indexOf('--port');
  if (portFlagIndex !== -1) {
    const cliPort = Number(process.argv[portFlagIndex + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0) return cliPort;
  }
  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0) {
    // In dev containers nginx occupies 8080 and proxies to 3000
    if (!isProduction && envPort === 8080) return 3000;
    return envPort;
  }
  return 3000;
}

async function startServer() {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';
  const port = resolveServerPort(isProduction);

  app.use(express.json({ limit: '1mb' }));

  // Public custom additions (merged cleanly on client)
  app.get('/api/custom-content', (_req, res) => {
    const store = readStore();
    res.json({
      courses: store.customCourses,
      catalogItems: store.customCatalogItems,
    });
  });

  // Lesson content endpoint (supports both built-in and admin-added courses)
  app.get('/api/courses/:courseId/lessons/:lessonId', (req, res) => {
    const store = readStore();
    const allCourses = [...COURSES, ...store.customCourses];
    const course = allCourses.find((item) => item.id === req.params.courseId);
    const lesson = course?.lessons.find(
      (item) => item.id === req.params.lessonId
    );
    if (!course || !lesson) {
      res.status(404).json({ message: 'Pelajaran tidak ditemukan.' });
      return;
    }

    res.json({
      paragraphs: [
        lesson.paragraphs[0] ?? '',
        lesson.paragraphs[1] ?? '',
        lesson.exercise ?? '',
      ],
      youtubeUrl: lesson.youtubeUrl ?? null,
      module: lesson.module ?? null,
    });
  });

  // Admin status & auth endpoints
  app.get('/api/admin/status', (_req, res) => {
    const store = readStore();
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      hasEnvPasscode,
      claimed: Boolean(store.adminPasswordHash),
      ready: hasEnvPasscode || Boolean(store.adminPasswordHash),
    });
  });

  // One-time bootstrap claim route when ADMIN_PASSCODE is unset and no hash exists
  app.post('/api/admin/setup', (req, res) => {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(409).json({
        message: 'Kata sandi admin sudah diatur melalui konfigurasi server.',
      });
      return;
    }
    const store = readStore();
    if (store.adminPasswordHash) {
      res.status(409).json({
        message: 'Kata sandi admin sudah dibuat. Silakan masuk menggunakan kata sandi tersebut.',
      });
      return;
    }
    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 8) {
      res.status(400).json({ message: 'Kata sandi admin minimal 8 karakter.' });
      return;
    }

    store.adminPasswordHash = hashPassword(password);
    writeStore(store);

    const token = createAdminToken();
    res.status(201).json({ token });
  });

  // Brute-force protection for admin login (max 5 failed attempts per 15 minutes per IP)
  const MAX_ADMIN_ATTEMPTS = 5;
  const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;
  const adminAttempts = new Map<string, { count: number; resetAt: number }>();

  function getClientIp(req: Request): string {
    const fwd = req.headers['x-forwarded-for'];
    if (typeof fwd === 'string' && fwd.trim()) {
      return fwd.split(',')[0].trim();
    }
    return req.ip || req.socket.remoteAddress || 'unknown';
  }

  function isRateLimited(ip: string): number | null {
    const record = adminAttempts.get(ip);
    if (!record) return null;
    if (Date.now() > record.resetAt) {
      adminAttempts.delete(ip);
      return null;
    }
    if (record.count >= MAX_ADMIN_ATTEMPTS) {
      return Math.ceil((record.resetAt - Date.now()) / 60000);
    }
    return null;
  }

  function recordFailedAttempt(ip: string): void {
    const now = Date.now();
    const record = adminAttempts.get(ip);
    if (!record || now > record.resetAt) {
      adminAttempts.set(ip, { count: 1, resetAt: now + LOCKOUT_WINDOW_MS });
      return;
    }
    record.count += 1;
  }

  // Admin sign-in route
  app.post('/api/admin/login', (req, res) => {
    const ip = getClientIp(req);
    const waitMinutes = isRateLimited(ip);
    if (waitMinutes !== null) {
      res.status(429).json({
        message: `Terlalu banyak percobaan gagal. Coba lagi dalam ${waitMinutes} menit.`,
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password) {
      res.status(400).json({ message: 'Masukkan kata sandi admin.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        recordFailedAttempt(ip);
        res.status(401).json({ message: 'Kata sandi admin tidak sesuai.' });
        return;
      }
      adminAttempts.delete(ip);
      res.json({ token: createAdminToken() });
      return;
    }

    const store = readStore();
    if (!store.adminPasswordHash) {
      res.status(400).json({ message: 'Kata sandi admin belum diatur. Lakukan aktivasi terlebih dahulu.' });
      return;
    }

    if (!verifyPasswordHash(password, store.adminPasswordHash)) {
      recordFailedAttempt(ip);
      res.status(401).json({ message: 'Kata sandi admin tidak sesuai.' });
      return;
    }

    adminAttempts.delete(ip);
    res.json({ token: createAdminToken() });
  });

  function parseValidatedCourseInput(
    rawBody: unknown,
    existingCourse?: CourseItem
  ): { error?: string; course?: CourseItem } {
    const body = (rawBody ?? {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const category = typeof body.category === 'string' ? body.category.trim() : '';
    const level = typeof body.level === 'string' ? body.level.trim() : 'Pemula';
    const description =
      typeof body.description === 'string' ? body.description.trim() : '';
    const rawLessons = Array.isArray(body.lessons) ? body.lessons : [];

    if (title.length < 3 || title.length > 120) {
      return { error: 'Judul kursus harus 3–120 karakter.' };
    }
    if (category.length < 2 || category.length > 50) {
      return { error: 'Nama kategori kursus harus 2–50 karakter.' };
    }
    const categoryMeta = getCourseVisualMeta(category);
    if (description.length < 10 || description.length > 300) {
      return { error: 'Deskripsi kursus harus 10–300 karakter.' };
    }
    if (rawLessons.length < 1 || rawLessons.length > 50) {
      return { error: 'Tambahkan 1 hingga 50 pelajaran dalam satu kursus.' };
    }

    const existingLessonIds = new Set(existingCourse?.lessons.map((l) => l.id) ?? []);
    const lessons: CourseItem['lessons'] = [];
    for (let i = 0; i < rawLessons.length; i++) {
      const l = rawLessons[i] as Record<string, unknown>;
      const rawId = typeof l?.id === 'string' ? l.id.trim() : '';
      const lTitle = typeof l?.title === 'string' ? l.title.trim() : '';
      const minutes = Number(l?.minutes);
      const moduleName = typeof l?.module === 'string' ? l.module.trim() : '';
      const p1 = typeof l?.paragraph1 === 'string' ? l.paragraph1.trim() : '';
      const p2 = typeof l?.paragraph2 === 'string' ? l.paragraph2.trim() : '';
      const exercise = typeof l?.exercise === 'string' ? l.exercise.trim() : '';
      const youtubeUrl = typeof l?.youtubeUrl === 'string' ? l.youtubeUrl.trim() : '';

      if (
        !lTitle ||
        (!p1 && !youtubeUrl) ||
        !Number.isFinite(minutes) ||
        minutes < 1 ||
        minutes > 180
      ) {
        return {
          error: `Pelajaran ke-${i + 1} wajib diisi judul, durasi 1–180 menit, serta materi bacaan atau link YouTube.`,
        };
      }

      if (moduleName.length > 60) {
        return {
          error: `Nama kelompok/bab pada pelajaran ke-${i + 1} maksimal 60 karakter.`,
        };
      }

      if (youtubeUrl && !extractYouTubeId(youtubeUrl)) {
        return {
          error: `Link YouTube pada pelajaran ke-${i + 1} tidak valid. Gunakan tautan YouTube (youtube.com atau youtu.be).`,
        };
      }

      const paragraphs = [p1, p2].filter(Boolean);
      lessons.push({
        id: rawId && existingLessonIds.has(rawId) ? rawId : slugifyId(lTitle),
        title: lTitle,
        minutes: Math.round(minutes),
        ...(moduleName ? { module: moduleName } : {}),
        ...(youtubeUrl ? { youtubeUrl } : {}),
        paragraphs,
        exercise,
      });
    }

    return {
      course: {
        id: existingCourse?.id ?? slugifyId(title),
        category,
        toneKey: categoryMeta.toneKey,
        image: categoryMeta.defaultImage,
        level: ['Pemula', 'Menengah', 'Lanjutan'].includes(level) ? level : 'Pemula',
        access: 'free',
        title,
        description,
        lessons,
      },
    };
  }

  // Admin: Create interactive course
  app.post('/api/admin/courses', requireAdminAuth, (req, res) => {
    const result = parseValidatedCourseInput(req.body);
    if (result.error || !result.course) {
      res.status(400).json({ message: result.error || 'Data kursus tidak valid.' });
      return;
    }

    const store = readStore();
    store.customCourses.unshift(result.course);
    writeStore(store);

    res.status(201).json({ course: result.course });
  });

  // Admin: Update interactive course
  app.put('/api/admin/courses/:id', requireAdminAuth, (req, res) => {
    const store = readStore();
    const idx = store.customCourses.findIndex((c) => c.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({ message: 'Kursus tidak ditemukan.' });
      return;
    }

    const result = parseValidatedCourseInput(req.body, store.customCourses[idx]);
    if (result.error || !result.course) {
      res.status(400).json({ message: result.error || 'Data kursus tidak valid.' });
      return;
    }

    store.customCourses[idx] = result.course;
    writeStore(store);

    res.json({ course: result.course });
  });

  // Admin: Delete custom course
  app.delete('/api/admin/courses/:id', requireAdminAuth, (req, res) => {
    const store = readStore();
    const before = store.customCourses.length;
    store.customCourses = store.customCourses.filter((c) => c.id !== req.params.id);
    if (store.customCourses.length === before) {
      res.status(404).json({ message: 'Kursus kustom tidak ditemukan.' });
      return;
    }
    writeStore(store);
    res.json({ ok: true });
  });

  // Admin: Create categorized catalog item (e.g., eCourse, Tools & App, eBook, etc.)
  app.post('/api/admin/catalog', requireAdminAuth, (req, res) => {
    const sectionId = typeof req.body?.sectionId === 'string' ? req.body.sectionId.trim() : '';
    const subIndex = Number(req.body?.subIndex);
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const description =
      typeof req.body?.description === 'string' ? req.body.description.trim() : '';
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';

    const secIndex = CATALOG_SECTIONS.findIndex((s) => s.id === sectionId);
    if (secIndex < 0) {
      res.status(400).json({ message: 'Kategori katalog tidak valid.' });
      return;
    }
    const sec = CATALOG_SECTIONS[secIndex];
    const safeSubIndex =
      Number.isInteger(subIndex) && subIndex >= 0 && subIndex < sec.subs.length
        ? subIndex
        : 0;

    if (title.length < 3 || title.length > 140) {
      res.status(400).json({ message: 'Judul item harus 3–140 karakter.' });
      return;
    }
    if (description.length < 10 || description.length > 350) {
      res.status(400).json({ message: 'Deskripsi item harus 10–350 karakter.' });
      return;
    }
    if (!isSafeHttpUrl(url)) {
      res.status(400).json({ message: 'Tautan sumber wajib menggunakan URL http:// atau https:// yang valid.' });
      return;
    }

    const newItem: CatalogResourceItem = {
      id: `custom-${slugifyId(title)}`,
      index: Date.now(),
      sectionId: sec.id,
      sectionIndex: secIndex,
      sectionName: sec.name,
      sectionCode: sec.code,
      sectionColor: sec.col,
      subIndex: safeSubIndex,
      subName: sec.subs[safeSubIndex] ?? 'Lainnya',
      title,
      description,
      url,
      isPdf: url.toLowerCase().endsWith('.pdf'),
    };

    const store = readStore();
    store.customCatalogItems.unshift(newItem);
    writeStore(store);

    res.status(201).json({ item: newItem });
  });

  // Admin: Delete custom catalog item
  app.delete('/api/admin/catalog/:id', requireAdminAuth, (req, res) => {
    const store = readStore();
    const before = store.customCatalogItems.length;
    store.customCatalogItems = store.customCatalogItems.filter((i) => i.id !== req.params.id);
    if (store.customCatalogItems.length === before) {
      res.status(404).json({ message: 'Item katalog kustom tidak ditemukan.' });
      return;
    }
    writeStore(store);
    res.json({ ok: true });
  });

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Mesin Digital server running at http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
