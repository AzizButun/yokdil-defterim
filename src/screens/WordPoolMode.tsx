import { useMemo, useState } from 'react';
import { Layers, RefreshCw, Shuffle } from 'lucide-react';
import type { Sentence, TokenRole } from '@/types';
import { ROLE_LABELS } from '@/types';
import { roleBadgeClass } from '@/components/TokenChip';

interface PoolEntry {
  text: string;
  role: TokenRole;
  meaning: string;
  synonyms: string[];
  antonyms: string[];
  extra: string;
  example: string;
}

interface MatchPair {
  word: string;
  synonym: string;
}

function buildPool(sentences: Sentence[]): PoolEntry[] {
  const seen = new Map<string, PoolEntry>();
  for (const s of sentences) {
    for (const t of s.tokens) {
      const key = `${t.text.toLowerCase()}|${t.role}`;
      if (!seen.has(key)) {
        seen.set(key, {
          text: t.text,
          role: t.role,
          meaning: t.meaning,
          synonyms: t.synonyms,
          antonyms: t.antonyms,
          extra: t.extra,
          example: s.english,
        });
      }
    }
  }
  return Array.from(seen.values());
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildMatchPairs(entries: PoolEntry[], count: number): MatchPair[] {
  const withSyn = entries.filter((e) => e.synonyms.length > 0);
  return shuffle(withSyn)
    .slice(0, count)
    .map((e) => ({ word: e.text, synonym: e.synonyms[0] }));
}

const CATEGORIES: { id: string; label: string; roles: TokenRole[] | null }[] = [
  { id: 'all', label: 'Tümü', roles: null },
  { id: 'words', label: 'Kelimeler/Fiiller', roles: ['subject', 'verb', 'object', 'other'] },
  { id: 'prep', label: 'Edatlar', roles: ['preposition'] },
  { id: 'conj', label: 'Bağlaçlar', roles: ['conjunction'] },
  { id: 'modal', label: 'Modallar', roles: ['modal'] },
  { id: 'gerund', label: 'Fiilimsiler', roles: ['gerund'] },
];

export default function WordPool({ sentences }: { sentences: Sentence[] }) {
  const [category, setCategory] = useState('all');
  const [view, setView] = useState<'flashcards' | 'matching'>('flashcards');
  const [flipped, setFlipped] = useState<number | null>(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [matchSeed, setMatchSeed] = useState(0);
  const [selectedWord, setSelectedWord] = useState<number | null>(null);
  const [selectedSyn, setSelectedSyn] = useState<number | null>(null);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [wrongPair, setWrongPair] = useState(false);

  const pool = useMemo(() => buildPool(sentences), [sentences]);

  const filtered = useMemo(() => {
    const cat = CATEGORIES.find((c) => c.id === category)!;
    if (!cat.roles) return pool;
    return pool.filter((e) => cat.roles!.includes(e.role));
  }, [pool, category]);

  const cards = useMemo(() => shuffle(filtered), [filtered, category]);

  const matchPairs = useMemo(
    () => buildMatchPairs(filtered, 5),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filtered, matchSeed]
  );

  const current = cards[cardIdx % cards.length];

  const tryMatch = (synIdx: number) => {
    if (selectedWord === null) return;
    const pair = matchPairs[selectedWord];
    if (pair.synonym === matchPairs[synIdx].synonym && !matched.has(selectedWord)) {
      setMatched((m) => new Set(m).add(selectedWord));
      setSelectedWord(null);
      setSelectedSyn(null);
    } else {
      setWrongPair(true);
      setSelectedSyn(synIdx);
      setTimeout(() => {
        setWrongPair(false);
        setSelectedSyn(null);
        setSelectedWord(null);
      }, 600);
    }
  };

  const resetMatch = () => {
    setMatchSeed((s) => s + 1);
    setMatched(new Set());
    setSelectedWord(null);
    setSelectedSyn(null);
  };

  if (pool.length === 0) {
    return <div className="rounded-2xl border border-dashed border-slate-600 p-10 text-center text-slate-400">Havuz boş. Önce cümle ekleyin.</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setCategory(c.id);
              setCardIdx(0);
              setFlipped(null);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              category === c.id
                ? 'bg-sky-600 text-white'
                : 'border border-slate-600 bg-slate-800 text-slate-300 hover:border-sky-500'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setView('flashcards')}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
            view === 'flashcards' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="h-3.5 w-3.5" /> Flashcard
        </button>
        <button
          type="button"
          onClick={() => setView('matching')}
          className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
            view === 'matching' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Shuffle className="h-3.5 w-3.5" /> Eş Anlamlı Eşleştirme
        </button>
      </div>

      {view === 'flashcards' ? (
        <div className="mx-auto max-w-md">
          <div className="text-center text-xs text-slate-500">
            Kart {(cardIdx % cards.length) + 1} / {cards.length} · {filtered.length} öge havuzda
          </div>
          <button
            type="button"
            onClick={() => setFlipped((f) => (f === cardIdx ? null : cardIdx))}
            className="mt-2 w-full rounded-2xl border border-slate-600 bg-slate-800/80 p-8 text-center shadow-xl transition-all hover:border-slate-500"
          >
            {flipped === cardIdx && current ? (
              <div className="space-y-3">
                <div className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${roleBadgeClass(current.role)}`}>
                  {ROLE_LABELS[current.role]}
                </div>
                <div className="text-2xl font-bold text-emerald-300">{current.meaning || '—'}</div>
                {current.synonyms.length > 0 && (
                  <div className="text-sm text-emerald-400">= {current.synonyms.join(' = ')}</div>
                )}
                {current.antonyms.length > 0 && (
                  <div className="text-sm text-red-400">≠ {current.antonyms.join(', ')}</div>
                )}
                <div className="rounded-xl bg-slate-900/70 p-3 text-left text-xs italic leading-relaxed text-slate-400">
                  Örnek: {current.example}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold uppercase ${roleBadgeClass(current.role)}`}>
                  {ROLE_LABELS[current.role]}
                </div>
                <div className="text-2xl font-bold text-slate-100">{current.text}</div>
                {current.extra && <div className="text-xs text-amber-300">{current.extra}</div>}
                <div className="text-[11px] text-slate-500">Çevirmek için tıkla</div>
              </div>
            )}
          </button>
          <div className="mt-3 flex justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setCardIdx((i) => (i - 1 + cards.length) % cards.length);
                setFlipped(null);
              }}
              className="rounded-xl border border-slate-600 px-4 py-2 text-xs text-slate-300 hover:border-sky-500"
            >
              ← Önceki
            </button>
            <button
              type="button"
              onClick={() => {
                setCardIdx((i) => (i + 1) % cards.length);
                setFlipped(null);
              }}
              className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-500"
            >
              Sonraki →
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-2xl">
          <div className="mb-2 flex items-center justify-between text-xs text-slate-400">
            <span>Ön yüzdeki kelimeye tıkla, sonra eş anlamlısını seç ({matched.size}/{matchPairs.length})</span>
            <button
              type="button"
              onClick={resetMatch}
              className="flex items-center gap-1 rounded-lg border border-slate-600 px-2 py-1 text-slate-300 hover:border-sky-500"
            >
              <RefreshCw className="h-3 w-3" /> Karıştır
            </button>
          </div>
          {matched.size === matchPairs.length && matchPairs.length > 0 && (
            <div className="mb-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-center text-sm font-semibold text-emerald-300">
              Tüm eşleşmeler doğru!
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              {matchPairs.map((p, i) => (
                <button
                  key={`w-${i}`}
                  type="button"
                  disabled={matched.has(i)}
                  onClick={() => {
                    setSelectedWord(i);
                    setSelectedSyn(null);
                  }}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                    matched.has(i)
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 line-through'
                      : selectedWord === i
                        ? 'border-sky-400 bg-sky-500/25 text-sky-100'
                        : wrongPair && selectedSyn !== null
                          ? 'border-slate-600 bg-slate-800 text-slate-200'
                          : 'border-slate-600 bg-slate-800 text-slate-200 hover:border-sky-500'
                  }`}
                >
                  {p.word}
                </button>
              ))}
            </div>
            <div className="space-y-1.5">
              {shuffle(matchPairs.map((p, i) => ({ syn: p.synonym, i }))).map(({ syn, i }) => (
                <button
                  key={`s-${i}`}
                  type="button"
                  disabled={matched.has(i)}
                  onClick={() => tryMatch(i)}
                  className={`w-full rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${
                    matched.has(i)
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : wrongPair && selectedSyn === i
                        ? 'border-red-500 bg-red-500/25 text-red-200'
                        : 'border-slate-600 bg-slate-900/60 text-slate-300 hover:border-sky-500'
                  }`}
                >
                  {syn}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
