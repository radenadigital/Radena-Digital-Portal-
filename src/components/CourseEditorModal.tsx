import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookPlus,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_COURSE_CATEGORIES,
  type CourseItem,
} from '../data/catalog';
import type {
  CourseDraftInput,
  LessonDraftInput,
} from '../utils/firebaseContent';

function emptyLessonDraft(defaultModule = ''): LessonDraftInput {
  return {
    title: '',
    minutes: 8,
    module: defaultModule,
    youtubeUrl: '',
    paragraph1: '',
    paragraph2: '',
    exercise: '',
  };
}

interface CourseEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialCourse: CourseItem | null;
  existingCategories: string[];
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (draft: CourseDraftInput) => Promise<void>;
}

export function CourseEditorModal({
  open,
  mode,
  initialCourse,
  existingCategories,
  busy,
  error,
  onClose,
  onSubmit,
}: CourseEditorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Desain');
  const [extraCategories, setExtraCategories] = useState<string[]>([]);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [level, setLevel] = useState('Pemula');
  const [description, setDescription] = useState('');
  const [lessons, setLessons] = useState<LessonDraftInput[]>([emptyLessonDraft()]);
  const [expandedLessons, setExpandedLessons] = useState<Set<number>>(() => new Set([0]));
  const [localError, setLocalError] = useState('');

  const availableCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const cat of [
      ...DEFAULT_COURSE_CATEGORIES,
      ...existingCategories,
      ...extraCategories,
    ]) {
      const clean = cat.trim();
      const key = clean.toLowerCase();
      if (clean && !seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    }
    return list;
  }, [existingCategories, extraCategories]);

  const moduleSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const l of lessons) {
      const m = l.module.trim();
      if (m && !seen.has(m.toLowerCase())) {
        seen.add(m.toLowerCase());
        list.push(m);
      }
    }
    return list;
  }, [lessons]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setLocalError('');
      setAddingCategory(false);
      setNewCategoryName('');
      if (mode === 'edit' && initialCourse) {
        setTitle(initialCourse.title);
        setCategory(initialCourse.category);
        setLevel(initialCourse.level);
        setDescription(initialCourse.description);
        setLessons([emptyLessonDraft()]);
      } else {
        setTitle('');
        setCategory('Desain');
        setLevel('Pemula');
        setDescription('');
        setLessons([emptyLessonDraft()]);
        setExpandedLessons(new Set([0]));
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, mode, initialCourse]);

  if (!open) return null;

  function updateLesson(idx: number, patch: Partial<LessonDraftInput>) {
    setLessons((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function toggleLessonExpanded(idx: number) {
    setExpandedLessons((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }

  function addLessonDraft() {
    if (lessons.length >= 50) return;
    const inheritedModule = lessons[lessons.length - 1]?.module ?? '';
    const nextIdx = lessons.length;
    setLessons((prev) => [...prev, emptyLessonDraft(inheritedModule)]);
    setExpandedLessons((prev) => new Set(prev).add(nextIdx));
  }

  function removeLessonDraft(idx: number) {
    setLessons((prev) => prev.filter((_, i) => i !== idx));
    setExpandedLessons((prev) => {
      const next = new Set<number>();
      for (const i of prev) {
        if (i < idx) next.add(i);
        else if (i > idx) next.add(i - 1);
      }
      if (next.size === 0) next.add(0);
      return next;
    });
  }

  function handleConfirmNewCategory() {
    const clean = newCategoryName.trim();
    if (clean.length < 2 || clean.length > 50) {
      setLocalError('Nama kategori baru harus 2–50 karakter.');
      return;
    }
    setLocalError('');
    const existing = availableCategories.find(
      (cat) => cat.toLowerCase() === clean.toLowerCase()
    );
    const chosen = existing ?? clean;
    if (!existing) {
      setExtraCategories((prev) => [...prev, chosen]);
    }
    setCategory(chosen);
    setNewCategoryName('');
    setAddingCategory(false);
  }

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLocalError('');

    let effectiveCategory = category;
    if (addingCategory) {
      const clean = newCategoryName.trim();
      if (clean.length < 2 || clean.length > 50) {
        setLocalError('Nama kategori baru harus 2–50 karakter.');
        return;
      }
      const existing = availableCategories.find(
        (cat) => cat.toLowerCase() === clean.toLowerCase()
      );
      effectiveCategory = existing ?? clean;
      if (!existing) {
        setExtraCategories((prev) => [...prev, effectiveCategory]);
      }
      setCategory(effectiveCategory);
      setNewCategoryName('');
      setAddingCategory(false);
    }

    const existingLessonsDrafts: LessonDraftInput[] =
      mode === 'edit' && initialCourse
        ? initialCourse.lessons.map((l) => ({
            id: l.id,
            title: l.title,
            minutes: l.minutes,
            module: l.module ?? '',
            youtubeUrl: l.youtubeUrl ?? '',
            paragraph1: l.paragraphs[0] ?? '',
            paragraph2: l.paragraphs[1] ?? '',
            exercise: l.exercise ?? '',
          }))
        : lessons;

    await onSubmit({
      title,
      category: effectiveCategory,
      level,
      description,
      lessons: existingLessonsDrafts,
    });
  }

  const displayedError = localError || error;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(680px,calc(100%-32px))] max-h-[90dvh] rounded-2xl border border-[#eae0d0] bg-white p-0 text-[#2d0a10] shadow-2xl backdrop:bg-[#1f060a]/60 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleFormSubmit} className="flex max-h-[90dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-[#eae0d0] px-6 py-5">
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#9a7414]">Jelajahi Kelas</p>
            <h2
              id="course-editor-title"
              className="mt-1 flex items-center gap-2 text-xl font-extrabold tracking-tight text-[#2d0a10]"
            >
              {mode === 'edit' ? (
                <>
                  <Pencil className="h-4 w-4 text-[#6b1420]" />
                  Edit Info Kelas / eCourse
                </>
              ) : (
                <>
                  <BookPlus className="h-4 w-4 text-[#6b1420]" />
                  Tambah Kelas / eCourse Baru
                </>
              )}
            </h2>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup editor kelas"
            className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#6e5357] transition-colors duration-150 hover:bg-[#f8ecee] hover:text-[#6b1420] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-4 overflow-y-auto px-6 py-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10] sm:col-span-2">
              Judul kelas / eCourse
              <input
                type="text"
                required
                minLength={3}
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kelas Editing CapCut & Reels"
                className="h-11 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            <div className="grid gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="modal-course-category"
                  className="text-xs font-semibold text-[#2d0a10]"
                >
                  Kategori
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError('');
                    setAddingCategory((prev) => !prev);
                    setNewCategoryName('');
                  }}
                  className="text-[11px] font-bold text-[#6b1420] hover:underline"
                >
                  {addingCategory ? 'Pilih dari daftar' : '+ Tambah kategori'}
                </button>
              </div>

              {addingCategory ? (
                <div className="flex items-center gap-2">
                  <input
                    id="modal-course-category"
                    type="text"
                    minLength={2}
                    maxLength={50}
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleConfirmNewCategory();
                      }
                    }}
                    placeholder="Nama kategori baru"
                    className="h-11 min-w-0 flex-1 rounded-lg border border-[#dfd2bd] px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleConfirmNewCategory}
                    className="inline-flex h-11 items-center rounded-lg bg-[#6b1420] px-3 text-xs font-bold text-white hover:bg-[#510d16] whitespace-nowrap shrink-0"
                  >
                    Pakai
                  </button>
                </div>
              ) : (
                <select
                  id="modal-course-category"
                  value={category}
                  onChange={(e) => {
                    if (e.target.value === '__new__') {
                      setLocalError('');
                      setAddingCategory(true);
                      setNewCategoryName('');
                    } else {
                      setCategory(e.target.value);
                    }
                  }}
                  className="h-11 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__new__">+ Tambah kategori baru...</option>
                </select>
              )}
            </div>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Tingkat
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="h-11 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              >
                <option value="Pemula">Pemula</option>
                <option value="Menengah">Menengah</option>
                <option value="Lanjutan">Lanjutan</option>
              </select>
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10] sm:col-span-2">
              Deskripsi singkat
              <textarea
                required
                minLength={10}
                maxLength={300}
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan manfaat utama kelas atau eCourse ini dalam 1–2 kalimat."
                className="rounded-lg border border-[#dfd2bd] p-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>
          </div>

          {mode === 'create' ? (
            <div className="grid gap-3 border-t border-[#eae0d0] pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-extrabold text-[#2d0a10]">
                    Materi Pelajaran Awal ({lessons.length}/50)
                  </h3>
                  <p className="text-[11px] text-[#6e5357]">
                    Tambahkan minimal 1 materi sekarang. Setelah kelas dibuat, kamu juga bisa menambah, mengedit, atau menghapus materi langsung di Daftar Pelajaran.
                  </p>
                </div>
                {lessons.length < 50 && (
                  <button
                    type="button"
                    onClick={addLessonDraft}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#e3cc98] bg-[#fbf3e2] px-2.5 text-xs font-bold text-[#6b1420] hover:bg-[#f6ebc8] whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#9a7414]" />
                    Tambah materi
                  </button>
                )}
              </div>

              <datalist id="course-modal-module-options">
                {moduleSuggestions.map((mod) => (
                  <option key={mod} value={mod} />
                ))}
              </datalist>

              {lessons.map((lesson, idx) => {
                const isExpanded = expandedLessons.has(idx);
                return (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-[#eae0d0] bg-[#fbf8f3]"
                  >
                    <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleLessonExpanded(idx)}
                        aria-expanded={isExpanded}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                      >
                        <span className="font-mono-code rounded bg-[#f8ecee] px-2 py-0.5 text-[11px] font-bold text-[#6b1420] shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-extrabold text-[#2d0a10]">
                            {lesson.title.trim() || `Materi ke-${idx + 1}`}
                          </span>
                          <span className="block truncate text-[11px] text-[#6e5357]">
                            {lesson.module.trim() ? `${lesson.module.trim()} · ` : ''}
                            {lesson.minutes} menit
                          </span>
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-[#6e5357]" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-[#6e5357]" />
                        )}
                      </button>

                      {lessons.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLessonDraft(idx)}
                          aria-label={`Hapus materi ${idx + 1}`}
                          className="inline-grid h-7 w-7 shrink-0 place-items-center rounded border border-[#eae0d0] bg-white text-[#932e4c] hover:bg-[#fff0f2]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {isExpanded && (
                      <div className="grid gap-3 border-t border-[#eae0d0] p-3.5">
                        <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
                          <input
                            type="text"
                            required
                            value={lesson.title}
                            onChange={(e) => updateLesson(idx, { title: e.target.value })}
                            placeholder="Judul materi (mis. Dasar Pengenalan)"
                            className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                          />
                          <input
                            type="number"
                            required
                            min={1}
                            max={180}
                            value={lesson.minutes}
                            onChange={(e) =>
                              updateLesson(idx, { minutes: Number(e.target.value) || 5 })
                            }
                            aria-label="Durasi menit"
                            className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm tabular-nums focus:border-[#6b1420] focus:outline-none"
                          />
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2">
                          <input
                            type="text"
                            list="course-modal-module-options"
                            maxLength={60}
                            value={lesson.module}
                            onChange={(e) => updateLesson(idx, { module: e.target.value })}
                            placeholder="Kelompok / Bab (opsional)"
                            className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                          />
                          <input
                            type="url"
                            value={lesson.youtubeUrl}
                            onChange={(e) =>
                              updateLesson(idx, { youtubeUrl: e.target.value })
                            }
                            placeholder="Link YouTube materi (opsional)"
                            className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                          />
                        </div>

                        <textarea
                          required={!lesson.youtubeUrl.trim()}
                          rows={2}
                          value={lesson.paragraph1}
                          onChange={(e) =>
                            updateLesson(idx, { paragraph1: e.target.value })
                          }
                          placeholder="Materi / ringkasan utama (wajib jika tanpa link YouTube)"
                          className="rounded-lg border border-[#dfd2bd] bg-white p-2.5 text-sm focus:border-[#6b1420] focus:outline-none"
                        />

                        <input
                          type="text"
                          value={lesson.exercise}
                          onChange={(e) => updateLesson(idx, { exercise: e.target.value })}
                          placeholder="Latihan singkat (opsional)"
                          className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="rounded-xl border border-[#eae0d0] bg-[#fbf8f3] px-3.5 py-2.5 text-xs text-[#6e5357]">
              Materi pelajaran ({initialCourse?.lessons.length ?? 0} materi) tetap tersimpan dan bisa ditambah, diedit, atau dihapus langsung di bagian <strong>Daftar pelajaran</strong>.
            </p>
          )}

          {displayedError && (
            <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
              {displayedError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#eae0d0] bg-[#fdfbf7] px-6 py-4">
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#6e5357] hover:bg-[#fbf8f3] disabled:opacity-60 whitespace-nowrap"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#6b1420] px-5 text-xs font-bold text-white shadow-xs hover:bg-[#510d16] disabled:opacity-60 whitespace-nowrap"
          >
            {busy
              ? 'Menyimpan...'
              : mode === 'edit'
                ? 'Simpan Perubahan Kelas'
                : 'Simpan & Terbitkan Kelas'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface CourseDeleteModalProps {
  course: CourseItem | null;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function CourseDeleteModal({
  course,
  busy,
  error,
  onClose,
  onConfirm,
}: CourseDeleteModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (course && !dialog.open) {
      dialog.showModal();
    } else if (!course && dialog.open) {
      dialog.close();
    }
  }, [course]);

  if (!course) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="course-delete-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(440px,calc(100%-32px))] rounded-2xl border border-[#eae0d0] bg-white p-6 text-[#2d0a10] shadow-2xl backdrop:bg-[#1f060a]/60 backdrop:backdrop-blur-xs"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#fff0f2] text-[#932e4c]">
          <Trash2 className="h-5 w-5" />
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Tutup konfirmasi hapus kelas"
          className="inline-grid h-9 w-9 place-items-center rounded-lg text-[#6e5357] hover:bg-[#f8ecee] hover:text-[#6b1420] disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h2 id="course-delete-title" className="mt-4 text-lg font-extrabold text-[#2d0a10]">
        Hapus Kelas Ini?
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[#6e5357]">
        Kelas <span className="font-bold text-[#2d0a10]">"{course.title}"</span> beserta {course.lessons.length} materi pelajaran di dalamnya akan dihapus permanen.
      </p>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          className="inline-flex h-10 items-center justify-center rounded-lg border border-[#eae0d0] bg-white px-4 text-xs font-bold text-[#6e5357] hover:bg-[#fbf8f3] disabled:opacity-60"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void onConfirm()}
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#932e4c] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#77213b] disabled:opacity-60"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {busy ? 'Menghapus...' : 'Ya, Hapus Kelas'}
        </button>
      </div>
    </dialog>
  );
}
