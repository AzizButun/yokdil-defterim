import { memo, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown, Pencil, Star } from 'lucide-react';
import type { Sentence } from '@/types';
import SentenceText from '@/components/SentenceText';
import TokenChip from '@/components/TokenChip';

interface SentenceCardProps {
  sentence: Sentence;
  onEdit: (s: Sentence) => void;
  onTagClick: (tag: string | null) => void;
  activeTag: string | null;
}

function Section({ title, defaultOpen, children }: { title: string; defaultOpen: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="-ml-1 flex min-h-8 items-center gap-1 rounded px-1 text-xs font-medium text-slate-400 hover:text-sky-300"
      >
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? '' : '-rotate-90'}`} aria-hidden />
        {title}
      </button>
      {open && children}
    </div>
  );
}

function SentenceCard({ sentence, onEdit, onTagClick, activeTag }: SentenceCardProps) {
  return (
    <article className="card">
      <div className="flex items-start justify-between gap-2">
        <SentenceText sentence={sentence} renderToken={(i) => <TokenChip token={sentence.tokens[i]} />} />
        <button
          type="button"
          onClick={() => onEdit(sentence)}
          aria-label="Cümleyi düzenle"
          title="Düzenle"
          className="-mr-1 -mt-1 shrink-0 rounded-lg p-2.5 text-slate-400 transition-colors hover:bg-slate-700/60 hover:text-sky-300"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-2 space-y-1">
        <Section title="Türkçe çeviri" defaultOpen>
          <p className="break-words text-[15px] leading-relaxed text-slate-200">{sentence.turkish}</p>
        </Section>
        {sentence.wordByWord && (
          <Section title="Kelime altı çeviri" defaultOpen={false}>
            <p className="break-words rounded-lg bg-slate-900/60 p-2.5 text-sm leading-relaxed text-slate-300">{sentence.wordByWord}</p>
          </Section>
        )}
        {sentence.grammarNotes.length > 0 && (
          <Section title={`Gramer notları (${sentence.grammarNotes.length})`} defaultOpen>
            <ul className="space-y-1.5 rounded-xl bg-amber-400/10 p-3">
              {sentence.grammarNotes.map((n, i) => (
                <li key={i} className="flex gap-2 text-[13px] leading-relaxed text-amber-100">
                  <Star className="mt-1 h-3 w-3 shrink-0 fill-amber-400 text-amber-400" aria-hidden />
                  <span className="min-w-0 break-words">{n.replace(/^\*\s*/, '')}</span>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </div>

      {sentence.tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {sentence.tags.map((tag) => {
            const active = activeTag === tag;
            return (
              <button
                key={tag}
                type="button"
                onClick={() => onTagClick(active ? null : tag)}
                aria-pressed={active}
                className={`min-h-7 max-w-full truncate rounded-full border px-2.5 text-xs transition-colors ${
                  active ? 'border-sky-400 bg-sky-400/20 text-sky-100' : 'border-slate-600 text-slate-300 hover:border-slate-400'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>
      )}
    </article>
  );
}

export default memo(SentenceCard);
