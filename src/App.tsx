import { useEffect, useState } from 'react';
import { BookOpen, Dumbbell, Download, Layers, Upload, Wand2 } from 'lucide-react';
import type { Sentence } from '@/types';
import ReviewMode from '@/screens/ReviewMode';
import PracticeMode from '@/screens/PracticeMode';
import ExamMode from '@/screens/ExamMode';
import WordPoolMode from '@/screens/WordPoolMode';
import SentenceEditor from '@/components/SentenceEditor';
import {
  exportJSON,
  importJSON,
  loadAISettings,
  loadFewShot,
  loadSentences,
  loadSentencesFromCloud,
  saveAISettings,
  saveFewShot,
  saveSentences,
} from '@/services/storage';
import type { AISettings } from '@/services/storage';

type Mode = 'review' | 'practice' | 'exam' | 'pool';

const MODES: { id: Mode; label: string; icon: typeof BookOpen }[] = [
  { id: 'review', label: 'Tekrar Et', icon: BookOpen },
  { id: 'practice', label: 'Pratik Yap', icon: Dumbbell },
  { id: 'exam', label: 'Sınav Modu', icon: Wand2 },
  { id: 'pool', label: 'Kelime Havuzu', icon: Layers },
];

export default function App() {
  const [mode, setMode] = useState<Mode>('review');
  const [sentences, setSentences] = useState<Sentence[]>(() => loadSentences());
  const [cloudLoaded, setCloudLoaded] = useState(false);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Sentence | null>(null);
  const [aiSettings, setAiSettings] = useState<AISettings>(() => loadAISettings());
  const [fewShot, setFewShot] = useState(() => loadFewShot());
  const [importError, setImportError] = useState<string | null>(null);

  // Uygulama ilk açıldığında Supabase'den güncel cümleleri çek
  useEffect(() => {
    loadSentencesFromCloud().then((cloudData) => {
      if (cloudData) {
        setSentences(cloudData);
      }
      setCloudLoaded(true);
    });
  }, []);

  // Yalnızca bulut verisi kontrol edildikten sonra değişiklikleri kaydet
  useEffect(() => {
    if (!cloudLoaded) return;
    saveSentences(sentences);
  }, [sentences, cloudLoaded]);

  const handleSave = (s: Sentence) => {
    setSentences((prev) => {
      const idx = prev.findIndex((p) => p.id === s.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = s;
        return next;
      }
      return [...prev, s];
    });
    setEditorOpen(false);
    setEditing(null);
  };

  const handleDelete = (id: string) => {
    setSentences((prev) => prev.filter((s) => s.id !== id));
    setEditorOpen(false);
    setEditing(null);
  };

  const handleImport = async (file: File) => {
    try {
      const imported = await importJSON(file);
      const existingIds = new Set(sentences.map((s) => s.id));
      const merged = [
        ...sentences,
        ...imported.filter((s) => !existingIds.has(s.id)).map((s) => ({ ...s, id: existingIds.has(s.id) ? `s-${Date.now()}-${Math.random().toString(36).slice(2, 7)}` : s.id })),
      ];
      setSentences(merged);
      setImportError(null);
    } catch (e) {
      setImportError(e instanceof Error ? e.message : 'İçe aktarma başarısız');
      setTimeout(() => setImportError(null), 4000);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100" style={{ backgroundColor: '#0f172a' }}>
      <header className="sticky top-0 z-40 border-b border-slate-700 bg-[#0f172a]/95 backdrop-blur">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-base font-bold tracking-tight text-slate-100">
              <span className="text-sky-400">YÖKDİL</span> Cümle & Kelime Defteri
            </h1>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => exportJSON(sentences)}
                className="flex items-center gap-1.5 rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-sky-500 hover:text-sky-300"
              >
                <Download className="h-3.5 w-3.5" /> Dışa Aktar
              </button>
              <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-600 px-2.5 py-1.5 text-xs text-slate-300 transition-colors hover:border-sky-500 hover:text-sky-300">
                <Upload className="h-3.5 w-3.5" /> İçe Aktar
                <input
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleImport(f);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
          <nav className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
            {MODES.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setMode(id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  mode === id ? 'bg-sky-600 text-white shadow' : 'border border-slate-700 bg-slate-800/60 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 pb-16">
        {importError && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {importError}
          </div>
        )}
        {mode === 'review' && (
          <ReviewMode
            sentences={sentences}
            onEdit={(s) => {
              setEditing(s);
              setEditorOpen(true);
            }}
            onAdd={() => {
              setEditing(null);
              setEditorOpen(true);
            }}
            activeTag={activeTag}
            onTagClick={setActiveTag}
          />
        )}
        {mode === 'practice' && <PracticeMode sentences={sentences} />}
        {mode === 'exam' && (
          <ExamMode
            sentences={sentences}
            settings={aiSettings}
            onSaveSettings={setAiSettings}
            fewShot={fewShot}
            onSaveFewShot={setFewShot}
          />
        )}
        {mode === 'pool' && <WordPoolMode sentences={sentences} />}
      </main>

      {editorOpen && (
        <SentenceEditor
          initial={editing}
          onClose={() => {
            setEditorOpen(false);
            setEditing(null);
          }}
          onSave={handleSave}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}