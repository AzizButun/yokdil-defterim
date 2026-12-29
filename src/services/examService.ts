import type { Sentence } from '@/types';
import type { AISettings } from '@/services/storage';

export interface ExamQuestion {
  type: 'conjunction' | 'synonym' | 'translation';
  prompt: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export const MOCK_QUESTIONS: ExamQuestion[] = [
  {
    type: 'conjunction',
    prompt: 'Listening to music in my room ______ I am alone makes me feel relaxed.\n\nBoşluğa gelmesi gereken sözcük hangisidir?',
    options: ['although', 'when', 'despite', 'so that', 'in case'],
    answerIndex: 1,
    explanation: "when bağlaçı '-dığında / -iken' anlamıyla tam cümleyi bağlar (SV): 'yalnızken müzik dinlemek...'",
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
  const data = sentences
    .slice(0, 8)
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
Sadece şu JSON dizisini döndür, başka açıklama yazma:
[{"type":"conjunction|synonym|translation","prompt":"soru metni","options":["A","B","C","D","E"],"answerIndex":0,"explanation":"kısa çözüm"}]`;
}

function extractJson(text: string): ExamQuestion[] | null {
  const match = text.match(/\[[\s\S]*\]/);
  if (!match) return null;
  try {
    const arr = JSON.parse(match[0]);
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const valid = arr.filter(
      (q) =>
        q &&
        typeof q.prompt === 'string' &&
        Array.isArray(q.options) &&
        q.options.length === 5 &&
        typeof q.answerIndex === 'number' &&
        q.answerIndex >= 0 &&
        q.answerIndex < 5
    );
    return valid.length ? (valid as ExamQuestion[]) : null;
  } catch {
    return null;
  }
}

export async function generateQuestions(
  sentences: Sentence[],
  settings: AISettings,
  fewShot: string
): Promise<ExamQuestion[]> {
  const prompt = buildPrompt(sentences, fewShot);

  if (settings.provider === 'gemini' && settings.apiKey) {
    const model = settings.model || 'gemini-2.0-flash';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(settings.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, responseMimeType: 'application/json' },
        }),
      }
    );
    if (!res.ok) throw new Error(`Gemini API hatası: ${res.status}`);
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = extractJson(text);
    if (parsed) return parsed;
    throw new Error('AI yanıtı okunamadı, mock sorular gösteriliyor.');
  }

  if (settings.provider === 'openai' && settings.apiKey) {
    const model = settings.model || 'gpt-4o-mini';
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.7,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API hatası: ${res.status}`);
    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content ?? '';
    const parsed = extractJson(text);
    if (parsed) return parsed;
    throw new Error('AI yanıtı okunamadı, mock sorular gösteriliyor.');
  }

  throw new Error('API anahtarı yok');
}
