import { useState } from 'react';
import { Plus, Save, Trash2, X } from 'lucide-react';
import type { Sentence, Token, TokenRole } from '@/types';
import { BRUSH_DOT, ROLES, ROLE_LABELS } from '@/types';

interface SentenceEditorProps {
  initial: Sentence | null;
  onClose: () => void;
  onSave: (s: Sentence) => void;
  onDelete?: (id: string) => void;
}

interface DraftToken {
  text: string;
  role: TokenRole;
  meaning: string;
  synonyms: string;
  antonyms: string;
  extra: string;
}

const emptyToken: DraftToken = { text: '', role: 'subject', meaning: '', synonyms: '', antonyms: '', extra: '' };

export default function SentenceEditor({ initial, onClose, onSave, onDelete }: SentenceEditorProps) {
  const [dayGroup, setDayGroup] = useState(initial?.dayGroup ?? '');
  const [english, setEnglish] = useState(initial?.english ?? '');
  const [turkish, setTurkish] = useState(initial?.turkish ?? '');
  const [wordByWord, setWordByWord] = useState(initial?.wordByWord ?? '');
  const [grammarNotes, setGrammarNotes] = useState((initial?.grammarNotes ?? []).join('\n'));
  const [tags, setTags] = useState((initial?.tags ?? []).join(' '));
  const [tokens, setTokens] = useState<DraftToken[]>(
    (initial?.tokens ?? []).map((t) => ({
      text: t.text,
      role: t.role,
      meaning: t.meaning,
      synonyms: t.synonyms.join(', '),
      antonyms: t.antonyms.join(', '),
      extra: t.extra,
    }))
  );

  const updateToken = (i: number, patch: Partial<DraftToken>) =>
    setTokens((ts) => ts.map((t, idx) => (idx === i ? { ...t, ...patch } : t)));

  const handleSave = () => {
    if (!english.trim() || !turkish.trim()) return;
    const cleaned: Token[] = tokens
      .filter((t) => t.text.trim())
      .map((t) => ({
        text: t.text.trim(),
        role: t.role,
        meaning: t.meaning.trim(),
        synonyms: t.synonyms.split(',').map((s) => s.trim()).filter(Boolean),
        antonyms: t.antonyms.split(',').map((s) => s.trim()).filter(Boolean),
        extra: t.extra.trim(),
      }));
    onSave({
      id: initial?.id ?? `s-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      dayGroup: dayGroup.trim() || 'Diğer',
      english: english.trim(),
      turkish: turkish.trim(),
      wordByWord: wordByWord.trim(),
      tokens: cleaned,
      grammarNotes: grammarNotes.split('\n').map((n) => n.trim()).filter(Boolean),
      tags: tags.split(/\s+/).map((t) => (t.startsWith('#') ? t : `#${t}`)).filter((t) => t !== '#'),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm">
      <div className="my-8 w-full max-w-2xl rounded-2xl border border-slate-600 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-100">{initial ? 'Cümleyi Düzenle' : 'Yeni Cümle Ekle'}</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={dayGroup}
              onChange={(e) => setDayGroup(e.target.value)}
              placeholder="Gün / Grup (örn: 4. Gün Part 2)"
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="#etiketler boşlukla ayrılır"
              className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <textarea
            value={english}
            onChange={(e) => setEnglish(e.target.value)}
            rows={2}
            placeholder="İngilizce cümle"
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <textarea
            value={turkish}
            onChange={(e) => setTurkish(e.target.value)}
            rows={2}
            placeholder="Türkçe çeviri"
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <input
            value={wordByWord}
            onChange={(e) => setWordByWord(e.target.value)}
            placeholder="Kelime altı çeviri (opsiyonel)"
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <textarea
            value={grammarNotes}
            onChange={(e) => setGrammarNotes(e.target.value)}
            rows={3}
            placeholder="Gramer notları (her satır bir madde, * ile başlayınca yıldızlı görünür)"
            className="w-full rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />

          <div className="rounded-xl border border-slate-700 bg-slate-800/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">Ögeler (Tokens)</span>
              <button
                type="button"
                onClick={() => setTokens((ts) => [...ts, { ...emptyToken }])}
                className="flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-sky-500"
              >
                <Plus className="h-3 w-3" /> Öge Ekle
              </button>
            </div>
            <div className="space-y-2">
              {tokens.map((t, i) => (
                <div key={i} className="space-y-1.5 rounded-lg border border-slate-700 bg-slate-900/60 p-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      value={t.text}
                      onChange={(e) => updateToken(i, { text: e.target.value })}
                      placeholder="kelime / öbek"
                      className="w-36 rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1">
                      {ROLES.map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => updateToken(i, { role: r })}
                          className={`flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] ${
                            t.role === r ? 'border-slate-300 bg-slate-700 text-white' : 'border-slate-600 text-slate-400 hover:border-slate-400'
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${BRUSH_DOT[r]}`} />
                          {ROLE_LABELS[r]}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setTokens((ts) => ts.filter((_, idx) => idx !== i))}
                      className="ml-auto rounded-lg p-1.5 text-red-400 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <input
                    value={t.meaning}
                    onChange={(e) => updateToken(i, { meaning: e.target.value })}
                    placeholder="Türkçe anlamı"
                    className="w-full rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                  />
                  <div className="grid gap-1.5 sm:grid-cols-3">
                    <input
                      value={t.synonyms}
                      onChange={(e) => updateToken(i, { synonyms: e.target.value })}
                      placeholder="eş anlamlılar (virgülle)"
                      className="rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                    <input
                      value={t.antonyms}
                      onChange={(e) => updateToken(i, { antonyms: e.target.value })}
                      placeholder="zıt anlamlılar"
                      className="rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                    <input
                      value={t.extra}
                      onChange={(e) => updateToken(i, { extra: e.target.value })}
                      placeholder="özel not / kural"
                      className="rounded-lg border border-slate-600 bg-slate-800 px-2 py-1 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-between gap-2">
          {initial && onDelete ? (
            <button
              type="button"
              onClick={() => onDelete(initial.id)}
              className="flex items-center gap-1.5 rounded-xl border border-red-500/50 px-3.5 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10"
            >
              <Trash2 className="h-4 w-4" /> Sil
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-600 px-3.5 py-2 text-sm text-slate-300 hover:border-slate-400">
              İptal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!english.trim() || !turkish.trim()}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
            >
              <Save className="h-4 w-4" /> Kaydet
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
