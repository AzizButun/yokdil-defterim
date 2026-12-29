import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { Token, TokenRole } from '@/types';
import { ROLE_LABELS } from '@/types';
import { roleBadgeClass } from '@/components/roleStyles';

interface TokenChipProps {
  token: Token;
  /** Verilirse öge boyanabilir olur; ayrıntı penceresi açılmaz. */
  onPaint?: () => void;
  /** Boyama sırasında seçilen rol; boyanmamışsa null. */
  paintedRole?: TokenRole | null;
  /** Kontrol sonrası sonuç rengi. */
  result?: 'correct' | 'wrong' | null;
  showSynonyms?: boolean;
}

const EDGE = 12;

export default function TokenChip({ token, onPaint, paintedRole, result, showSynonyms }: TokenChipProps) {
  const [open, setOpen] = useState(false);
  const [shift, setShift] = useState(0);
  const root = useRef<HTMLSpanElement>(null);
  const popover = useRef<HTMLSpanElement>(null);

  const hasDetails = Boolean(token.meaning || token.synonyms.length || token.antonyms.length || token.extra);
  const showPopover = open && !onPaint;

  // Pencere ekranın sağından taşıyorsa sola kaydır.
  useLayoutEffect(() => {
    if (!showPopover || !root.current || !popover.current) return;
    const left = root.current.getBoundingClientRect().left;
    const max = document.documentElement.clientWidth - EDGE - popover.current.offsetWidth;
    setShift(Math.max(EDGE, Math.min(left, max)) - left);
  }, [showPopover]);

  useEffect(() => {
    if (!showPopover) return;
    const onPointer = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [showPopover]);

  const color =
    onPaint && !paintedRole
      ? 'border border-dashed border-slate-500 text-slate-100 hover:border-sky-400'
      : roleBadgeClass(paintedRole ?? token.role, result);

  return (
    <span ref={root} className="relative inline-flex max-w-full flex-col items-start align-baseline">
      <button
        type="button"
        disabled={!onPaint && !hasDetails}
        aria-expanded={onPaint ? undefined : open}
        aria-label={onPaint && paintedRole ? `${token.text}: ${ROLE_LABELS[paintedRole]}` : undefined}
        onClick={() => (onPaint ? onPaint() : setOpen((o) => !o))}
        className={`max-w-full break-words rounded-md px-1.5 py-0.5 text-left leading-snug transition-colors enabled:hover:brightness-125 ${color}`}
      >
        {token.text}
      </button>
      {showSynonyms && token.synonyms.length > 0 && (
        <span className="block max-w-40 truncate px-1.5 text-[11px] leading-tight text-slate-400">= {token.synonyms[0]}</span>
      )}
      {showPopover && (
        <span
          ref={popover}
          style={{ left: shift }}
          className="absolute top-full z-30 mt-2 block w-72 max-w-[calc(100vw-1.5rem)] rounded-xl border border-slate-600 bg-slate-900 p-3.5 text-left text-sm leading-relaxed shadow-2xl"
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Kapat"
            className="absolute right-1.5 top-1.5 rounded-lg p-2 text-slate-400 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
          <span className="block break-words pr-8 text-base font-semibold text-slate-100">{token.text}</span>
          <span className="block text-xs text-slate-400">{ROLE_LABELS[token.role]}</span>
          <span className="mt-1 block break-words text-slate-200">{token.meaning || '—'}</span>
          {token.synonyms.length > 0 && (
            <span className="mt-1.5 block break-words text-emerald-300">= {token.synonyms.join(' = ')}</span>
          )}
          {token.antonyms.length > 0 && (
            <span className="block break-words text-red-300">≠ {token.antonyms.join(', ')}</span>
          )}
          {token.extra && (
            <span className="mt-2 block break-words rounded-lg bg-slate-800 p-2 text-xs leading-relaxed text-amber-200">{token.extra}</span>
          )}
        </span>
      )}
    </span>
  );
}
