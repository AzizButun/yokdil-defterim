import { useMemo } from 'react';
import type { ReactNode } from 'react';
import type { Sentence } from '@/types';
import { segmentSentence } from '@/services/sentences';

/**
 * Cümleyi ögeleriyle birlikte eksiksiz gösterir. Ögeler cümlenin tamamını kapsamıyorsa aradaki
 * metin düz yazılır; ögeler cümleyle eşleşmiyorsa önce cümlenin kendisi, altında ögeler görünür.
 */
export default function SentenceText({ sentence, renderToken }: { sentence: Sentence; renderToken: (index: number) => ReactNode }) {
  const segments = useMemo(() => segmentSentence(sentence), [sentence]);

  if (segments) {
    return (
      <div className="min-w-0 break-words text-lg leading-[2.1] text-slate-100">
        {segments.map((s, i) => (s.token === null ? <span key={i}>{s.text}</span> : <span key={i}>{renderToken(s.token)}</span>))}
      </div>
    );
  }
  return (
    <div className="min-w-0 space-y-2 text-lg text-slate-100">
      <p className="break-words leading-relaxed">{sentence.english}</p>
      <div className="flex flex-wrap gap-1.5">
        {sentence.tokens.map((_, i) => (
          <span key={i} className="max-w-full">{renderToken(i)}</span>
        ))}
      </div>
    </div>
  );
}
