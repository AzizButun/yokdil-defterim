import { createClient } from '@supabase/supabase-js';
import type { Sentence } from '@/types';
import { SEED_SENTENCES } from '@/data/seed';

const SENTENCES_KEY = 'yokdil-defter-sentences-v1';
const API_SETTINGS_KEY = 'yokdil-defter-ai-settings-v1';
const FEW_SHOT_KEY = 'yokdil-defter-few-shot-v1';

// Supabase bağlantısı
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;
const CLOUD_ROW_ID = 'main';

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

export async function loadSentencesFromCloud(): Promise<Sentence[] | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('yokdil_data')
      .select('content')
      .eq('id', CLOUD_ROW_ID)
      .maybeSingle();

    if (error) {
      console.error('Supabase okuma hatası:', error.message);
      return null;
    }

    if (data?.content && Array.isArray(data.content) && data.content.length > 0) {
      localStorage.setItem(SENTENCES_KEY, JSON.stringify(data.content));
      return data.content as Sentence[];
    }
    return null;
  } catch (err) {
    console.error('Supabase bağlantı hatası:', err);
    return null;
  }
}

export function saveSentences(sentences: Sentence[]): void {
  localStorage.setItem(SENTENCES_KEY, JSON.stringify(sentences));

  if (supabase) {
    void supabase
      .from('yokdil_data')
      .upsert({
        id: CLOUD_ROW_ID,
        content: sentences,
        updated_at: new Date().toISOString(),
      })
      .then(({ error }) => {
        if (error) console.error('Supabase kaydetme hatası:', error.message);
      });
  }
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