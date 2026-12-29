import { useState } from 'react';
import { AlertCircle, Bot, Check, Key, RefreshCw, Settings2, X } from 'lucide-react';
import type { Sentence } from '@/types';
import { MOCK_QUESTIONS, generateQuestions } from '@/services/examService';
import type { ExamQuestion } from '@/services/examService';
import type { AISettings } from '@/services/storage';

interface ExamModeProps {
  sentences: Sentence[];
  settings: AISettings;
  onSaveSettings: (s: AISettings) => void;
  fewShot: string;
  onSaveFewShot: (t: string) => void;
}

const TYPE_LABELS: Record<ExamQuestion['type'], string> = {
  conjunction: 'Bağlaç / Edat',
  synonym: 'Eş Anlamlı',
  translation: 'Çeviri',
};

export default function ExamMode({ sentences, settings, onSaveSettings, fewShot, onSaveFewShot }: ExamModeProps) {
  const [showPanel, setShowPanel] = useState(false);
  const [draftKey, setDraftKey] = useState(settings.apiKey);
  const [draftProvider, setDraftProvider] = useState(settings.provider);
  const [draftModel, setDraftModel] = useState(settings.model);
  const [draftFewShot, setDraftFewShot] = useState(fewShot);
  const [questions, setQuestions] = useState<ExamQuestion[]>(MOCK_QUESTIONS);
  const [source, setSource] = useState<'mock' | 'ai'>('mock');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<(number | null)[]>(MOCK_QUESTIONS.map(() => null));

  const answered = picked.filter((p) => p !== null).length;
  const correct = picked.filter((p, i) => p === questions[i]?.answerIndex).length;

  const savePanel = () => {
    onSaveSettings({ provider: draftProvider, apiKey: draftKey.trim(), model: draftModel.trim() });
    onSaveFewShot(draftFewShot);
    setShowPanel(false);
  };

  const regenerate = async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = await generateQuestions(sentences, settings, fewShot);
      setQuestions(qs);
      setSource('ai');
      setPicked(qs.map(() => null));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Soru üretilemedi');
      setQuestions(MOCK_QUESTIONS);
      setSource('mock');
      setPicked(MOCK_QUESTIONS.map(() => null));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Bot className="h-4 w-4 text-sky-400" />
          <span>
            {source === 'ai' ? 'AI ile üretildi' : 'Örnek (mock) sorular'} · {answered}/{questions.length} cevaplandı
            {answered > 0 && ` · ${correct} doğru`}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowPanel((s) => !s)}
            className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-sky-500"
          >
            <Settings2 className="h-3.5 w-3.5" /> Ayarlar & Few-Shot
          </button>
          <button
            type="button"
            onClick={regenerate}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-sky-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Soru Üret
          </button>
        </div>
      </div>

      {showPanel && (
        <div className="space-y-3 rounded-2xl border border-slate-700 bg-slate-800/70 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Key className="h-4 w-4 text-amber-400" />
            <select
              value={draftProvider}
              onChange={(e) => setDraftProvider(e.target.value as AISettings['provider'])}
              className="rounded-lg border border-slate-600 bg-slate-900 px-2 py-1.5 text-xs text-slate-200"
            >
              <option value="gemini">Gemini</option>
              <option value="openai">OpenAI</option>
            </select>
            <input
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="API anahtarını girin (tarayıcınızda saklanır)"
              type="password"
              className="min-w-52 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <input
              value={draftModel}
              onChange={(e) => setDraftModel(e.target.value)}
              placeholder={draftProvider === 'gemini' ? 'gemini-2.0-flash' : 'gpt-4o-mini'}
              className="w-40 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <textarea
            value={draftFewShot}
            onChange={(e) => setDraftFewShot(e.target.value)}
            rows={4}
            placeholder="Referans YÖKDİL sorularını buraya yapıştırın (AI formatı öğrenir)..."
            className="w-full rounded-xl border border-slate-600 bg-slate-900 p-3 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={savePanel}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
          >
            Kaydet
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {error}. Uygulama kırılmadan örnek (mock) YÖKDİL sorularıyla devam ediyor.
            {!settings.apiKey && ' AI ile üretim için Ayarlar bölümünden API anahtarı girmeniz yeterli.'}
          </span>
        </div>
      )}

      {questions.map((q, qi) => {
        const userPick = picked[qi];
        const isAnswered = userPick !== null;
        return (
          <div key={qi} className="rounded-2xl border border-slate-700 bg-slate-800/70 p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                {TYPE_LABELS[q.type]} · Soru {qi + 1}
              </span>
              {isAnswered && (
                userPick === q.answerIndex ? (
                  <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400">
                    <Check className="h-3.5 w-3.5" /> Doğru
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-xs font-semibold text-red-400">
                    <X className="h-3.5 w-3.5" /> Yanlış
                  </span>
                )
              )}
            </div>
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-100">{q.prompt}</p>
            <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
              {q.options.map((opt, oi) => {
                const letter = String.fromCharCode(65 + oi);
                let cls = 'border-slate-600 bg-slate-900/60 text-slate-200 hover:border-sky-500 hover:bg-slate-900';
                if (isAnswered && oi === q.answerIndex)
                  cls = 'border-emerald-500 bg-emerald-500/20 text-emerald-200';
                else if (isAnswered && oi === userPick)
                  cls = 'border-red-500 bg-red-500/20 text-red-200';
                return (
                  <button
                    key={oi}
                    type="button"
                    disabled={isAnswered}
                    onClick={() =>
                      setPicked((p) => {
                        const next = [...p];
                        next[qi] = oi;
                        return next;
                      })
                    }
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${cls}`}
                  >
                    <span className="font-bold">{letter})</span> {opt}
                  </button>
                );
              })}
            </div>
            {isAnswered && (
              <div className="mt-3 rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs leading-relaxed text-sky-100">
                {q.explanation}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
