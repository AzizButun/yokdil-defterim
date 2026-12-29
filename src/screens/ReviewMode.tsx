import { useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import type { Sentence } from '@/types';
import SentenceCard from '@/components/SentenceCard';

interface ReviewModeProps {
  sentences: Sentence[];
  onEdit: (s: Sentence) => void;
  onAdd: () => void;
  activeTag: string | null;
  onTagClick: (tag: string | null) => void;
}

export default function ReviewMode({ sentences, onEdit, onAdd, activeTag, onTagClick }: ReviewModeProps) {
  const [query, setQuery] = useState('');
  const [dayFilter, setDayFilter] = useState<string>('all');

  const dayGroups = useMemo(
    () => Array.from(new Set(sentences.map((s) => s.dayGroup))).sort(),
    [sentences]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sentences.filter((s) => {
      if (dayFilter !== 'all' && s.dayGroup !== dayFilter) return false;
      if (activeTag && !s.tags.includes(activeTag)) return false;
      if (!q) return true;
      return (
        s.english.toLowerCase().includes(q) ||
        s.turkish.toLowerCase().includes(q) ||
        s.dayGroup.toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q.replace('#', ''))) ||
        s.tokens.some((t) => t.text.toLowerCase().includes(q) || t.meaning.toLowerCase().includes(q))
      );
    });
  }, [sentences, query, dayFilter, activeTag]);

  const grouped = useMemo(() => {
    const map = new Map<string, Sentence[]>();
    filtered.forEach((s) => {
      const list = map.get(s.dayGroup) ?? [];
      list.push(s);
      map.set(s.dayGroup, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-52">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cümle, kelime, anlam veya #etiket ara..."
            className="w-full rounded-xl border border-slate-600 bg-slate-800 py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <select
          value={dayFilter}
          onChange={(e) => setDayFilter(e.target.value)}
          className="rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-sm text-slate-200 focus:border-sky-500 focus:outline-none"
        >
          <option value="all">Tüm Günler</option>
          {dayGroups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={onAdd}
          className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
        >
          <Plus className="h-4 w-4" /> Cümle Ekle
        </button>
      </div>

      {activeTag && (
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <span>Aktif etiket filtresi:</span>
          <button
            type="button"
            onClick={() => onTagClick(null)}
            className="rounded-full border border-sky-400/60 bg-sky-500/30 px-2.5 py-0.5 text-sky-200 hover:bg-sky-500/50"
          >
            {activeTag} (kaldır)
          </button>
        </div>
      )}

      {grouped.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-600 p-10 text-center text-slate-400">
          Sonuç bulunamadı.
        </div>
      )}

      {grouped.map(([group, items]) => (
        <div key={group} className="space-y-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wider text-sky-300">{group}</h2>
            <span className="rounded-full bg-slate-700 px-2 text-xs text-slate-300">{items.length}</span>
            <div className="h-px flex-1 bg-slate-700" />
          </div>
          {items.map((s) => (
            <div key={s.id} className="relative">
              <SentenceCard sentence={s} onTagClick={onTagClick} activeTag={activeTag} />
              <button
                type="button"
                onClick={() => onEdit(s)}
                className="absolute top-3 right-3 rounded-lg border border-slate-600 bg-slate-800 p-1.5 text-slate-400 transition-colors hover:border-sky-500 hover:text-sky-300"
                title="Düzenle"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
