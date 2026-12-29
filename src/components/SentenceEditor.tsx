import { useEffect, useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import type { Sentence, Token } from '@/types';
import { BRUSH_DOT, ROLES, ROLE_LABELS } from '@/types';
import { fingerprint, newId, normalizeSentence } from '@/services/sentences';

interface SentenceEditorProps {
  initial: Sentence | null;
  onClose: () => void;
  onSave: (s: Sentence) => void;
  onDelete: (id: string) => void;
}

/** Listeler düzenlenirken virgüllü metin olarak tutulur. */
type DraftToken = Omit<Token, 'synonyms' | 'antonyms'> & { synonyms: string; antonyms: string };

const emptyToken: DraftToken = { text: '', role: 'subject', meaning: '', synonyms: '', antonyms: '', extra: '' };

const TOKEN_FIELDS = [
  { key: 'meaning', label: 'Türkçe anlamı' },
  { key: 'synonyms', label: 'Eş anlamlılar (virgülle ayır)' },
  { key: 'antonyms', label: 'Zıt anlamlılar (virgülle ayır)' },
  { key: 'extra', label: 'Özel not / kural' },
] as const;

export default function SentenceEditor({ initial, onClose, onSave, onDelete }: SentenceEditorProps) {
  const [id] = useState(() => initial?.id ?? newId());
  const [form, setForm] = useState({
    dayGroup: initial?.dayGroup ?? '',
    tags: (initial?.tags ?? []).join(' '),
    english: initial?.english ?? '',
    turkish: initial?.turkish ?? '',
    wordByWord: initial?.wordByWord ?? '',
    grammarNotes: (initial?.grammarNotes ?? []).join('\n'),
  });
  const [tokens, setTokens] = useState<DraftToken[]>(() =>
    (initial?.tokens ?? []).map((t) => ({ ...t, synonyms: t.synonyms.join(', '), antonyms: t.antonyms.join(', ') }))
  );
  const [confirmDelete, setConfirmDelete] = useState(false);

  const bind = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  });
  const updateToken = (i: number, patch: Partial<DraftToken>) =>
    setTokens((ts) => ts.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  /** İngilizce veya Türkçe boşsa null. */
  const result = normalizeSentence({ id, ...form, tokens });

  const requestClose = () => {
    const dirty = initial
      ? !result || fingerprint(result) !== fingerprint(initial)
      : tokens.length > 0 || Object.values(form).some((v) => v.trim());
    if (!dirty || window.confirm('Kaydedilmemiş değişiklikler silinsin mi?')) onClose();
  };

  // Arkadaki sayfa kaymasın.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && requestClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-slate-950/80 sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="editor-title"
        className="flex w-full max-w-2xl flex-col bg-slate-900 shadow-2xl sm:max-h-full sm:rounded-2xl sm:border sm:border-slate-600"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-700 px-4 py-2.5 sm:px-5">
          <h2 id="editor-title" className="text-lg font-bold">{initial ? 'Cümleyi Düzenle' : 'Yeni Cümle'}</h2>
          <button type="button" onClick={requestClose} aria-label="Kapat" className="-mr-2 rounded-lg p-2.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          <label className="block">
            <span className="field-label">İngilizce cümle (zorunlu)</span>
            <textarea {...bind('english')} rows={2} className="field" />
          </label>
          <label className="block">
            <span className="field-label">Türkçe çeviri (zorunlu)</span>
            <textarea {...bind('turkish')} rows={2} className="field" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block min-w-0">
              <span className="field-label">Gün / grup</span>
              <input {...bind('dayGroup')} placeholder="4. Gün Part 2" className="field" />
            </label>
            <label className="block min-w-0">
              <span className="field-label">Etiketler (boşlukla ayır)</span>
              <input {...bind('tags')} placeholder="#gerund #4-gun" autoCapitalize="none" className="field" />
            </label>
          </div>
          <label className="block">
            <span className="field-label">Kelime altı çeviri</span>
            <input {...bind('wordByWord')} className="field" />
          </label>
          <label className="block">
            <span className="field-label">Gramer notları (her satır bir madde)</span>
            <textarea {...bind('grammarNotes')} rows={3} className="field" />
          </label>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-200">Ögeler</h3>
              <p className="text-xs leading-relaxed text-slate-400">Kelime veya öbekleri cümledeki sırayla ve aynı yazımla ekle.</p>
            </div>
            {tokens.map((t, i) => (
              <div key={i} className="space-y-2.5 rounded-xl border border-slate-700 bg-slate-800/50 p-3">
                <div className="flex items-center gap-2">
                  <input
                    value={t.text}
                    onChange={(e) => updateToken(i, { text: e.target.value })}
                    aria-label={`${i + 1}. öge`}
                    placeholder="Kelime / öbek"
                    autoCapitalize="none"
                    className="field font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setTokens((ts) => ts.filter((_, idx) => idx !== i))}
                    aria-label={`${i + 1}. ögeyi sil`}
                    className="shrink-0 rounded-lg p-2.5 text-red-300 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ROLES.map((r) => (
                    <button key={r} type="button" onClick={() => updateToken(i, { role: r })} aria-pressed={t.role === r} className={`chip ${t.role === r ? 'chip-on' : 'chip-off'}`}>
                      <span className={`h-2.5 w-2.5 rounded-full ${BRUSH_DOT[r]}`} />
                      {ROLE_LABELS[r]}
                    </button>
                  ))}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {TOKEN_FIELDS.map(({ key, label }) => (
                    <input
                      key={key}
                      value={t[key]}
                      onChange={(e) => updateToken(i, { [key]: e.target.value })}
                      aria-label={label}
                      placeholder={label}
                      className="field"
                    />
                  ))}
                </div>
              </div>
            ))}
            <button type="button" onClick={() => setTokens((ts) => [...ts, { ...emptyToken }])} className="btn-ghost w-full">
              <Plus className="h-4 w-4" /> Öge Ekle
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-slate-700 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-5">
          {initial && (
            <button
              type="button"
              onClick={() => (confirmDelete ? onDelete(initial.id) : setConfirmDelete(true))}
              onBlur={() => setConfirmDelete(false)}
              className="btn-danger"
            >
              <Trash2 className="h-4 w-4" /> {confirmDelete ? 'Silmeyi onayla' : 'Sil'}
            </button>
          )}
          <div className="ml-auto flex gap-2">
            {!confirmDelete && (
              <button type="button" onClick={requestClose} className="btn-ghost">
                İptal
              </button>
            )}
            <button type="button" onClick={() => result && onSave(result)} disabled={!result} className="btn-primary">
              <Save className="h-4 w-4" /> Kaydet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
