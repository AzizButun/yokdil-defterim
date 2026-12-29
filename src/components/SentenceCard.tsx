import { useState } from 'react';
import { BookOpen, ChevronDown, Star, Tag } from 'lucide-react';
import type { Sentence } from '@/types';
import TokenChip from '@/components/TokenChip';

interface SentenceCardProps {
  sentence: Sentence;
  onTagClick?: (tag: string) => void;
  activeTag?: string | null;
}

export default function SentenceCard({ sentence, onTagClick, activeTag }: SentenceCardProps) {
  const [showWordByWord, setShowWordByWord] = useState(false);
  const [showTranslation, setShowTranslation] = useState(true);
  const [showNotes, setShowNotes] = useState(true);

  return (
    <div className="rounded-2xl border border-slate-700 bg-slate-800/70 p-4 shadow-lg transition-colors hover:border-slate-600">
      <div className="flex items-start justify-between gap-3">
        <p className="text-lg leading-loose text-slate-100">
          {sentence.tokens.map((t, i) => (
            <TokenChip key={i} token={t} index={i} />
          ))}
        </p>
        <BookOpen className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
      </div>

      {sentence.wordByWord && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowWordByWord((s) => !s)}
            className="text-xs font-medium text-sky-300 hover:text-sky-200"
          >
            {showWordByWord ? '− Kelime altı çeviriyi kapat' : '+ Kelime altı çeviri'}
          </button>
          {showWordByWord && (
            <p className="mt-1.5 rounded-lg bg-slate-900/70 p-2 text-xs leading-relaxed text-slate-400">
              {sentence.wordByWord}
            </p>
          )}
        </div>
      )}

      <div className="mt-3">
        <button
          type="button"
          onClick={() => setShowTranslation((s) => !s)}
          className="text-xs font-medium text-sky-300 hover:text-sky-200"
        >
          {showTranslation ? '− Türkçe çeviriyi kapat' : '+ Türkçe çeviri'}
        </button>
        {showTranslation && (
          <p className="mt-1.5 text-sm italic leading-relaxed text-slate-300">{sentence.turkish}</p>
        )}
      </div>

      {sentence.grammarNotes.length > 0 && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowNotes((s) => !s)}
            className="flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200"
          >
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showNotes ? 'rotate-180' : ''}`} />
            Gramer Notları
          </button>
          {showNotes && (
            <ul className="mt-1.5 space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
              {sentence.grammarNotes.map((n, i) => (
                <li key={i} className="flex gap-1.5 text-xs leading-relaxed text-amber-200">
                  <Star className="mt-0.5 h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-1.5">
        {sentence.tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTagClick?.(tag)}
            className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] transition-colors ${
              activeTag === tag
                ? 'bg-sky-500/30 text-sky-200 border border-sky-400/60'
                : 'bg-slate-700/60 text-slate-300 border border-slate-600 hover:bg-slate-600'
            }`}
          >
            <Tag className="h-2.5 w-2.5" />
            {tag}
          </button>
        ))}
      </div>
    </div>
  );
}
