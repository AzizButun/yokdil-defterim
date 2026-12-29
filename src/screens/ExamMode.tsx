import { useState } from 'react';
import { AlertCircle, Bot, Check, RefreshCw, Settings2, X } from 'lucide-react';
import type { Sentence } from '@/types';
import { DEFAULT_MODELS, MOCK_QUESTIONS, generateQuestions } from '@/services/examService';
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
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Bot className="h-4 w-4 text-sky-400" />
          <span>
            {source === 'ai' ? 'AI soruları' : 'Örnek sorular'}: {answered}/{questions.length} cevaplandı
            {answered > 0 && `, ${correct} doğru`}
          </span>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setShowPanel((s) => !s)}
            aria-expanded={showPanel}
            className="btn-ghost"
          >
            <Settings2 className="h-4 w-4" /> AI Ayarları
          </button>
          <button
            type="button"
            onClick={regenerate}
            disabled={loading || sentences.length === 0}
            className="btn-primary"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Soru Üret
          </button>
        </div>
      </div>

      {showPanel && (
        <div className="card space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block min-w-0">
              <span className="field-label">Sağlayıcı</span>
              <select
                value={draftProvider}
                onChange={(e) => {
                  setDraftProvider(e.target.value as AISettings['provider']);
                  setDraftModel('');
                }}
                className="field"
              >
                <option value="gemini">Gemini</option>
                <option value="openai">OpenAI</option>
              </select>
            </label>
            <label className="block min-w-0">
              <span className="field-label">API anahtarı (bu tarayıcıda saklanır)</span>
              <input
                value={draftKey}
                onChange={(e) => setDraftKey(e.target.value)}
                type="password"
                autoComplete="off"
                className="field"
              />
            </label>
            <label className="block min-w-0">
              <span className="field-label">Model (boşsa varsayılan)</span>
              <input
                value={draftModel}
                onChange={(e) => setDraftModel(e.target.value)}
                placeholder={DEFAULT_MODELS[draftProvider]}
                autoCapitalize="none"
                className="field"
              />
            </label>
          </div>
          <label className="block">
            <span className="field-label">Örnek YÖKDİL soruları (AI bu biçimi taklit eder)</span>
            <textarea value={draftFewShot} onChange={(e) => setDraftFewShot(e.target.value)} rows={4} className="field" />
          </label>
          <button type="button" onClick={savePanel} className="btn-primary">
            Kaydet
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200" role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            {settings.apiKey
              ? `Yeni soru üretilemedi: ${error}. Mevcut sorularla devam edebilirsin.`
              : 'AI ile soru üretmek için önce AI Ayarları bölümüne API anahtarını gir. Şimdilik örnek sorularla çalışabilirsin.'}
          </span>
        </div>
      )}

      {questions.map((q, qi) => {
        const userPick = picked[qi];
        const isAnswered = userPick !== null;
        return (
          <div key={qi} className="card">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400">
                Soru {qi + 1}: {TYPE_LABELS[q.type]}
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
            <p className="whitespace-pre-line break-words text-[15px] leading-relaxed text-slate-100">{q.prompt}</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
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
                    className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors ${cls}`}
                  >
                    <span className="font-bold">{letter})</span> <span className="min-w-0 break-words">{opt}</span>
                  </button>
                );
              })}
            </div>
            {isAnswered && q.explanation && (
              <div className="mt-3 break-words rounded-xl bg-sky-400/10 p-3 text-sm leading-relaxed text-sky-100">
                {q.explanation}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
