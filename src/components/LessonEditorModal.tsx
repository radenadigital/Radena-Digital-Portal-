import React, { useEffect, useRef, useState } from 'react';
import { BookPlus, Pencil, Trash2, X } from 'lucide-react';
import type { LessonItem } from '../data/catalog';
import type { LessonDraftInput } from '../utils/firebaseContent';

interface LessonEditorModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  courseTitle: string;
  initialLesson: LessonItem | null;
  moduleSuggestions: string[];
  busy: boolean;
  error: string;
  onClose: () => void;
  onSubmit: (draft: LessonDraftInput) => Promise<void>;
}

export function LessonEditorModal({
  open,
  mode,
  courseTitle,
  initialLesson,
  moduleSuggestions,
  busy,
  error,
  onClose,
  onSubmit,
}: LessonEditorModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState('');
  const [minutes, setMinutes] = useState(8);
  const [moduleName, setModuleName] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [paragraph1, setParagraph1] = useState('');
  const [paragraph2, setParagraph2] = useState('');
  const [exercise, setExercise] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      if (mode === 'edit' && initialLesson) {
        setTitle(initialLesson.title);
        setMinutes(initialLesson.minutes);
        setModuleName(initialLesson.module ?? '');
        setYoutubeUrl(initialLesson.youtubeUrl ?? '');
        setParagraph1(initialLesson.paragraphs[0] ?? '');
        setParagraph2(initialLesson.paragraphs[1] ?? '');
        setExercise(initialLesson.exercise ?? '');
      } else {
        setTitle('');
        setMinutes(8);
        setModuleName(moduleSuggestions[moduleSuggestions.length - 1] ?? '');
        setYoutubeUrl('');
        setParagraph1('');
        setParagraph2('');
        setExercise('');
      }
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open, mode, initialLesson, moduleSuggestions]);

  if (!open) return null;

  async function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    await onSubmit({
      ...(mode === 'edit' && initialLesson ? { id: initialLesson.id } : {}),
      title,
      minutes,
      module: moduleName,
      youtubeUrl,
      paragraph1,
      paragraph2,
      exercise,
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lesson-editor-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(600px,calc(100%-32px))] max-h-[90dvh] rounded-2xl border border-[#eae0d0] bg-white p-0 text-[#2d0a10] shadow-2xl backdrop:bg-[#1f060a]/60 backdrop:backdrop-blur-xs"
    >
      <form onSubmit={handleFormSubmit} className="flex max-h-[90dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-[#eae0d0] px-6 py-5">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-[#9a7414]">{courseTitle}</p>
            <h2
              id="lesson-editor-title"
              className="mt-1 flex items-center gap-2 text-xl font-extrabold tracking-tight text-[#2d0a10]"
            >
              {mode === 'edit' ? (
                <>
                  <Pencil className="h-4 w-4 text-[#6b1420]" />
                  Edit Materi Pelajaran
                </>
              ) : (
                <>
                  <BookPlus className="h-4 w-4 text-[#6b1420]" />
                  Tambah Materi Baru
                </>
              )}
            </h2>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Tutup editor materi"
            className="inline-grid h-10 w-10 shrink-0 place-items-center rounded-lg text-[#6e5357] transition-colors duration-150 hover:bg-[#f8ecee] hover:text-[#6b1420] disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid gap-3.5 overflow-y-auto px-6 py-5">
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Judul materi
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Pengenalan Strategi Konten"
                className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Durasi (menit)
              <input
                type="number"
                required
                min={1}
                max={180}
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value) || 5)}
                className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm tabular-nums focus:border-[#6b1420] focus:outline-none"
              />
            </label>
          </div>

          <datalist id="lesson-editor-module-options">
            {moduleSuggestions.map((mod) => (
              <option key={mod} value={mod} />
            ))}
          </datalist>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Kelompok / Bab (opsional)
              <input
                type="text"
                list="lesson-editor-module-options"
                maxLength={60}
                value={moduleName}
                onChange={(e) => setModuleName(e.target.value)}
                placeholder="Contoh: Bab 1 · Dasar"
                className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>

            <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
              Link YouTube materi (opsional)
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
              />
            </label>
          </div>

          <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
            Materi / ringkasan utama {youtubeUrl.trim() ? '(opsional karena ada video)' : '(wajib)'}
            <textarea
              required={!youtubeUrl.trim()}
              rows={3}
              value={paragraph1}
              onChange={(e) => setParagraph1(e.target.value)}
              placeholder="Tuliskan penjelasan utama atau ringkasan materi pelajaran ini..."
              className="rounded-lg border border-[#dfd2bd] bg-white p-2.5 text-sm focus:border-[#6b1420] focus:outline-none"
            />
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
            Paragraf materi lanjutan / catatan praktik (opsional)
            <textarea
              rows={2}
              value={paragraph2}
              onChange={(e) => setParagraph2(e.target.value)}
              placeholder="Tambahkan contoh penerapan atau catatan penting..."
              className="rounded-lg border border-[#dfd2bd] bg-white p-2.5 text-sm focus:border-[#6b1420] focus:outline-none"
            />
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[#2d0a10]">
            Latihan singkat (opsional)
            <input
              type="text"
              value={exercise}
              onChange={(e) => setExercise(e.target.value)}
              placeholder="Contoh: Buat 3 ide konten berdasarkan materi di atas."
              className="h-10 rounded-lg border border-[#dfd2bd] bg-white px-3 text-sm focus:border-[#6b1420] focus:outline-none"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-lg bg-[#fff0f2] px-3 py-2 text-xs font-medium text-[#932e4c]">
              {error}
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
                ? 'Simpan Perubahan'
                : 'Tambah Materi'}
          </button>
        </div>
      </form>
    </dialog>
  );
}

interface LessonDeleteModalProps {
  lesson: LessonItem | null;
  canDelete: boolean;
  busy: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function LessonDeleteModal({
  lesson,
  canDelete,
  busy,
  error,
  onClose,
  onConfirm,
}: LessonDeleteModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (lesson && !dialog.open) {
      dialog.showModal();
    } else if (!lesson && dialog.open) {
      dialog.close();
    }
  }, [lesson]);

  if (!lesson) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="lesson-delete-title"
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
          aria-label="Tutup konfirmasi hapus"
          className="inline-grid h-9 w-9 place-items-center rounded-lg text-[#6e5357] hover:bg-[#f8ecee] hover:text-[#6b1420] disabled:opacity-50"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <h2 id="lesson-delete-title" className="mt-4 text-lg font-extrabold text-[#2d0a10]">
        Hapus Materi Ini?
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-[#6e5357]">
        {canDelete ? (
          <>
            Materi <span className="font-bold text-[#2d0a10]">"{lesson.title}"</span> akan dihapus dari daftar pelajaran kelas ini.
          </>
        ) : (
          'Kelas wajib memiliki minimal 1 materi pelajaran. Tambahkan materi lain terlebih dahulu atau hapus seluruh kelas melalui Panel Admin.'
        )}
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
        {canDelete && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void onConfirm()}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-[#932e4c] px-4 text-xs font-bold text-white shadow-xs hover:bg-[#77213b] disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {busy ? 'Menghapus...' : 'Ya, Hapus Materi'}
          </button>
        )}
      </div>
    </dialog>
  );
}
