import type { Sentence } from '@/types';
import type { AISettings } from '@/services/storage';

export interface ExamQuestion {
  type: 'conjunction' | 'synonym' | 'translation';
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export const DEFAULT_MODELS: Record<AISettings['provider'], string> = {
  gemini: 'gemini-3.6-flash',
  openai: 'gpt-6-luna',
};

export const MOCK_QUESTIONS: ExamQuestion[] = [
  {
    type: 'conjunction',
    prompt: 'Listening to music in my room ______ I am alone makes me feel relaxed.\n\nBoşluğa gelmesi gereken sözcük hangisidir?',
    options: ['although', 'when', 'despite', 'so that', 'in case'],
    answerIndex: 1,
    explanation: "when bağlacı '-dığında / -iken' anlamıyla tam cümleyi bağlar (SV): 'yalnızken müzik dinlemek...'",
  },
  {
    type: 'conjunction',
    prompt: 'One should stay away ______ adding extra sugar in her tea.\n\nBoşluğa gelmesi gereken edat hangisidir?',
    options: ['of', 'against', 'from', 'with', 'into'],
    answerIndex: 2,
    explanation: "stay away FROM: '...-den uzak durmak'. Ayrıca edatlardan sonra fiil GERUND (Ving) olarak gelir: adding.",
  },
  {
    type: 'synonym',
    prompt: "You should avoid touching a cat's tail.\n\nCümledeki 'avoid' kelimesine anlamca EN YAKIN ifade hangisidir?",
    options: ['postpone', 'keep away from', 'give up on', 'look into', 'run after'],
    answerIndex: 1,
    explanation: 'avoid = refrain from = abstain from = keep away from: kaçınmak / uzak durmak.',
  },
  {
    type: 'synonym',
    prompt: "Teenagers love listening to loud music when they are alone in the house.\n\nCümledeki 'teenagers' kelimesinin eş anlamlısı hangisidir?",
    options: ['toddlers', 'adolescents', 'seniors', 'infants', 'colleagues'],
    answerIndex: 1,
    explanation: 'teenager = adolescent: ergen / genç.',
  },
  {
    type: 'translation',
    prompt: "Which of the following is the best Turkish translation of: 'One should stay away from adding extra sugar in her tea.'?",
    options: [
      'Birisi çayına ekstra şeker eklemekten kaçınmalı.',
      'Birisi çayına ekstra şeker eklemeyi sevmeli.',
      'Çayındaki ekstra şeker birilerini rahatsız etmeli.',
      'Birisi çayından ekstra şekeri uzaklaştırmalı.',
      'Çayına eklenen ekstra şeker zararlı olmalı.',
    ],
    answerIndex: 0,
    explanation: "should = -meli/-malı (tavsiye), stay away from = ...-den kaçınmak, adding = eklemek (gerund).",
  },
  {
    type: 'translation',
    prompt: "Which of the following is the best English translation of: 'Bir kedinin kuyruğuna dokunmaktan kaçınmalısın.'?",
    options: [
      'You should avoid touching a cat\u2019s tail.',
      'You should avoid to touch a cat tail.',
      'You must touch the cat\u2019s tail carefully.',
      'You should keep away a cat\u2019s tail to touch.',
      'You are advised touching of a cat tail.',
    ],
    answerIndex: 0,
    explanation: "avoid sonrası GERUND gelir (avoid touching). Aitlik: a cat's tail = tail of cat.",
  },
];

export function buildPrompt(sentences: Sentence[], fewShot: string): string {
  const data = sample(sentences, 8)
    .map(
      (s) =>
        `EN: ${s.english}\nTR: ${s.turkish}\nTokens: ${s.tokens
          .map((t) => `${t.text}(${t.role}${t.synonyms.length ? ' = ' + t.synonyms.join('/') : ''})`)
          .join(' | ')}`
    )
    .join('\n---\n');

  return `Sen bir YÖKDİL sınav sorusu yazarısın. Aşağıdaki cümlelerden ve eş anlamlı zincirlerinden 5 şıklı (A-E) YÖKDİL formatında sorular üret.

Cümle verisi:
${data}

${fewShot ? `Referans soru formatı (few-shot):\n${fewShot}\n` : ''}
3 soru tipi üret: 1) Bağlaç/Edat boşluk doldurma, 2) Kelime/Eş anlamlı, 3) İngilizce<->Türkçe çeviri.
Sadece şu JSON nesnesini döndür, başka açıklama yazma:
{"questions":[{"type":"conjunction|synonym|translation","prompt":"soru metni","options":["A","B","C","D","E"],"answerIndex":0,"explanation":"kısa çözüm"}]}`;
}

function toQuestion(raw: unknown): ExamQuestion | null {
  if (!raw || typeof raw !== 'object') return null;
  const q = raw as Partial<ExamQuestion>;
  if (typeof q.prompt !== 'string' || !Array.isArray(q.options) || q.options.length !== 5) return null;
  if (!Number.isInteger(q.answerIndex) || q.answerIndex! < 0 || q.answerIndex! > 4) return null;
  return {
    type: q.type === 'conjunction' || q.type === 'synonym' ? q.type : 'translation',
    prompt: q.prompt,
    options: q.options.map(String),
    answerIndex: q.answerIndex!,
    explanation: typeof q.explanation === 'string' ? q.explanation : '',
  };
}

function parseQuestions(text: string): ExamQuestion[] {
  // Model yanıtı kod bloğu veya açıklama içine sarabilir; ilk ve son JSON ayracı arası alınır.
  const json = text.match(/[[{][\s\S]*[\]}]/)?.[0];
  let rows: unknown = null;
  try {
    const parsed = json ? JSON.parse(json) : null;
    rows = Array.isArray(parsed) ? parsed : parsed?.questions;
  } catch {
    /* aşağıda ele alınır */
  }
  const questions = (Array.isArray(rows) ? rows : [])
    .map(toQuestion)
    .filter((q): q is ExamQuestion => q !== null);
  if (questions.length === 0) throw new Error('AI yanıtı okunamadı');
  return questions;
}

/** Her üretimde farklı cümleler kullanılsın diye rastgele örnek alır. */
function sample<T>(items: T[], count: number): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (pool.length && picked.length < count) {
    picked.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
  }
  return picked;
}

export async function generateQuestions(
  sentences: Sentence[],
  settings: AISettings,
  fewShot: string
): Promise<ExamQuestion[]> {
  const prompt = buildPrompt(sentences, fewShot);

  if (settings.provider === 'gemini' && settings.apiKey) {
    const model = settings.model || DEFAULT_MODELS.gemini;
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API hatası: ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return parseQuestions(text);
  }

  if (settings.provider === 'openai' && settings.apiKey) {
    const model = settings.model || DEFAULT_MODELS.openai;
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API hatası: ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? '';
    return parseQuestions(text);
  }

  throw new Error('API anahtarı yok');
}
