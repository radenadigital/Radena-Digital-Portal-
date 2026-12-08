import {
  ArrowRight,
  ChevronDown,
  GraduationCap,
  Lock,
  LogOut,
  User,
} from 'lucide-react';
import { COURSES, FAQS, type CourseItem } from '../data/catalog';
import type { MemberUser } from './AuthModal';
import { CourseGrid, lessonKey } from './CoursesView';

export function MyLearningView({
  courses = COURSES,
  member,
  completedLessons,
  onLogin,
  onExploreCourses,
  onExploreProducts,
  onOpenCourse,
}: {
  courses?: CourseItem[];
  member: MemberUser | null;
  completedLessons: Set<string>;
  onLogin: () => void;
  onExploreCourses: () => void;
  onExploreProducts: () => void;
  onOpenCourse: (courseId: string) => void;
}) {
  const activeCourses = courses.filter((course) =>
    course.lessons.some((lesson) => completedLessons.has(lessonKey(course.id, lesson.id)))
  );

  return (
    <section className="grid gap-8">
      <div>
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">Ruang Anggota</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          Pembelajaran Saya
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Pantau kelas yang sedang berjalan dan pelajaran yang sudah kamu selesaikan.
        </p>
      </div>

      {!member ? (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
          <Lock className="h-7 w-7 text-[#6b1420]" />
          <h2 className="text-lg font-extrabold text-[#2d0a10]">
            Ruang belajarmu menunggu
          </h2>
          <p className="max-w-sm text-sm text-[#6e5357]">
            Masuk untuk melihat progres kelas dan menyimpan riwayat belajarmu.
          </p>
          <button
            type="button"
            onClick={onLogin}
            className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
          >
            Masuk
          </button>
        </div>
      ) : (
        <div className="grid gap-8">
          {/* Course Progress */}
          <div>
            <h2 className="mb-4 text-lg font-extrabold text-[#2d0a10]">Progres Kelas</h2>
            {activeCourses.length > 0 ? (
              <CourseGrid
                courses={activeCourses}
                completedLessons={completedLessons}
                onOpenCourse={onOpenCourse}
              />
            ) : (
              <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-10 text-center">
                <GraduationCap className="h-7 w-7 text-[#6b1420]" />
                <h3 className="text-base font-extrabold text-[#2d0a10]">
                  {courses.length === 0 ? 'Belum ada kelas tersedia' : 'Belum ada pelajaran selesai'}
                </h3>
                <p className="max-w-sm text-sm text-[#6e5357]">
                  {courses.length === 0
                    ? 'Admin belum menambahkan materi kelas. Kamu dapat menjelajahi katalog produk digital terlebih dahulu.'
                    : 'Buka salah satu kelas dan tandai pelajaran pertamamu selesai untuk melihat progresnya di sini.'}
                </p>
                <button
                  type="button"
                  onClick={onExploreCourses}
                  className="mt-1 inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
                >
                  Jelajahi kelas
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </div>

          {/* Katalog Produk Digital */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#eae0d0] bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-bold text-[#2d0a10]">
                Jelajahi Katalog Produk Digital
              </p>
              <p className="mt-1 text-xs text-[#6e5357]">
                Akses 9 kategori tools, eBook, eCourse Download, aset desain, dan direktori AI yang sudah terbuka untuk akunmu.
              </p>
            </div>
            <button
              type="button"
              onClick={onExploreProducts}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e5ced2] bg-white px-4 text-xs font-bold text-[#6b1420] hover:bg-[#f8ecee] whitespace-nowrap shrink-0"
            >
              Buka Produk Digital
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export function AccountView({
  member,
  completedLessonsCount,
  onLogin,
  onLogout,
}: {
  member: MemberUser | null;
  completedLessonsCount: number;
  onLogin: () => void;
  onLogout: () => void;
}) {
  const initials = member
    ? member.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('')
    : 'MD';

  return (
    <section className="grid gap-6">
      <div>
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">Pengaturan</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          Akun Saya
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Lihat detail keanggotaan dan ringkasan aktivitas belajarmu di Mesin Digital.
        </p>
      </div>

      {member ? (
        <div className="grid gap-5">
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#eae0d0] bg-white p-6">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-[#f8ecee] text-lg font-extrabold text-[#6b1420] border border-[#e5ced2]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-extrabold text-[#2d0a10]">{member.name}</h2>
              <p className="mt-0.5 text-sm text-[#6e5357] break-all">{member.email}</p>
              <p className="mt-1.5 text-xs font-semibold text-[#9a7414]">
                Anggota gratis · Bergabung {member.joinedAt}
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-[#e5ced2] bg-white px-4 text-xs font-bold text-[#6b1420] transition-colors duration-150 hover:bg-[#f8ecee] whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-[#eae0d0] bg-white p-5">
              <p className="text-xs font-semibold text-[#6e5357]">Status Keanggotaan</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#2d0a10]">Aktif Gratis</p>
            </div>
            <div className="rounded-xl border border-[#eae0d0] bg-white p-5">
              <p className="text-xs font-semibold text-[#6e5357]">Pelajaran Selesai</p>
              <p className="mt-1.5 text-xl font-extrabold text-[#2d0a10] tabular-nums">
                {completedLessonsCount} pelajaran
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
          <User className="h-7 w-7 text-[#6b1420]" />
          <h2 className="text-lg font-extrabold text-[#2d0a10]">Kamu belum masuk</h2>
          <p className="max-w-sm text-sm text-[#6e5357]">
            Masuk dengan akun anggota untuk mengelola profil, mengunduh produk digital,
            dan menyimpan progres kelas.
          </p>
          <button
            type="button"
            onClick={onLogin}
            className="mt-2 inline-flex h-10 items-center justify-center rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
          >
            Masuk
          </button>
        </div>
      )}
    </section>
  );
}

export function HelpView() {
  return (
    <section className="grid gap-6">
      <div>
        <p className="text-xs font-bold tracking-wide text-[#9a7414]">Pusat Bantuan</p>
        <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
          Ada yang bisa dibantu?
        </h1>
        <p className="mt-2 text-sm text-[#6e5357]">
          Jawaban singkat tentang cara menggunakan produk digital dan kelas di Mesin Digital.
        </p>
      </div>

      <div className="grid max-w-3xl gap-2.5">
        {FAQS.map((faq) => (
          <details
            key={faq.question}
            className="group rounded-2xl border border-[#eae0d0] bg-white px-5"
          >
            <summary className="flex min-h-[54px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-sm font-extrabold text-[#2d0a10] [&::-webkit-details-marker]:hidden">
              <span>{faq.question}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-[#6e5357] transition-transform duration-150 group-open:rotate-180" />
            </summary>
            <p className="pb-4 text-sm leading-relaxed text-[#6e5357]">{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
