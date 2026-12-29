import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Layers, RefreshCw, Shuffle } from 'lucide-react';
import type { Sentence, Token, TokenRole } from '@/types';
import { ROLE_LABELS } from '@/types';
import { roleBadgeClass } from '@/components/roleStyles';
import { fold } from '@/services/sentences';

type PoolEntry = Token & { example: string };

interface MatchPair {
  word: string;
  synonym: string;
}

const union = (a: string[], b: string[]) => Array.from(new Set([...a, ...b]));

/** Aynı kelime birden çok cümlede geçiyorsa bilgileri tek kartta birleştirir. */
function buildPool(sentences: Sentence[]): PoolEntry[] {
  const pool = new Map<string, PoolEntry>();
  for (const s of sentences) {
    for (const t of s.tokens) {
      const key = `${fold(t.text)}|${t.role}`;
      const seen = pool.get(key);
      pool.set(
        key,
        seen
          ? {
              ...seen,
              meaning: seen.meaning || t.meaning,
              synonyms: union(seen.synonyms, t.synonyms),
              antonyms: union(seen.antonyms, t.antonyms),
              extra: seen.extra || t.extra,
            }
          : { ...t, example: s.english }
      );
    }
  }
  return Array.from(pool.values());
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Bir eş anlamlı yalnızca tek bir kelimeye uysun diye çakışan kelimeleri aynı tura koymaz. */
function buildMatchPairs(entries: PoolEntry[], count: number): MatchPair[] {
  const pairs: MatchPair[] = [];
  const used = new Set<string>();
  for (const e of shuffle(entries)) {
    if (pairs.length === count) break;
    const terms = [e.text, ...e.synonyms].map(fold);
    if (e.synonyms.length === 0 || terms.some((t) => used.has(t))) continue;
    terms.forEach((t) => used.add(t));
    pairs.push({ word: e.text, synonym: shuffle(e.synonyms)[0] });
  }
  return pairs;
}

const CATEGORIES: { id: string; label: string; roles: TokenRole[] | null }[] = [
  { id: 'all', label: 'Tümü', roles: null },
  { id: 'words', label: 'Kelimeler/Fiiller', roles: ['subject', 'verb', 'object', 'other'] },
  { id: 'prep', label: 'Edatlar', roles: ['preposition'] },
  { id: 'conj', label: 'Bağlaçlar', roles: ['conjunction'] },
  { id: 'modal', label: 'Modallar', roles: ['modal'] },
  { id: 'gerund', label: 'Fiilimsiler', roles: ['gerund'] },
];

const VIEWS = [
  { id: 'flashcards', label: 'Kartlar', icon: Layers },
  { id: 'matching', label: 'Eş Anlamlı Eşleştirme', icon: Shuffle },
] as const;

export default function WordPoolMode({ sentences }: { sentences: Sentence[] }) {
  const [category, setCategory] = useState('all');
  const [view, setView] = useState<(typeof VIEWS)[number]['id']>('flashcards');

  const pool = useMemo(() => buildPool(sentences), [sentences]);
  const entries = useMemo(() => {
    const roles = CATEGORIES.find((c) => c.id === category)?.roles;
    return roles ? pool.filter((e) => roles.includes(e.role)) : pool;
  }, [pool, category]);

  if (pool.length === 0) {
    return <div className="empty">Havuz boş. Cümlelere öge ekledikçe kelimeler burada birikir.</div>;
  }

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-800 p-1 sm:inline-grid">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              className={`flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors sm:text-sm ${
                view === id ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden /> {label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              aria-pressed={category === c.id}
              className={`chip ${category === c.id ? 'chip-on' : 'chip-off'}`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {entries.length === 0 ? (
        <div className="empty">Bu kategoride henüz kelime yok.</div>
      ) : view === 'flashcards' ? (
        <Flashcards key={category} entries={entries} />
      ) : (
        <MatchingGame key={category} entries={entries} />
      )}
    </div>
  );
}

function Flashcards({ entries }: { entries: PoolEntry[] }) {
  const cards = useMemo(() => shuffle(entries), [entries]);
  const [position, setPosition] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const index = position % cards.length;
  const card = cards[index];
  const go = (step: number) => {
    setPosition((index + step + cards.length) % cards.length);
    setFlipped(false);
  };

  return (
    <div className="mx-auto max-w-md space-y-3">
      <p className="text-center text-sm text-slate-400">
        Kart {index + 1} / {cards.length}
      </p>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="card flex min-h-64 w-full flex-col items-center justify-center gap-3 text-center transition-colors hover:border-slate-500"
      >
        <span className={`rounded px-2 py-0.5 text-xs ${roleBadgeClass(card.role)}`}>{ROLE_LABELS[card.role]}</span>
        {flipped ? (
          <>
            <span className="max-w-full break-words text-2xl font-bold text-emerald-300">{card.meaning || '—'}</span>
            {card.synonyms.length > 0 && <span className="max-w-full break-words text-sm text-emerald-300">= {card.synonyms.join(' = ')}</span>}
            {card.antonyms.length > 0 && <span className="max-w-full break-words text-sm text-red-300">≠ {card.antonyms.join(', ')}</span>}
            {card.extra && <span className="max-w-full break-words text-sm text-amber-200">{card.extra}</span>}
            <span className="w-full break-words rounded-xl bg-slate-900/60 p-3 text-left text-sm leading-relaxed text-slate-300">{card.example}</span>
          </>
        ) : (
          <>
            <span className="max-w-full break-words text-2xl font-bold text-slate-100">{card.text}</span>
            <span className="text-xs text-slate-400">Anlamı görmek için dokun</span>
          </>
        )}
      </button>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => go(-1)} className="btn-ghost">
          <ArrowLeft className="h-4 w-4" /> Önceki
        </button>
        <button type="button" onClick={() => go(1)} className="btn-primary">
          Sonraki <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function MatchingGame({ entries }: { entries: PoolEntry[] }) {
  const newRound = () => {
    const pairs = buildMatchPairs(entries, 5);
    return { entries, pairs, order: shuffle(pairs.map((_, i) => i)) };
  };
  const [round, setRound] = useState(newRound);
  const [selected, setSelected] = useState<number | null>(null);
  const [wrong, setWrong] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const timer = useRef<number>();

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const restart = () => {
    window.clearTimeout(timer.current);
    setRound(newRound());
    setSelected(null);
    setWrong(null);
    setMatched([]);
  };

  // Defter değiştiyse (ör. buluttan yeni veri) eski turu bırak.
  if (round.entries !== entries) restart();

  const { pairs, order } = round;
  if (pairs.length === 0) {
    return <div className="empty">Bu kategoride eş anlamlısı girilmiş kelime yok.</div>;
  }

  const tryMatch = (i: number) => {
    if (selected === null) return;
    window.clearTimeout(timer.current);
    if (i === selected) {
      setMatched((m) => [...m, i]);
      setSelected(null);
      setWrong(null);
    } else {
      setWrong(i);
      timer.current = window.setTimeout(() => setWrong(null), 700);
    }
  };

  const tile = 'min-h-12 w-full break-words rounded-xl border px-3 py-2 text-left text-sm transition-colors';
  const done = 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300';
  const idle = 'border-slate-600 bg-slate-800 text-slate-200 enabled:hover:border-sky-400';

  return (
    <div className="mx-auto max-w-2xl space-y-3">
      <div className="flex items-center justify-between gap-3 text-sm text-slate-400">
        <span>
          Soldan bir kelime, sağdan eş anlamlısını seç ({matched.length}/{pairs.length})
        </span>
        <button type="button" onClick={restart} className="btn-ghost">
          <RefreshCw className="h-4 w-4" /> Yeni tur
        </button>
      </div>
      {matched.length === pairs.length && (
        <div role="status" className="rounded-xl bg-emerald-500/10 p-3 text-center text-sm font-semibold text-emerald-300">
          Tüm eşleşmeler doğru!
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0 space-y-2">
          {pairs.map((p, i) => (
            <button
              key={i}
              type="button"
              disabled={matched.includes(i)}
              aria-pressed={selected === i}
              onClick={() => {
                setSelected(i);
                setWrong(null);
              }}
              className={`${tile} ${matched.includes(i) ? done : selected === i ? 'border-sky-400 bg-sky-400/20 text-sky-100' : idle}`}
            >
              {p.word}
            </button>
          ))}
        </div>
        <div className="min-w-0 space-y-2">
          {order.map((i) => (
            <button
              key={i}
              type="button"
              disabled={matched.includes(i) || selected === null}
              onClick={() => tryMatch(i)}
              className={`${tile} ${matched.includes(i) ? done : wrong === i ? 'border-red-500 bg-red-500/25 text-red-200' : idle}`}
            >
              {pairs[i].synonym}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
