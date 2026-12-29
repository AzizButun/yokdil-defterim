import { useMemo, useState } from 'react';
import { ArrowRight, Check, Eraser, Palette } from 'lucide-react';
import type { Brush, Sentence, TokenRole } from '@/types';
import { BRUSH_DOT, ROLES, ROLE_LABELS } from '@/types';
import TokenChip, { roleBadgeClass } from '@/components/TokenChip';

interface PracticeModeProps {
  sentences: Sentence[];
}

interface Painted {
  [index: number]: TokenRole;
}

interface Result {
  perToken: ('correct' | 'wrong' | 'missed' | null)[];
  percent: number;
}

export default function PracticeMode({ sentences }: PracticeModeProps) {
  const [current, setCurrent] = useState(0);
  const [brush, setBrush] = useState<Brush>('subject');
  const [painted, setPainted] = useState<Painted>({});
  const [translation, setTranslation] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [showHints, setShowHints] = useState(false);

  const sentence = sentences[current % sentences.length];

  const reset = (idx: number) => {
    setCurrent(idx);
    setPainted({});
    setTranslation('');
    setResult(null);
  };

  const handleCheck = () => {
    const perToken = sentence.tokens.map((t, i) => {
      if (painted[i] === t.role) return 'correct' as const;
      if (painted[i] && painted[i] !== t.role) return 'wrong' as const;
      return 'missed' as const;
    });
    const total = perToken.length;
    const correct = perToken.filter((r) => r === 'correct').length;
    setResult({ perToken, percent: Math.round((correct / total) * 100) });
  };

  const stateFor = (i: number): 'correct' | 'wrong' | null => {
    if (!result) return null;
    if (result.perToken[i] === 'correct') return 'correct';
    if (result.perToken[i] === 'wrong') return 'wrong';
    return null;
  };

  const missed = useMemo(
    () =>
      result
        ? sentence.tokens
            .map((t, i) => ({ t, i }))
            .filter(({ i }) => result.perToken[i] === 'missed')
        : [],
    [result, sentence]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Palette className="h-4 w-4 text-sky-400" />
          <span>
            Cümle {(current % sentences.length) + 1} / {sentences.length} · {sentence.dayGroup}
          </span>
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <span>Eş anlamlı ipuçları</span>
          <button
            type="button"
            role="switch"
            aria-checked={showHints}
            onClick={() => setShowHints((s) => !s)}
            className={`relative h-5 w-9 rounded-full transition-colors ${showHints ? 'bg-sky-500' : 'bg-slate-600'}`}
          >
            <span
              className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-all ${showHints ? 'left-4.5 translate-x-0.5' : 'left-0.5'}`}
            />
          </button>
        </label>
      </div>

      <div className="rounded-2xl border border-slate-700 bg-slate-800/70 p-4">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {ROLES.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setBrush(r)}
              className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
                brush === r ? 'border-slate-300 bg-slate-700 shadow' : 'border-slate-600 bg-slate-900/50 text-slate-300 hover:border-slate-400'
              }`}
            >
              <span className={`h-3 w-3 rounded-full ${BRUSH_DOT[r]}`} />
              {ROLE_LABELS[r]}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setBrush('eraser')}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-all ${
              brush === 'eraser' ? 'border-slate-300 bg-slate-700 shadow' : 'border-slate-600 bg-slate-900/50 text-slate-300 hover:border-slate-400'
            }`}
          >
            <Eraser className="h-3 w-3" /> Silgi
          </button>
        </div>

        <p className="text-xl leading-loose text-slate-100">
          {sentence.tokens.map((t, i) => (
            <TokenChip
              key={i}
              token={t}
              index={i}
              plain={!result}
              showSynonyms={showHints && !result}
              paintedRole={result ? undefined : painted[i] ?? null}
              onPaint={
                result
                  ? undefined
                  : () => {
                      if (brush === 'eraser') {
                        setPainted((p) => {
                          const next = { ...p };
                          delete next[i];
                          return next;
                        });
                      } else {
                        setPainted((p) => ({ ...p, [i]: brush as TokenRole }));
                      }
                    }
              }
            />
          ))}
        </p>

        {result && (
          <div className="mt-3 space-y-1.5 text-xs">
            {missed.map(({ t, i }) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <span className="rounded border border-amber-400/60 bg-amber-500/20 px-1.5 py-0.5 font-medium text-amber-200">
                  {t.text}
                </span>
                <span className="text-slate-400">→ aslında</span>
                <span className={`rounded px-1.5 py-0.5 ${roleBadgeClass(t.role)}`}>
                  {ROLE_LABELS[t.role]}
                </span>
                <span className="text-slate-500">· {t.meaning}</span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-4">
          <textarea
            value={translation}
            onChange={(e) => setTranslation(e.target.value)}
            rows={2}
            placeholder="Kendi Türkçe çevirini buraya yaz..."
            disabled={Boolean(result)}
            className="w-full rounded-xl border border-slate-600 bg-slate-900 p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none disabled:opacity-70"
          />
        </div>

        {!result ? (
          <button
            type="button"
            onClick={handleCheck}
            className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500"
          >
            <Check className="h-4 w-4" /> Kontrol Et
          </button>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-sky-400 text-sm font-bold text-sky-300">
                %{result.percent}
              </div>
              <span className="text-sm text-slate-300">Öge Doğruluğu</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-600 bg-slate-900 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase text-slate-500">Senin Çevirin</div>
                <p className="text-sm text-slate-200">{translation.trim() || '—'}</p>
              </div>
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
                <div className="mb-1 text-[11px] font-semibold uppercase text-emerald-400">Defterdeki Çeviri</div>
                <p className="text-sm italic text-emerald-100">{sentence.turkish}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => reset((current + 1) % sentences.length)}
              className="flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-500"
            >
              Sonraki Cümle <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
