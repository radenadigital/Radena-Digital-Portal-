import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Crown,
  ExternalLink,
  Lock,
  Pencil,
  PlayCircle,
  Plus,
  SearchX,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  COURSES,
  HERO_IMAGE,
  type CourseItem,
  type LessonItem,
} from '../data/catalog';
import {
  UPGRADE_FULL_ACCESS_URL,
  canAccessCourse,
  isCourseFree,
} from '../utils/access';
import {
  createFirestoreCourse,
  deleteFirestoreCourse,
  lessonItemToDraft,
  updateFirestoreCourse,
  updateFirestoreCourseLessons,
  type CourseDraftInput,
  type LessonDraftInput,
} from '../utils/firebaseContent';
import { getSafeHref, getYouTubeEmbedUrl } from '../utils/url';
import type { MemberUser } from './AuthModal';
import { CourseDeleteModal, CourseEditorModal } from './CourseEditorModal';
import { LessonDeleteModal, LessonEditorModal } from './LessonEditorModal';

interface CoursesViewProps {
  courses?: CourseItem[];
  query: string;
  onClearQuery: () => void;
  member: MemberUser | null;
  hasFullAccess?: boolean;
  completedLessons: Set<string>;
  selectedCourseId: string | null;
  selectedLessonId: string | null;
  onSelectCourse: (courseId: string | null, lessonId?: string | null) => void;
  onToggleLesson: (courseId: string, lessonId: string) => void;
  onRequireSignup: () => void;
  onNavigateProducts: () => void;
  isAdmin?: boolean;
  firebaseUid?: string | null;
  onCourseUpdated?: () => Promise<void>;
  onNotify?: (msg: string) => void;
}

export function lessonKey(courseId: string, lessonId: string): string {
  return `${courseId}/${lessonId}`;
}

