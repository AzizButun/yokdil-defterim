import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Sentence } from '@/types';
import { SEED_SENTENCES } from '@/data/seed';
import { normalizeStored, parseImport, snapshot } from '@/services/sentences';
import type { Snapshot } from '@/services/sentences';

const SENTENCES_KEY = 'yokdil-defter-sentences-v1';
const SNAPSHOT_KEY = 'yokdil-defter-synced-v1';
const API_SETTINGS_KEY = 'yokdil-defter-ai-settings-v1';
const FEW_SHOT_KEY = 'yokdil-defter-few-shot-v1';

const TABLE = 'yokdil_data';
const CLOUD_ROW_ID = 'main';
const REQUEST_TIMEOUT_MS = 15000;

/** Ortam değişkenleri eksik veya hatalıysa null döner; uygulama yalnızca localStorage ile çalışır. */
function createSupabase(): SupabaseClient | null {
  const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const key = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url && !key) return null;
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) throw new Error('URL http(s) ile başlamalı');
    if (!key) throw new Error('VITE_SUPABASE_ANON_KEY boş');
    return createClient(parsed.origin, key, { auth: { persistSession: false } });
  } catch (err) {
    console.error('Supabase ayarı geçersiz, veriler yalnızca bu cihazda saklanacak:', err);
    return null;
  }
}

const supabase = createSupabase();
export const cloudEnabled = supabase !== null;

export interface AISettings {
  provider: 'gemini' | 'openai';
  apiKey: string;
  /** Boşsa sağlayıcının varsayılan modeli kullanılır. */
  model: string;
}

const DEFAULT_AI_SETTINGS: AISettings = { provider: 'gemini', apiKey: '', model: '' };

function readLocal(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string): boolean {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (err) {
    console.error('localStorage yazma hatası:', err);
    return false;
  }
}

function parseJSON(raw: string | null): unknown {
  try {
    return raw === null ? null : JSON.parse(raw);
  } catch {
    return null;
  }
}

export interface LocalData {
  sentences: Sentence[];
  /** Bulutla en son eşitlenen durum; bilinmiyorsa null. */
  synced: Snapshot | null;
}

export function loadLocal(): LocalData {
  const stored = parseJSON(readLocal(SENTENCES_KEY));
  if (!Array.isArray(stored)) {
    // İlk açılış: örnekler kullanıcı değişikliği sayılmaz, buluttaki veri önceliklidir.
    return { sentences: SEED_SENTENCES, synced: snapshot(SEED_SENTENCES) };
  }
  return {
    sentences: normalizeStored(stored),
    synced: parseJSON(readLocal(SNAPSHOT_KEY)) as Snapshot | null,
  };
}

export function saveLocal({ sentences, synced }: LocalData): boolean {
  const saved = writeLocal(SENTENCES_KEY, JSON.stringify(sentences));
  if (saved && synced) writeLocal(SNAPSHOT_KEY, JSON.stringify(synced));
  return saved;
}

/** Diğer sekmelerde yapılan yerel değişiklikleri bildirir. */
export function onLocalChange(callback: () => void): () => void {
  const listener = (e: StorageEvent) => {
    if (e.key === SENTENCES_KEY || e.key === SNAPSHOT_KEY) callback();
  };
  window.addEventListener('storage', listener);
  return () => window.removeEventListener('storage', listener);
}

async function withTimeout<T>(run: (signal: AbortSignal) => PromiseLike<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await run(controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export interface CloudData {
  /** Kayıt var ama içeriği hiç yazılmamışsa null. */
  sentences: Sentence[] | null;
  updatedAt: string | null;
}

/** Bulut kaydını okur. Kayıt hiç yoksa null döner; okunamazsa hata fırlatır. */
export async function readCloud(): Promise<CloudData | null> {
  if (!supabase) throw new Error('Supabase yapılandırılmamış');
  const { data, error } = await withTimeout((signal) =>
    supabase.from(TABLE).select('content, updated_at').eq('id', CLOUD_ROW_ID).abortSignal(signal).maybeSingle()
  );
  if (error) throw new Error(`Supabase okuma hatası: ${error.message}`);
  if (!data) return null;
  if (data.content !== null && !Array.isArray(data.content)) {
    throw new Error('Supabase kaydı beklenen biçimde değil');
  }
  return { sentences: data.content && normalizeStored(data.content), updatedAt: data.updated_at ?? null };
}

/**
 * Bulut kaydını yazar. Kayıt `previous` okunduktan sonra başka bir cihazda değiştiyse
 * hiçbir şey yazmadan false döner; çağıran yeniden okuyup birleştirmelidir.
 */
export async function writeCloud(sentences: Sentence[], previous: CloudData | null): Promise<boolean> {
  if (!supabase) throw new Error('Supabase yapılandırılmamış');
  const row = { content: sentences, updated_at: new Date().toISOString() };
  const table = supabase.from(TABLE);

  if (!previous) {
    const { error } = await withTimeout((signal) =>
      table.insert({ id: CLOUD_ROW_ID, ...row }).abortSignal(signal)
    );
    if (error?.code === '23505') return false; // başka bir cihaz kaydı az önce oluşturdu
    if (error) throw new Error(`Supabase kaydetme hatası: ${error.message}`);
    return true;
  }

  const { data, error } = await withTimeout((signal) => {
    const update = table.update(row).eq('id', CLOUD_ROW_ID);
    const guarded = previous.updatedAt
      ? update.eq('updated_at', previous.updatedAt)
      : update.is('updated_at', null);
    return guarded.select('id').abortSignal(signal);
  });
  if (error) throw new Error(`Supabase kaydetme hatası: ${error.message}`);
  return data.length > 0;
}

export function loadAISettings(): AISettings {
  try {
    const raw = readLocal(API_SETTINGS_KEY);
    if (raw) return { ...DEFAULT_AI_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_AI_SETTINGS;
}

export function saveAISettings(settings: AISettings): void {
  writeLocal(API_SETTINGS_KEY, JSON.stringify(settings));
}

export function loadFewShot(): string {
  return readLocal(FEW_SHOT_KEY) ?? '';
}

export function saveFewShot(text: string): void {
  writeLocal(FEW_SHOT_KEY, text);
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

export async function importJSON(file: File): Promise<{ sentences: Sentence[]; invalid: number }> {
  let text: string;
  try {
    text = await file.text();
  } catch {
    throw new Error('Dosya okunamadı');
  }
  return parseImport(text);
}
