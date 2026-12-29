import { useMemo, useState } from 'react';
import { Plus, Search, X } from 'lucide-react';
import type { Sentence } from '@/types';
import SentenceCard from '@/components/SentenceCard';
import { fold } from '@/services/sentences';

interface ReviewModeProps {
  sentences: Sentence[];
  onEdit: (s: Sentence) => void;
  onAdd: () => void;
  activeTag: string | null;
  onTagClick: (tag: string | null) => void;
}

const PAGE_SIZE = 40;

// "10. Gün", "4. Gün"den sonra gelsin.
const byDay = (a: string, b: string) => a.localeCompare(b, 'tr', { numeric: true });

function matches(s: Sentence, q: string): boolean {
  return [s.english, s.turkish, s.dayGroup, ...s.tags, ...s.tokens.flatMap((t) => [t.text, t.meaning, ...t.synonyms])].some(
    (text) => fold(text).includes(q)
  );
}

export default function ReviewMode({ sentences, onEdit, onAdd, activeTag, onTagClick }: ReviewModeProps) {
  const [query, setQuery] = useState('');
  const [selectedDay, setSelectedDay] = useState('all');
  const [limit, setLimit] = useState(PAGE_SIZE);

  const dayGroups = useMemo(() => Array.from(new Set(sentences.map((s) => s.dayGroup))).sort(byDay), [sentences]);
  // Seçili günün son cümlesi silinirse filtre boşa düşmesin.
  const day = dayGroups.includes(selectedDay) ? selectedDay : 'all';

  const filtered = useMemo(() => {
    const q = fold(query.trim());
    return sentences
      .filter((s) => (day === 'all' || s.dayGroup === day) && (!activeTag || s.tags.includes(activeTag)) && (!q || matches(s, q)))
      .sort((a, b) => byDay(a.dayGroup, b.dayGroup));
  }, [sentences, query, day, activeTag]);

  const grouped = useMemo(() => {
    const totals = new Map<string, number>();
    filtered.forEach((s) => totals.set(s.dayGroup, (totals.get(s.dayGroup) ?? 0) + 1));
    const groups = new Map<string, Sentence[]>();
    filtered.slice(0, limit).forEach((s) => groups.set(s.dayGroup, [...(groups.get(s.dayGroup) ?? []), s]));
    return Array.from(groups, ([name, items]) => ({ name, items, total: totals.get(name)! }));
  }, [filtered, limit]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-auto sm:flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PAGE_SIZE);
            }}
            aria-label="Defterde ara"
            placeholder="Cümle, kelime, anlam veya #etiket ara"
            className="field pl-9"
          />
        </div>
        <select
          value={day}
          onChange={(e) => {
            setSelectedDay(e.target.value);
            setLimit(PAGE_SIZE);
          }}
          aria-label="Güne göre filtrele"
          className="field w-auto flex-1 sm:max-w-52 sm:flex-none"
        >
          <option value="all">Tüm Günler</option>
          {dayGroups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <button type="button" onClick={onAdd} className="btn-primary">
          <Plus className="h-4 w-4" /> Cümle Ekle
        </button>
      </div>

      {activeTag && (
        <button type="button" onClick={() => onTagClick(null)} className="chip chip-on max-w-full">
          <span className="truncate">Etiket: {activeTag}</span>
          <X className="h-3.5 w-3.5 shrink-0" aria-label="Etiket filtresini kaldır" />
        </button>
      )}

      {filtered.length === 0 && (
        <div className="empty">
          {sentences.length === 0
            ? 'Defterin boş. Cümle Ekle ile başla ya da İçe Aktar ile toplu yükle.'
            : 'Bu aramaya uyan cümle yok. Filtreleri değiştirmeyi dene.'}
        </div>
      )}

      {grouped.map(({ name, items, total }) => (
        <section key={name} className="space-y-3">
          <div className="flex items-baseline gap-2">
            <h2 className="min-w-0 break-words text-base font-bold text-sky-300">{name}</h2>
            <span className="shrink-0 text-xs text-slate-400">{total} cümle</span>
          </div>
          {items.map((s) => (
            <SentenceCard key={s.id} sentence={s} onEdit={onEdit} onTagClick={onTagClick} activeTag={activeTag} />
          ))}
        </section>
      ))}

      {filtered.length > limit && (
        <button type="button" onClick={() => setLimit((l) => l + PAGE_SIZE)} className="btn-ghost w-full">
          Daha fazla göster ({filtered.length - limit} cümle kaldı)
        </button>
      )}
    </div>
  );
}