function CourseThumbnail({ course }: { course: CourseItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="relative aspect-[2.15/1] w-full overflow-hidden bg-[#f8ecee]">
      {!imgFailed ? (
        <img
          src={course.image}
          alt={course.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#f8ecee] to-[#fbf3e2] p-4 text-center">
          <span className="text-xs font-bold text-[#6b1420]">{course.title}</span>
        </div>
      )}
    </div>
  );
}

export function CourseGrid({
  courses,
  completedLessons,
  onOpenCourse,
  member = null,
  hasFullAccess = false,
  canManageCourses = false,
  onEditCourse,
  onDeleteCourse,
}: {
  courses: CourseItem[];
  completedLessons: Set<string>;
  onOpenCourse: (courseId: string) => void;
  member?: MemberUser | null;
  hasFullAccess?: boolean;
  canManageCourses?: boolean;
  onEditCourse?: (course: CourseItem) => void;
  onDeleteCourse?: (course: CourseItem) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {courses.map((course) => {
        const doneCount = course.lessons.filter((l) =>
          completedLessons.has(lessonKey(course.id, l.id))
        ).length;
        const totalMinutes = course.lessons.reduce((sum, l) => sum + l.minutes, 0);
        const moduleCount = new Set(
          course.lessons.map((l) => l.module?.trim()).filter(Boolean)
        ).size;
        const freeCourse = isCourseFree(course);
        const unlocked = canAccessCourse(course, member, hasFullAccess);

        return (
          <article
            key={course.id}
            className="group flex flex-col overflow-hidden rounded-[16px] border border-[#e6dbc8] bg-white p-2.5 shadow-[0_2px_10px_rgba(45,10,16,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#d4be96] hover:shadow-md"
          >
            <button
              type="button"
              onClick={() => onOpenCourse(course.id)}
              aria-label={`Buka kelas ${course.title}`}
              className="block w-full overflow-hidden rounded-[11px] text-left focus-visible:outline-offset-[-3px]"
            >
              <CourseThumbnail course={course} />
            </button>

            <div className="flex flex-1 flex-col px-2.5 pt-3.5 pb-2">
              {/* Clean unboxed metadata */}
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6e5357]">
                <span className="text-[#570d14]">{course.category}</span>
                <span aria-hidden="true">·</span>
                <span>{course.level}</span>
                <span aria-hidden="true">·</span>
                {freeCourse ? (
                  <span className="text-[#246047]">Gratis</span>
                ) : (
                  <span className="inline-flex items-center gap-1 font-bold text-[#9a7414]">
                    <Crown className="h-3 w-3" />
                    Full Akses
                  </span>
                )}
              </div>

              <h3 className="font-display-serif mt-2 text-[18px] font-bold leading-snug tracking-tight text-[#2d0a10]">
                <button
                  type="button"
                  onClick={() => onOpenCourse(course.id)}
                  className="text-left transition-colors duration-150 hover:text-[#570d14]"
                >
                  {course.title}
                </button>
              </h3>

              <p className="mt-1.5 text-[13px] leading-relaxed text-[#6e5357]">
                {course.description}
              </p>

              {doneCount > 0 && (
                <div className="mt-4 flex items-center gap-2.5 text-xs font-semibold text-[#6b1420] tabular-nums">
                  <progress
                    value={doneCount}
                    max={course.lessons.length}
                    aria-label="Progres kelas"
                    className="h-1.5 w-full overflow-hidden rounded-full accent-[#6b1420]"
                  />
                  <span className="whitespace-nowrap shrink-0">
                    {doneCount}/{course.lessons.length} selesai
                  </span>
                </div>
              )}

              <div className="mt-auto flex items-center gap-3 border-t border-[#eae0d0] pt-3.5 text-xs font-semibold text-[#6e5357] tabular-nums">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <BookOpen className="h-3.5 w-3.5" />
                  {moduleCount > 0
                    ? `${moduleCount} bab · ${course.lessons.length} materi`
                    : `${course.lessons.length} pelajaran`}
                </span>
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <Clock className="h-3.5 w-3.5" />
                  {totalMinutes} menit
                </span>
                <div className="ml-auto flex items-center gap-1.5 shrink-0">
                  {canManageCourses && onEditCourse && onDeleteCourse && (
                    <>
                      <button
                        type="button"
                        onClick={() => onEditCourse(course)}
                        aria-label={`Edit kelas ${course.title}`}
                        title="Edit info kelas"
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#e3cc98] bg-[#fbf3e2] text-[#6b1420] transition-colors hover:bg-[#f6ebc8]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteCourse(course)}
                        aria-label={`Hapus kelas ${course.title}`}
                        title="Hapus kelas"
                        className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#932e4c] transition-colors hover:bg-[#fff0f2]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenCourse(course.id)}
                    aria-label={`Buka ${course.title}`}
                    title={
                      !freeCourse && (!member || !unlocked)
                        ? 'Kelas khusus Member Full Akses'
                        : `Buka ${course.title}`
                    }
                    className={`inline-grid h-8 w-8 place-items-center rounded-lg transition-colors duration-150 ${
                      !freeCourse && member && !unlocked
                        ? 'bg-[#fbf3e2] text-[#9a7414] hover:bg-[#f6ebc8]'
                        : 'bg-[#f8ecee] text-[#6b1420] hover:bg-[#f1dce0]'
                    }`}
                  >
                    {!freeCourse && (!member || !unlocked) ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

function LessonReader({
  course,
  lesson,
  isCompleted,
  onToggle,
  onNext,
}: {
  course: CourseItem;
  lesson: LessonItem;
  isCompleted: boolean;
  onToggle: () => void;
  onNext: (() => void) | null;
}) {
  const [paragraphs, setParagraphs] = useState<[string, string, string]>([
    lesson.paragraphs[0] ?? '',
    lesson.paragraphs[1] ?? '',
    lesson.exercise ?? '',
  ]);
  const [youtubeUrl, setYoutubeUrl] = useState<string | null>(lesson.youtubeUrl ?? null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const p1 = lesson.paragraphs[0] ?? '';
    const p2 = lesson.paragraphs[1] ?? '';
    const ex = lesson.exercise ?? '';
    const yt = lesson.youtubeUrl ?? null;
    setParagraphs([p1, p2, ex]);
    setYoutubeUrl(yt);

    if (p1 || yt) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    fetch(`/api/courses/${course.id}/lessons/${lesson.id}`, {
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.paragraphs && Array.isArray(data.paragraphs) && data.paragraphs.length >= 3) {
          setParagraphs([
            data.paragraphs[0] ?? '',
            data.paragraphs[1] ?? '',
            data.paragraphs[2] ?? '',
          ]);
        }
        if (typeof data?.youtubeUrl === 'string' && data.youtubeUrl.trim()) {
          setYoutubeUrl(data.youtubeUrl);
        }
      })
      .catch(() => {
        // Fallback already populated
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [course.id, lesson]);

  const index = course.lessons.findIndex((l) => l.id === lesson.id);
  const embedUrl = youtubeUrl ? getYouTubeEmbedUrl(youtubeUrl) : null;

  return (
    <article className="rounded-2xl border border-[#eae0d0] bg-white p-6 sm:p-8">
      <p className="text-xs font-bold tracking-wide text-[#9a7414] tabular-nums">
        {lesson.module ? `${lesson.module} · ` : ''}
        Pelajaran {index + 1} dari {course.lessons.length}
      </p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-[#2d0a10] sm:text-3xl">
        {lesson.title}
      </h2>
      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-[#6e5357] tabular-nums">
        <Clock className="h-3.5 w-3.5" />
        {lesson.minutes} menit · {embedUrl ? 'Video & materi' : 'Bacaan & latihan'}
      </p>

      {embedUrl && youtubeUrl && (
        <div className="mt-5 grid gap-2">
          <div className="aspect-video w-full overflow-hidden rounded-xl border border-[#eae0d0] bg-[#1f060a]">
            <iframe
              src={embedUrl}
              title={`Video ${lesson.title}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
          <div className="flex justify-end">
            <a
              href={getSafeHref(youtubeUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6b1420] hover:underline"
            >
              Buka video di YouTube
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}

      {(paragraphs[0] || paragraphs[1]) && (
        <div className={`mt-5 grid gap-4 text-[15px] leading-relaxed text-[#4d2c31] ${loading ? 'opacity-80' : ''}`}>
          {paragraphs[0] && <p>{paragraphs[0]}</p>}
          {paragraphs[1] && <p>{paragraphs[1]}</p>}
        </div>
      )}

      {paragraphs[2] && (
        <div className="mt-6 rounded-xl border border-[#e3cc98] bg-[#fbf3e2] p-4">
          <p className="flex items-center gap-2 text-xs font-extrabold text-[#6b1420]">
            <Sparkles className="h-4 w-4 text-[#9a7414]" />
            Latihan singkat
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4d2c31]">{paragraphs[2]}</p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#eae0d0] pt-5">
        <button
          type="button"
          onClick={onToggle}
          className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold transition-colors duration-150 whitespace-nowrap ${
            isCompleted
              ? 'border border-[#e5ced2] bg-white text-[#6b1420] hover:bg-[#f8ecee]'
              : 'bg-[#6b1420] text-white shadow-xs hover:bg-[#510d16]'
          }`}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isCompleted ? 'Batalkan selesai' : 'Tandai selesai'}
        </button>

        {onNext && (
          <button
            type="button"
            onClick={onNext}
            className="inline-flex h-10 items-center gap-1.5 text-xs font-extrabold text-[#6b1420] hover:underline whitespace-nowrap"
          >
            Pelajaran selanjutnya
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}

export function CoursesView({
  courses = COURSES,
  query,
  onClearQuery,
  member,
  hasFullAccess = false,
  completedLessons,
  selectedCourseId,
  selectedLessonId,
  onSelectCourse,
  onToggleLesson,
  onRequireSignup,
  onNavigateProducts,
  isAdmin = false,
  firebaseUid = null,
  onCourseUpdated,
  onNotify,
}: CoursesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [heroImgError, setHeroImgError] = useState(false);
  const catalogRef = useRef<HTMLElement>(null);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [editingLesson, setEditingLesson] = useState<LessonItem | null>(null);
  const [deletingLesson, setDeletingLesson] = useState<LessonItem | null>(null);
  const [lessonMutationBusy, setLessonMutationBusy] = useState(false);
  const [lessonMutationError, setLessonMutationError] = useState('');

  const [courseEditorOpen, setCourseEditorOpen] = useState(false);
  const [courseEditorMode, setCourseEditorMode] = useState<'create' | 'edit'>('create');
  const [editingCourse, setEditingCourse] = useState<CourseItem | null>(null);
  const [deletingCourse, setDeletingCourse] = useState<CourseItem | null>(null);
  const [courseMutationBusy, setCourseMutationBusy] = useState(false);
  const [courseMutationError, setCourseMutationError] = useState('');

  const canManageCourses = Boolean(isAdmin && firebaseUid);

  const existingCourseCategories = Array.from(
    new Set(courses.map((c) => c.category.trim()).filter(Boolean))
  );
  const availableCategories = ['Semua', ...existingCourseCategories];

  useEffect(() => {
    if (selectedCategory !== 'Semua' && !availableCategories.includes(selectedCategory)) {
      setSelectedCategory('Semua');
    }
  }, [courses, selectedCategory]);

  useEffect(() => {
    setEditorOpen(false);
    setEditingLesson(null);
    setDeletingLesson(null);
    setLessonMutationError('');
  }, [selectedCourseId]);

  function openCreateCourseModal() {
    setCourseMutationError('');
    setCourseEditorMode('create');
    setEditingCourse(null);
    setCourseEditorOpen(true);
  }

  function openEditCourseModal(course: CourseItem) {
    setCourseMutationError('');
    setCourseEditorMode('edit');
    setEditingCourse(course);
    setCourseEditorOpen(true);
  }

  function openDeleteCourseModal(course: CourseItem) {
    setCourseMutationError('');
    setDeletingCourse(course);
  }

  async function handleSaveCourse(draft: CourseDraftInput) {
    if (!canManageCourses || !firebaseUid) return;
    setCourseMutationError('');
    setCourseMutationBusy(true);
    try {
      let savedCourse: CourseItem;
      if (courseEditorMode === 'edit' && editingCourse) {
        savedCourse = await updateFirestoreCourse(editingCourse.id, editingCourse, draft);
      } else {
        savedCourse = await createFirestoreCourse(firebaseUid, draft);
      }

      await onCourseUpdated?.();
      setCourseEditorOpen(false);
      setEditingCourse(null);
      onSelectCourse(savedCourse.id, savedCourse.lessons[0]?.id ?? null);
      onNotify?.(
        courseEditorMode === 'edit'
          ? `Kelas "${savedCourse.title}" berhasil diperbarui.`
          : `Kelas "${savedCourse.title}" berhasil ditambahkan ke Jelajahi Kelas.`
      );
    } catch (err) {
      setCourseMutationError(
        err instanceof Error
          ? err.message
          : 'Gagal menyimpan kelas. Silakan coba lagi.'
      );
    } finally {
      setCourseMutationBusy(false);
    }
  }

  async function handleConfirmDeleteCourse() {
    if (!canManageCourses || !deletingCourse) return;
    setCourseMutationError('');
    setCourseMutationBusy(true);
    try {
      const deletedId = deletingCourse.id;
      const deletedTitle = deletingCourse.title;
      await deleteFirestoreCourse(deletedId);
      await onCourseUpdated?.();
      setDeletingCourse(null);
      if (selectedCourseId === deletedId) {
        onSelectCourse(null);
      }
      onNotify?.(`Kelas "${deletedTitle}" berhasil dihapus.`);
    } catch (err) {
      setCourseMutationError(
        err instanceof Error
          ? err.message
          : 'Gagal menghapus kelas. Silakan coba lagi.'
      );
    } finally {
      setCourseMutationBusy(false);
    }
  }

  const courseModals = canManageCourses ? (
    <>
      <CourseEditorModal
        open={courseEditorOpen}
        mode={courseEditorMode}
        initialCourse={editingCourse}
        existingCategories={existingCourseCategories}
        busy={courseMutationBusy}
        error={courseMutationError}
        onClose={() => {
          if (!courseMutationBusy) setCourseEditorOpen(false);
        }}
        onSubmit={handleSaveCourse}
      />
      <CourseDeleteModal
        course={deletingCourse}
        busy={courseMutationBusy}
        error={courseMutationError}
        onClose={() => {
          if (!courseMutationBusy) setDeletingCourse(null);
        }}
        onConfirm={handleConfirmDeleteCourse}
      />
    </>
  ) : null;

  const selectedCourse = selectedCourseId
    ? courses.find((c) => c.id === selectedCourseId) ?? null
    : null;

  if (selectedCourse) {
    const freeCourse = isCourseFree(selectedCourse);
    const courseUnlocked = canAccessCourse(selectedCourse, member, hasFullAccess);
    const activeLesson =
      selectedCourse.lessons.find((l) => l.id === selectedLessonId) ??
      selectedCourse.lessons[0] ??
      null;
    const activeIndex = activeLesson
      ? selectedCourse.lessons.findIndex((l) => l.id === activeLesson.id)
      : -1;
    const nextLesson =
      activeIndex >= 0 ? selectedCourse.lessons[activeIndex + 1] ?? null : null;
    const totalMinutes = selectedCourse.lessons.reduce((sum, l) => sum + l.minutes, 0);

    const moduleSuggestions = Array.from(
      new Set(
        selectedCourse.lessons
          .map((l) => l.module?.trim() ?? '')
          .filter(Boolean)
      )
    );

    function openCreateLessonModal() {
      setLessonMutationError('');
      setEditorMode('create');
      setEditingLesson(null);
      setEditorOpen(true);
    }

    function openEditLessonModal(lesson: LessonItem) {
      setLessonMutationError('');
      setEditorMode('edit');
      setEditingLesson(lesson);
      setEditorOpen(true);
    }

    function openDeleteLessonModal(lesson: LessonItem) {
      setLessonMutationError('');
      setDeletingLesson(lesson);
    }

    async function handleSaveLesson(draft: LessonDraftInput) {
      if (!isAdmin || !selectedCourse) return;
      setLessonMutationError('');
      setLessonMutationBusy(true);
      try {
        const currentDrafts = selectedCourse.lessons.map(lessonItemToDraft);
        let nextDrafts: LessonDraftInput[];

        if (editorMode === 'edit' && editingLesson) {
          nextDrafts = currentDrafts.map((item) =>
            item.id === editingLesson.id ? { ...draft, id: editingLesson.id } : item
          );
        } else {
          if (currentDrafts.length >= 50) {
            throw new Error('Maksimal 50 materi pelajaran dalam satu kelas.');
          }
          nextDrafts = [...currentDrafts, draft];
        }

        const updatedCourse = await updateFirestoreCourseLessons(
          selectedCourse,
          nextDrafts
        );
        await onCourseUpdated?.();

        const targetLessonId =
          editorMode === 'edit' && editingLesson
            ? editingLesson.id
            : updatedCourse.lessons[updatedCourse.lessons.length - 1]?.id ?? null;

        setEditorOpen(false);
        setEditingLesson(null);
        if (targetLessonId) {
          onSelectCourse(selectedCourse.id, targetLessonId);
        }
        onNotify?.(
          editorMode === 'edit'
            ? `Materi "${draft.title.trim()}" berhasil diperbarui.`
            : `Materi "${draft.title.trim()}" berhasil ditambahkan ke daftar pelajaran.`
        );
      } catch (err) {
        setLessonMutationError(
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan materi pelajaran. Silakan coba lagi.'
        );
      } finally {
        setLessonMutationBusy(false);
      }
    }

    async function handleConfirmDeleteLesson() {
      if (!isAdmin || !selectedCourse || !deletingLesson) return;
      if (selectedCourse.lessons.length <= 1) {
        setLessonMutationError('Minimal harus ada 1 materi pelajaran dalam kelas.');
        return;
      }
      setLessonMutationError('');
      setLessonMutationBusy(true);
      try {
        const deletedTitle = deletingLesson.title;
        const deletedId = deletingLesson.id;
        const nextDrafts = selectedCourse.lessons
          .filter((l) => l.id !== deletedId)
          .map(lessonItemToDraft);

        const updatedCourse = await updateFirestoreCourseLessons(
          selectedCourse,
          nextDrafts
        );
        await onCourseUpdated?.();

        setDeletingLesson(null);
        if (activeLesson?.id === deletedId) {
          onSelectCourse(selectedCourse.id, updatedCourse.lessons[0]?.id ?? null);
        }
        onNotify?.(`Materi "${deletedTitle}" dihapus dari daftar pelajaran.`);
      } catch (err) {
        setLessonMutationError(
          err instanceof Error
            ? err.message
            : 'Gagal menghapus materi pelajaran. Silakan coba lagi.'
        );
      } finally {
        setLessonMutationBusy(false);
      }
    }

    return (
      <div className="grid gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onSelectCourse(null)}
            className="inline-flex h-10 items-center gap-1.5 text-xs font-extrabold text-[#6b1420] hover:underline whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke katalog kelas
          </button>

          {canManageCourses && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditCourseModal(selectedCourse)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-3 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit kelas
              </button>
              <button
                type="button"
                onClick={() => openDeleteCourseModal(selectedCourse)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#eae0d0] bg-white px-3 text-xs font-bold text-[#932e4c] hover:bg-[#fff0f2] whitespace-nowrap"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus kelas
              </button>
              <button
                type="button"
                onClick={openCreateCourseModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6b1420] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah kelas baru
              </button>
            </div>
          )}
        </div>

        {/* Course detail banner */}
        <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] lg:grid-cols-[1.25fr_1fr]">
          <div className="flex flex-col justify-center p-7 sm:p-9">
            <div className="flex items-center gap-2 text-xs font-bold text-[#9a7414]">
              <span>{selectedCourse.category}</span>
              <span aria-hidden="true">·</span>
              <span>{selectedCourse.level}</span>
              <span aria-hidden="true">·</span>
              <span className={freeCourse ? 'text-[#246047]' : 'inline-flex items-center gap-1 text-[#9a7414]'}>
                {!freeCourse && <Crown className="h-3.5 w-3.5" />}
                {freeCourse ? 'Gratis' : 'Full Akses'}
              </span>
            </div>
            <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-[#2d0a10] sm:text-4xl">
              {selectedCourse.title}
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#4d2c31]">
              {selectedCourse.description}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs font-bold text-[#6b1420] tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                {selectedCourse.lessons.length} pelajaran
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {totalMinutes} menit
              </span>
            </div>
          </div>

          <div className="min-h-[210px] bg-[#f3dce0]">
            <img
              src={selectedCourse.image}
              alt={selectedCourse.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </section>

        {/* Lessons + Reader */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[0.85fr_1.35fr]">
          <section className="rounded-2xl border border-[#eae0d0] bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-extrabold text-[#2d0a10]">Daftar pelajaran</h2>
                <span className="font-mono-code text-xs font-semibold text-[#6e5357] tabular-nums">
                  {selectedCourse.lessons.length} materi
                </span>
              </div>

              {isAdmin && selectedCourse.lessons.length < 50 && (
                <button
                  type="button"
                  onClick={openCreateLessonModal}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-2.5 text-xs font-bold text-[#6b1420] transition-colors hover:bg-[#f6ebc8] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5 text-[#9a7414]" />
                  Tambah materi
                </button>
              )}
            </div>
            <div className="mt-3 grid gap-3">
              {(() => {
                const groups: Array<{
                  name: string;
                  items: Array<{ lesson: LessonItem; idx: number }>;
                }> = [];
                selectedCourse.lessons.forEach((lesson, idx) => {
                  const groupName = lesson.module?.trim() || '';
                  const existing = groups.find((g) => g.name === groupName);
                  if (existing) {
                    existing.items.push({ lesson, idx });
                  } else {
                    groups.push({ name: groupName, items: [{ lesson, idx }] });
                  }
                });

                const hasNamedGroups = groups.some((g) => Boolean(g.name));

                return groups.map((group, gIdx) => {
                  const groupDone = group.items.filter(({ lesson }) =>
                    completedLessons.has(lessonKey(selectedCourse.id, lesson.id))
                  ).length;

                  return (
                    <div key={`${group.name || 'umum'}-${gIdx}`} className="grid gap-2">
                      {hasNamedGroups && (
                        <div className="flex items-center justify-between gap-2 rounded-lg bg-[#fbf3e2] px-3 py-1.5 border border-[#e3cc98]">
                          <span className="text-xs font-extrabold text-[#6b1420] truncate">
                            {group.name || 'Materi Lainnya'}
                          </span>
                          <span className="font-mono-code text-[11px] font-bold text-[#9a7414] tabular-nums shrink-0">
                            {groupDone}/{group.items.length}
                          </span>
                        </div>
                      )}

                      {group.items.map(({ lesson, idx }) => {
                        const isCurrent = Boolean(member && activeLesson?.id === lesson.id);
                        const isDone = completedLessons.has(
                          lessonKey(selectedCourse.id, lesson.id)
                        );

                        return (
                          <div
                            key={lesson.id}
                            className={`flex items-center gap-2 rounded-xl border p-2 transition-colors duration-150 ${
                              isCurrent
                                ? 'border-[#e5ced2] bg-[#f8ecee]'
                                : 'border-[#eae0d0] bg-white hover:bg-[#fbf8f3]'
                            }`}
                          >
                            <button
                              type="button"
                              aria-current={isCurrent ? 'step' : undefined}
                              onClick={() =>
                                member
                                  ? onSelectCourse(selectedCourse.id, lesson.id)
                                  : onRequireSignup()
                              }
                              className="grid min-w-0 flex-1 grid-cols-[34px_1fr_auto] items-center gap-3 rounded-lg p-0.5 text-left"
                            >
                              <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#f8ecee] text-xs font-extrabold text-[#6b1420] tabular-nums">
                                {isDone ? (
                                  <CheckCircle2 className="h-4 w-4" />
                                ) : (
                                  String(idx + 1).padStart(2, '0')
                                )}
                              </span>
                              <span className="min-w-0">
                                <strong className="block truncate text-xs font-bold text-[#2d0a10]">
                                  {lesson.title}
                                </strong>
                                <small className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6e5357] tabular-nums">
                                  <span>{lesson.minutes} menit</span>
                                  {lesson.youtubeUrl && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-1 font-semibold text-[#6b1420]">
                                        <PlayCircle className="h-3 w-3" />
                                        Video
                                      </span>
                                    </>
                                  )}
                                </small>
                              </span>
                              {!isAdmin &&
                                (member && courseUnlocked ? (
                                  <ArrowRight className="h-4 w-4 text-[#6b1420]" />
                                ) : (
                                  <Lock className="h-4 w-4 text-[#8c7275]" />
                                ))}
                            </button>

                            {isAdmin && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => openEditLessonModal(lesson)}
                                  aria-label={`Edit materi ${lesson.title}`}
                                  title="Edit materi"
                                  className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#e3cc98] bg-[#fbf3e2] text-[#6b1420] transition-colors hover:bg-[#f6ebc8]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openDeleteLessonModal(lesson)}
                                  aria-label={`Hapus materi ${lesson.title}`}
                                  title="Hapus materi"
                                  className="inline-grid h-8 w-8 place-items-center rounded-lg border border-[#eae0d0] bg-white text-[#932e4c] transition-colors hover:bg-[#fff0f2]"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                });
              })()}
            </div>
          </section>

          <div>
            {member && courseUnlocked && activeLesson ? (
              <LessonReader
                course={selectedCourse}
                lesson={activeLesson}
                isCompleted={completedLessons.has(
                  lessonKey(selectedCourse.id, activeLesson.id)
                )}
                onToggle={() => onToggleLesson(selectedCourse.id, activeLesson.id)}
                onNext={
                  nextLesson
                    ? () => onSelectCourse(selectedCourse.id, nextLesson.id)
                    : null
                }
              />
            ) : member && !courseUnlocked ? (
              <div className="grid justify-items-center gap-3.5 rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] px-6 py-12 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-[#6b1420] text-[#e3bc55] shadow-xs">
                  <Crown className="h-6 w-6" />
                </div>
                <h3 className="text-xl font-extrabold text-[#2d0a10]">
                  Kelas Khusus Member Full Akses
                </h3>
                <p className="max-w-md text-sm leading-relaxed text-[#4d2c31]">
                  Pendaftaran gratis saat ini hanya membuka akses untuk{' '}
                  <strong className="text-[#6b1420]">E-Course KELAS EDITING TIKTOK</strong>.
                  Upgrade ke Full Akses untuk membuka kelas{' '}
                  <strong className="text-[#2d0a10]">{selectedCourse.title}</strong> beserta
                  seluruh materi, video tutorial, dan semua produk digital.
                </p>
                <a
                  href={UPGRADE_FULL_ACCESS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex h-11 items-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-extrabold text-white shadow-xs transition-colors hover:bg-[#510d16] whitespace-nowrap"
                >
                  Dapatkan Full Akses Sekarang
                  <ExternalLink className="h-4 w-4 text-[#e3bc55]" />
                </a>
                <p className="max-w-sm text-[11px] leading-relaxed text-[#6e5357]">
                  Sudah membeli Full Akses? Pastikan kamu masuk dengan Google menggunakan email yang dipakai saat pemesanan agar kelas terbuka otomatis.
                </p>
              </div>
            ) : (
              <div className="grid justify-items-center gap-3 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
                <Sparkles className="h-7 w-7 text-[#9a7414]" />
                <h3 className="text-lg font-extrabold text-[#2d0a10]">
                  {freeCourse
                    ? 'Kelas gratis untuk anggota'
                    : 'Kelas khusus anggota Full Akses'}
                </h3>
                <p className="max-w-sm text-sm leading-relaxed text-[#6e5357]">
                  {freeCourse
                    ? 'Daftar gratis atau masuk dengan akunmu untuk membuka semua materi dan menyimpan progres belajar di E-Course KELAS EDITING TIKTOK.'
                    : 'Masuk terlebih dahulu atau beli paket Full Akses untuk membuka kelas ini beserta seluruh koleksi produk digital.'}
                </p>
                <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onRequireSignup}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
                  >
                    Masuk atau daftar gratis
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  {!freeCourse && (
                    <a
                      href={UPGRADE_FULL_ACCESS_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-4 text-xs font-extrabold text-[#6b1420] hover:bg-[#f6ebc8] whitespace-nowrap"
                    >
                      Beli Full Akses
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {isAdmin && (
          <>
            <LessonEditorModal
              open={editorOpen}
              mode={editorMode}
              courseTitle={selectedCourse.title}
              initialLesson={editingLesson}
              moduleSuggestions={moduleSuggestions}
              busy={lessonMutationBusy}
              error={lessonMutationError}
              onClose={() => {
                if (!lessonMutationBusy) setEditorOpen(false);
              }}
              onSubmit={handleSaveLesson}
            />
            <LessonDeleteModal
              lesson={deletingLesson}
              canDelete={selectedCourse.lessons.length > 1}
              busy={lessonMutationBusy}
              error={lessonMutationError}
              onClose={() => {
                if (!lessonMutationBusy) setDeletingLesson(null);
              }}
              onConfirm={handleConfirmDeleteLesson}
            />
          </>
        )}

        {courseModals}
      </div>
    );
  }

  const normalizedQuery = query.trim().toLocaleLowerCase('id');
  const filteredCourses = courses.filter((course) => {
    const matchesCategory =
      selectedCategory === 'Semua' || course.category === selectedCategory;
    const matchesQuery =
      !normalizedQuery ||
      `${course.title} ${course.description} ${course.category}`
        .toLocaleLowerCase('id')
        .includes(normalizedQuery);
    return matchesCategory && matchesQuery;
  });

  const featured = courses[0] ?? null;

  return (
    <div className="grid gap-8">
      {/* Editorial Hero */}
      <section className="relative isolate flex min-h-[310px] flex-col justify-between overflow-hidden rounded-[20px] border border-[#6e1b22] bg-[#570d14] p-7 text-white shadow-sm sm:p-10 lg:px-11 lg:py-10">
        {!heroImgError && (
          <img
            src={HERO_IMAGE}
            alt="Suasana ruang belajar kreatif"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgError(true)}
            className="absolute inset-y-0 right-0 -z-20 h-full w-full object-cover opacity-45 sm:w-[58%] sm:opacity-90"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#4e0b12] via-[#570d14]/95 to-[#570d14]/40"
        />

        <div className="max-w-lg">
          <span className="inline-flex items-center rounded-full border border-[#e5bc5b]/45 bg-[#3a080d]/50 px-3.5 py-1 text-[10.5px] font-bold tracking-[0.14em] text-[#e5bc5b] uppercase">
            Kelas Kreatif untuk Semua
          </span>
          <h1 className="font-display-serif mt-3.5 text-3xl font-bold tracking-tight text-white sm:text-5xl lg:leading-[1.08]">
            Mulai belajar, <span className="text-[#e5bc5b]">tumbuh lebih jauh.</span>
          </h1>
          <p className="mt-3.5 max-w-md text-sm leading-relaxed text-[#f2e5d8]/90">
            Kelas praktis untuk mengasah keterampilan desain, menulis, dan produktivitas.
            Mulai gratis, belajar sesuai ritmemu.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#e5bc5b] px-5 text-xs font-extrabold text-[#2d0a10] shadow-xs transition-colors duration-150 hover:bg-[#d8ab43] whitespace-nowrap"
            >
              Jelajahi kelas
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
            {canManageCourses && (
              <button
                type="button"
                onClick={openCreateCourseModal}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#e5bc5b]/50 bg-[#3a080d]/70 px-4 text-xs font-extrabold text-[#e5bc5b] transition-colors duration-150 hover:bg-[#3a080d] whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Tambah Kelas / eCourse
              </button>
            )}
          </div>
        </div>

        {featured && (
          <button
            type="button"
            onClick={() => onSelectCourse(featured.id)}
            className="mt-6 grid w-fit gap-1 rounded-xl border border-[#e3bc55]/35 bg-[#2b070c]/80 px-4 py-3 text-left backdrop-blur-md transition-colors duration-150 hover:bg-[#510d16]/90 sm:absolute sm:bottom-6 sm:right-6 sm:mt-0"
          >
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-[#e3bc55]">
              <Sparkles className="h-3.5 w-3.5" />
              Kelas pilihan
            </span>
            <strong className="flex items-center gap-2 text-xs font-extrabold text-white">
              {featured.title}
              <ArrowRight className="h-3.5 w-3.5" />
            </strong>
          </button>
        )}
      </section>

      {/* Course Catalog */}
      <section ref={catalogRef} aria-labelledby="course-catalog-title" className="scroll-mt-24">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wide text-[#9a7414]">
              Katalog Kelas
            </p>
            <h2
              id="course-catalog-title"
              className="mt-1.5 text-2xl font-extrabold tracking-tight text-[#2d0a10] sm:text-3xl"
            >
              {normalizedQuery ? 'Hasil pencarian kelas' : 'Temukan kelasmu'}
            </h2>
            <p className="mt-1.5 text-sm text-[#6e5357]">
              {normalizedQuery
                ? `Kelas yang cocok dengan "${query.trim()}".`
                : 'Pilih topik yang menarik dan mulai belajar hari ini.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <span className="text-xs font-semibold text-[#6e5357] tabular-nums whitespace-nowrap">
              {filteredCourses.length} kelas
            </span>
            {canManageCourses && (
              <button
                type="button"
                onClick={openCreateCourseModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs transition-colors hover:bg-[#510d16] whitespace-nowrap"
              >
                <Plus className="h-4 w-4 text-[#e3bc55]" />
                Tambah Kelas / eCourse
              </button>
            )}
          </div>
        </div>

        {courses.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-xl border border-[#eae0d0] bg-white p-1 w-fit">
            {availableCategories.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`h-9 rounded-lg px-3.5 text-xs font-bold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#f8ecee] text-[#6b1420]'
                      : 'text-[#6e5357] hover:bg-[#fbf8f3] hover:text-[#2d0a10]'
                  }`}
                >
                  {category === 'Semua' ? 'Semua Kelas' : category}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5">
          {courses.length === 0 ? (
            <div className="grid justify-items-center gap-2.5 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
              <BookOpen className="h-7 w-7 text-[#6b1420]" />
              <h3 className="text-lg font-bold text-[#2d0a10]">
                Belum ada kelas tersedia
              </h3>
              <p className="max-w-sm text-sm text-[#6e5357]">
                Daftar kelas saat ini masih kosong dan akan ditambahkan oleh admin. Kamu tetap bisa menjelajahi koleksi produk digital terlebih dahulu.
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
                {canManageCourses && (
                  <button
                    type="button"
                    onClick={openCreateCourseModal}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#6b1420] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4 text-[#e3bc55]" />
                    Tambah Kelas Pertama
                  </button>
                )}
                <button
                  type="button"
                  onClick={onNavigateProducts}
                  className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-bold whitespace-nowrap ${
                    canManageCourses
                      ? 'border border-[#e5ced2] bg-white text-[#6b1420] hover:bg-[#f8ecee]'
                      : 'bg-[#6b1420] text-white shadow-xs hover:bg-[#510d16]'
                  }`}
                >
                  Jelajahi produk digital
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : filteredCourses.length > 0 ? (
            <CourseGrid
              courses={filteredCourses}
              completedLessons={completedLessons}
              onOpenCourse={(id) => onSelectCourse(id)}
              member={member}
              hasFullAccess={hasFullAccess}
              canManageCourses={canManageCourses}
              onEditCourse={openEditCourseModal}
              onDeleteCourse={openDeleteCourseModal}
            />
          ) : (
            <div className="grid justify-items-center gap-2.5 rounded-2xl border border-[#eae0d0] bg-white px-6 py-12 text-center">
              <SearchX className="h-7 w-7 text-[#6b1420]" />
              <h3 className="text-lg font-bold text-[#2d0a10]">
                Tidak ada kelas yang cocok
              </h3>
              <p className="max-w-sm text-sm text-[#6e5357]">
                Coba kata kunci atau kategori lain.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  onClearQuery();
                }}
                className="mt-2 inline-flex h-10 items-center justify-center rounded-lg border border-[#e5ced2] bg-white px-4 text-xs font-bold text-[#6b1420] hover:bg-[#f8ecee]"
              >
                Lihat semua kelas
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Cross-link callout */}
      <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e3cc98] bg-[#fbf3e2] p-5 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-sm font-extrabold text-[#2d0a10]">
            Cari tools, eBook, atau aset desain pendukung?
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#6e5357]">
            Lihat koleksi produk digital lintas 9 kategori untuk anggota Mesin Digital.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateProducts}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-xs font-extrabold text-[#6b1420] border border-[#e3cc98] transition-colors duration-150 hover:bg-[#f6ebc8] whitespace-nowrap shrink-0"
        >
          Jelajahi produk digital
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      {courseModals}
    </div>
  );
}
