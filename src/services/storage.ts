import type { Sentence } from '@/types';
import { SEED_SENTENCES } from '@/data/seed';

const SENTENCES_KEY = 'yokdil-defter-sentences-v1';
const API_SETTINGS_KEY = 'yokdil-defter-ai-settings-v1';
const FEW_SHOT_KEY = 'yokdil-defter-few-shot-v1';

export interface AISettings {
  provider: 'gemini' | 'openai';
  apiKey: string;
  model: string;
}

export function loadSentences(): Sentence[] {
  try {
    const raw = localStorage.getItem(SENTENCES_KEY);
    if (!raw) return SEED_SENTENCES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return SEED_SENTENCES;
    return parsed as Sentence[];
  } catch {
    return SEED_SENTENCES;
  }
}

export function saveSentences(sentences: Sentence[]): void {
  localStorage.setItem(SENTENCES_KEY, JSON.stringify(sentences));
}

export function loadAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(API_SETTINGS_KEY);
    if (raw) return { provider: 'gemini', apiKey: '', model: 'gemini-2.0-flash', ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { provider: 'gemini', apiKey: '', model: 'gemini-2.0-flash' };
}

export function saveAISettings(settings: AISettings): void {
  localStorage.setItem(API_SETTINGS_KEY, JSON.stringify(settings));
}

export function loadFewShot(): string {
  return localStorage.getItem(FEW_SHOT_KEY) ?? '';
}

export function saveFewShot(text: string): void {
  localStorage.setItem(FEW_SHOT_KEY, text);
}

export function exportJSON(sentences: Sentence[]): void {
  const blob = new Blob([JSON.stringify(sentences, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `yokdil-defter-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function importJSON(file: File): Promise<Sentence[]> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const arr = Array.isArray(parsed) ? parsed : [parsed];
        const valid = arr.filter(
          (s) => s && typeof s.english === 'string' && typeof s.turkish === 'string'
        );
        if (valid.length === 0) throw new Error('Geçerli cümle bulunamadı');
        resolve(valid as Sentence[]);
      } catch (e) {
        reject(e instanceof Error ? e : new Error('JSON okunamadı'));
      }
    };
    reader.onerror = () => reject(new Error('Dosya okunamadı'));
    reader.readAsText(file);
  });
}
