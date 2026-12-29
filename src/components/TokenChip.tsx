import { useState } from 'react';
import type { Token, TokenRole } from '@/types';
import { ROLE_STYLES } from '@/types';

interface TokenChipProps {
  token: Token;
  index: number;
  onRoleFeedback?: (correct: boolean | null) => void;
  forcedRole?: TokenRole | null;
  forcedState?: 'correct' | 'wrong' | null;
  plain?: boolean;
  showSynonyms?: boolean;
  paintedRole?: TokenRole | null;
  onPaint?: (index: number) => void;
}

export function roleBadgeClass(role: TokenRole, state?: 'correct' | 'wrong' | null): string {
  if (state === 'correct') return 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60';
  if (state === 'wrong') return 'bg-red-500/25 text-red-200 border border-red-400/60';
  return ROLE_STYLES[role];
}

export default function TokenChip({
  token,
  index,
  forcedState,
  plain,
  showSynonyms,
  paintedRole,
  onPaint,
}: TokenChipProps) {
  const [open, setOpen] = useState(false);

  const displayRole = paintedRole ?? token.role;
  const clickable = Boolean(onPaint) || (!plain && (token.meaning || token.synonyms.length || token.extra));

  return (
    <span className="relative inline-block">
      <button
        type="button"
        disabled={!clickable}
        onClick={() => {
          if (onPaint) onPaint(index);
          else setOpen((o) => !o);
        }}
        className={`mx-0.5 rounded px-1.5 py-0.5 leading-relaxed transition-colors duration-150 ${
          plain
            ? 'text-slate-100 hover:bg-slate-700/60 cursor-pointer'
            : `${roleBadgeClass(displayRole, forcedState)} ${onPaint ? 'cursor-crosshair hover:scale-105' : clickable ? 'cursor-pointer hover:brightness-125' : 'cursor-default'}`
        } ${forcedState ? 'ring-2 ring-offset-0 rounded' : ''}`}
      >
        {token.text}
      </button>
      {showSynonyms && token.synonyms.length > 0 && !plain && (
        <span className="absolute left-1/2 -translate-x-1/2 top-full text-[10px] text-slate-400 whitespace-nowrap">
          = {token.synonyms[0]}
        </span>
      )}
      {open && !onPaint && (
        <span className="absolute z-30 mt-2 left-0 w-72 rounded-xl border border-slate-600 bg-slate-900 p-3 shadow-2xl text-left">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="absolute top-1.5 right-2 text-slate-500 hover:text-slate-300 text-xs"
          >
            kapat
          </button>
          <div className="text-base font-semibold text-slate-100">{token.text}</div>
          <div className="text-sm text-slate-300">{token.meaning || '—'}</div>
          {token.synonyms.length > 0 && (
            <div className="mt-1.5 text-xs text-emerald-300">
              = {token.synonyms.join(' = ')}
            </div>
          )}
          {token.antonyms.length > 0 && (
            <div className="text-xs text-red-300">≠ {token.antonyms.join(', ')}</div>
          )}
          {token.extra && (
            <div className="mt-1.5 rounded-lg bg-slate-800 p-2 text-[11px] leading-relaxed text-amber-200">
              {token.extra}
            </div>
          )}
        </span>
      )}
    </span>
  );
}
