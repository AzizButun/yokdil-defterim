import { useState } from 'react';
import { ArrowRight, Check, Eraser } from 'lucide-react';
import type { Brush, Sentence, TokenRole } from '@/types';
import { BRUSH_DOT, ROLES, ROLE_LABELS } from '@/types';
import SentenceText from '@/components/SentenceText';
import TokenChip from '@/components/TokenChip';
import { roleBadgeClass } from '@/components/roleStyles';
import { fingerprint } from '@/services/sentences';

export default function PracticeMode({ sentences }: { sentences: Sentence[] }) {
  const [current, setCurrent] = useState(0);
  const [brush, setBrush] = useState<Brush>('subject');
  const [showHints, setShowHints] = useState(false);

  if (sentences.length === 0) {
    return <div className="empty">Pratik yapacak cümle yok. Önce Tekrar Et ekranından cümle ekle.</div>;
  }

  const index = current % sentences.length;
  const sentence = sentences[index];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <span className="text-sm text-slate-400">
          Cümle {index + 1} / {sentences.length}, {sentence.dayGroup}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={showHints}
          onClick={() => setShowHints((s) => !s)}
          className="flex min-h-10 items-center gap-2 text-sm text-slate-300"
        >
          Eş anlamlı ipuçları
          <span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${showHints ? 'bg-sky-500' : 'bg-slate-600'}`}>
            <span className={`h-4 w-4 rounded-full bg-white transition-transform ${showHints ? 'translate-x-4' : ''}`} />
          </span>
        </button>
      </div>
      {/* Cümle değişince (sonraki cümle veya buluttan güncelleme) boyama ve sonuç sıfırlanır. */}
      <Exercise
        key={`${sentence.id}-${fingerprint(sentence)}`}
        sentence={sentence}
        brush={brush}
        onBrush={setBrush}
        showHints={showHints}
        onNext={sentences.length > 1 ? () => setCurrent((index + 1) % sentences.length) : undefined}
      />
    </div>
  );
}

interface ExerciseProps {
  sentence: Sentence;
  brush: Brush;
  onBrush: (b: Brush) => void;
  showHints: boolean;
  onNext?: () => void;
}

function Exercise({ sentence, brush, onBrush, showHints, onNext }: ExerciseProps) {
  const [painted, setPainted] = useState<Record<number, TokenRole | undefined>>({});
  const [translation, setTranslation] = useState('');
  const [checked, setChecked] = useState(false);

  const { tokens } = sentence;
  const mistakes = tokens.map((token, i) => ({ token, i, answer: painted[i] })).filter(({ token, answer }) => answer !== token.role);
  const percent = tokens.length ? Math.round(((tokens.length - mistakes.length) / tokens.length) * 100) : null;

  const restart = () => {
    setPainted({});
    setTranslation('');
    setChecked(false);
  };

  return (
    <div className="card space-y-4">
      {!checked && tokens.length > 0 && (
        <div>
          <p className="mb-2 text-sm text-slate-400">Bir renk seç, sonra cümledeki ögelere dokunarak boya.</p>
          <div className="flex flex-wrap gap-1.5">
            {ROLES.map((r) => (
              <button key={r} type="button" onClick={() => onBrush(r)} aria-pressed={brush === r} className={`chip ${brush === r ? 'chip-on' : 'chip-off'}`}>
                <span className={`h-3 w-3 rounded-full ${BRUSH_DOT[r]}`} />
                {ROLE_LABELS[r]}
              </button>
            ))}
            <button type="button" onClick={() => onBrush('eraser')} aria-pressed={brush === 'eraser'} className={`chip ${brush === 'eraser' ? 'chip-on' : 'chip-off'}`}>
              <Eraser className="h-3 w-3" /> Silgi
            </button>
          </div>
        </div>
      )}

      <SentenceText
        sentence={sentence}
        renderToken={(i) =>
          checked ? (
            <TokenChip token={tokens[i]} result={painted[i] === tokens[i].role ? 'correct' : 'wrong'} />
          ) : (
            <TokenChip
              token={tokens[i]}
              showSynonyms={showHints}
              paintedRole={painted[i] ?? null}
              onPaint={() => setPainted((p) => ({ ...p, [i]: brush === 'eraser' ? undefined : brush }))}
            />
          )
        }
      />

      {checked && mistakes.length > 0 && (
        <ul className="space-y-2 rounded-xl bg-slate-900/60 p-3 text-sm">
          {mistakes.map(({ token, i, answer }) => (
            <li key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-slate-100">{token.text}</span>
              <span className="text-slate-400">{answer ? `${ROLE_LABELS[answer]} dedin, doğrusu` : 'boş kaldı, doğrusu'}</span>
              <span className={`rounded px-1.5 py-0.5 text-xs ${roleBadgeClass(token.role)}`}>{ROLE_LABELS[token.role]}</span>
              {token.meaning && <span className="text-slate-400">({token.meaning})</span>}
            </li>
          ))}
        </ul>
      )}

      {!checked ? (
        <>
          <label className="block">
            <span className="field-label">Türkçe çevirin</span>
            <textarea
              value={translation}
              onChange={(e) => setTranslation(e.target.value)}
              rows={2}
              placeholder="Cümleyi kendi sözlerinle çevir"
              className="field"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setChecked(true)} className="btn-primary">
              <Check className="h-4 w-4" /> Kontrol Et
            </button>
            {onNext && (
              <button type="button" onClick={onNext} className="btn-ghost">
                Atla
              </button>
            )}
          </div>
        </>
      ) : (
        <>
          {percent !== null && (
            <p className="text-sm text-slate-300">
              Öge doğruluğu: <span className="text-lg font-bold text-sky-300">%{percent}</span> ({tokens.length - mistakes.length}/{tokens.length})
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="min-w-0 rounded-xl bg-slate-900/60 p-3">
              <div className="field-label">Senin çevirin</div>
              <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-200">{translation.trim() || '—'}</p>
            </div>
            <div className="min-w-0 rounded-xl bg-emerald-500/10 p-3">
              <div className="field-label text-emerald-300">Defterdeki çeviri</div>
              <p className="break-words text-sm leading-relaxed text-emerald-100">{sentence.turkish}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {onNext && (
              <button type="button" onClick={onNext} className="btn-primary">
                Sonraki Cümle <ArrowRight className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={restart} className="btn-ghost">
              Tekrar Dene
            </button>
          </div>
        </>
      )}
    </div>
  );
}
