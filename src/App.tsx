import { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, Download, Dumbbell, Layers, Upload, Wand2, X } from 'lucide-react';
import type { Sentence } from '@/types';
import ReviewMode from '@/screens/ReviewMode';
import PracticeMode from '@/screens/PracticeMode';
import ExamMode from '@/screens/ExamMode';
import WordPoolMode from '@/screens/WordPoolMode';
import SentenceEditor from '@/components/SentenceEditor';
import SyncBadge from '@/components/SyncBadge';
import { useSentences } from '@/hooks/useSentences';
import { addImported } from '@/services/sentences';
import { exportJSON, importJSON, loadAISettings, loadFewShot, saveAISettings, saveFewShot } from '@/services/storage';
import type { AISettings } from '@/services/storage';

type Mode = 'review' | 'practice' | 'exam' | 'pool';

const MODES: { id: Mode; label: string; icon: typeof BookOpen }[] = [
  { id: 'review', label: 'Tekrar Et', icon: BookOpen },
  { id: 'practice', label: 'Pratik Yap', icon: Dumbbell },
  { id: 'exam', label: 'Sınav Modu', icon: Wand2 },
  { id: 'pool', label: 'Kelime Havuzu', icon: Layers },
];

interface Toast {
  kind: 'success' | 'error';
  text: string;
}

export default function App() {
  const { sentences, update, status, localSaveFailed, retrySync } = useSentences();
  const [mode, setMode] = useState<Mode>('review');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  /** undefined: kapalı, null: yeni cümle */
  const [editing, setEditing] = useState<Sentence | null | undefined>(undefined);
  const [aiSettings, setAiSettings] = useState<AISettings>(loadAISettings);
  const [fewShot, setFewShot] = useState(loadFewShot);
  const [toast, setToast] = useState<Toast | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const closeEditor = useCallback(() => setEditing(undefined), []);
  const openNew = useCallback(() => setEditing(null), []);

  const handleSave = (s: Sentence) => {
    update((prev) => (prev.some((p) => p.id === s.id) ? prev.map((p) => (p.id === s.id ? s : p)) : [...prev, s]));
    closeEditor();
  };

  const handleDelete = (id: string) => {
    update((prev) => prev.filter((s) => s.id !== id));
    closeEditor();
    setToast({ kind: 'success', text: 'Cümle silindi.' });
  };

  const handleImport = async (file: File) => {
    try {
      const { sentences: imported, invalid } = await importJSON(file);
      let added = 0;
      let duplicates = 0;
      update((prev) => {
        const result = addImported(prev, imported);
        added = result.added;
        duplicates = result.duplicates;
        return result.sentences;
      });
      const parts = [added > 0 ? `${added} cümle eklendi` : 'Yeni cümle eklenmedi'];
      if (duplicates) parts.push(`${duplicates} cümle zaten vardı`);
      if (invalid) parts.push(`${invalid} kayıt eksik olduğu için atlandı`);
      setToast({ kind: added > 0 ? 'success' : 'error', text: `${parts.join(', ')}.` });
    } catch (e) {
      setToast({ kind: 'error', text: `İçe aktarılamadı: ${e instanceof Error ? e.message : 'bilinmeyen hata'}.` });
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-700/80 bg-slate-900/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-3 pt-3 sm:px-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="min-w-0 truncate text-base font-bold tracking-tight sm:text-lg">
              <span className="text-sky-400">YÖKDİL</span>
              <span className="hidden sm:inline"> Cümle & Kelime</span> Defteri
            </h1>
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <SyncBadge status={status} onRetry={retrySync} />
              <button
                type="button"
                onClick={() => exportJSON(sentences)}
                aria-label="Dışa Aktar"
                title="Defteri JSON dosyası olarak indir"
                className="btn-ghost px-2.5 sm:px-3"
              >
                <Download className="h-4 w-4" /> <span className="hidden md:inline">Dışa Aktar</span>
              </button>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                aria-label="İçe Aktar"
                title="JSON dosyasından toplu cümle ekle"
                className="btn-ghost px-2.5 sm:px-3"
              >
                <Upload className="h-4 w-4" /> <span className="hidden md:inline">İçe Aktar</span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleImport(file);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
          <nav className="mt-2 grid grid-cols-4 sm:flex sm:gap-2" aria-label="Ekranlar">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                aria-current={mode === id ? 'page' : undefined}
                className={`flex min-h-12 flex-col items-center justify-center gap-0.5 border-b-2 px-1 text-[11px] font-semibold transition-colors sm:flex-row sm:gap-2 sm:px-3 sm:text-sm ${
                  mode === id
                    ? 'border-sky-400 text-sky-300'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden /> <span className="whitespace-nowrap">{label}</span>
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 py-5 pb-24 sm:px-4 sm:py-6">
        {localSaveFailed && (
          <div role="alert" className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-200">
            Tarayıcının depolama alanına yazılamıyor (dolu veya kapalı olabilir). Dışa Aktar ile yedek al.
          </div>
        )}
        {mode === 'review' && (
          <ReviewMode
            sentences={sentences}
            onEdit={setEditing}
            onAdd={openNew}
            activeTag={activeTag}
            onTagClick={setActiveTag}
          />
        )}
        {mode === 'practice' && <PracticeMode sentences={sentences} />}
        {/* Sorular ve cevaplar ekran değişince kaybolmasın diye açık tutulur. */}
        <div hidden={mode !== 'exam'}>
          <ExamMode
            sentences={sentences}
            settings={aiSettings}
            onSaveSettings={(s) => {
              setAiSettings(s);
              saveAISettings(s);
            }}
            fewShot={fewShot}
            onSaveFewShot={(t) => {
              setFewShot(t);
              saveFewShot(t);
            }}
          />
        </div>
        {mode === 'pool' && <WordPoolMode sentences={sentences} />}
      </main>

      {editing !== undefined && (
        <SentenceEditor initial={editing} onClose={closeEditor} onSave={handleSave} onDelete={handleDelete} />
      )}

      {toast && (
        <div className="fixed inset-x-3 bottom-4 z-[60] mx-auto max-w-md" role={toast.kind === 'error' ? 'alert' : 'status'}>
          <div
            className={`flex items-start gap-3 rounded-xl border bg-slate-800 p-3 text-sm shadow-2xl ${
              toast.kind === 'error' ? 'border-red-400/60 text-red-200' : 'border-emerald-400/60 text-emerald-100'
            }`}
          >
            <span className="min-w-0 flex-1 break-words leading-relaxed">{toast.text}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Bildirimi kapat" className="rounded p-1 text-slate-400 hover:text-slate-200">
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
