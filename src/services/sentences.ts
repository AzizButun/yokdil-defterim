// Cümle verisi üzerinde saf işlemler: doğrulama, içe aktarma ve birleştirme.
// scripts/veri-kontrol.mjs bu dosyayı Node ile doğrudan çalıştırdığı için import'lar göreli ve uzantılıdır.
import type { Sentence, Token, TokenRole } from '../types.ts';
import { ROLES, ROLE_LABELS } from '../types.ts';

/** Kayıt kimliği -> içerik özeti. Bulutla en son eşitlenen durumu saklar. */
export type Snapshot = Record<string, string>;

/** Büyük/küçük harf ve Türkçe I/İ farkını yok sayan arama metni. */
export function fold(text: string): string {
  return text.toLowerCase().replace(/\u0307/g, '').replace(/ı/g, 'i');
}

function hash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

export function newId(): string {
  return `s-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const str = (v: unknown): string =>
  typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '';

function list(v: unknown, separator: RegExp): string[] {
  const items = Array.isArray(v) ? v : typeof v === 'string' ? v.split(separator) : [];
  return Array.from(new Set(items.map(str).filter(Boolean)));
}

function normalizeRole(v: unknown): TokenRole {
  const wanted = fold(str(v));
  return ROLES.find((r) => r === wanted || fold(ROLE_LABELS[r]) === wanted) ?? 'other';
}

function normalizeToken(raw: unknown): Token | null {
  const t = (typeof raw === 'string' ? { text: raw } : raw ?? {}) as Record<string, unknown>;
  const text = str(t.text);
  if (!text) return null;
  return {
    text,
    role: normalizeRole(t.role),
    meaning: str(t.meaning),
    synonyms: list(t.synonyms, /,/),
    antonyms: list(t.antonyms, /,/),
    extra: str(t.extra),
  };
}

export function normalizeTags(v: unknown): string[] {
  const tags = list(v, /[\s,]+/)
    .map((t) => t.replace(/^#+/, '').trim().replace(/[\s,]+/g, '-'))
    .filter(Boolean)
    .map((t) => `#${t}`);
  return Array.from(new Set(tags));
}

/** Eksik alanları güvenli varsayılanlarla doldurur; english veya turkish yoksa null döner. */
export function normalizeSentence(raw: unknown): Sentence | null {
  if (!raw || typeof raw !== 'object') return null;
  const s = raw as Record<string, unknown>;
  const english = str(s.english);
  const turkish = str(s.turkish);
  if (!english || !turkish) return null;
  return {
    id: str(s.id) || `s-${hash(`${english}|${turkish}`)}`,
    dayGroup: str(s.dayGroup) || 'Diğer',
    english,
    turkish,
    wordByWord: str(s.wordByWord),
    tokens: (Array.isArray(s.tokens) ? s.tokens : [])
      .map(normalizeToken)
      .filter((t): t is Token => t !== null),
    grammarNotes: list(s.grammarNotes, /\n/),
    tags: normalizeTags(s.tags),
  };
}

/** Kayıtlı veriyi (localStorage / Supabase) güvenle okur; aynı kimlik tekrar ederse yeniden adlandırır. */
export function normalizeStored(rows: unknown[]): Sentence[] {
  const ids = new Set<string>();
  const result: Sentence[] = [];
  for (const row of rows) {
    const s = normalizeSentence(row);
    if (!s) continue;
    s.id = uniqueId(s, ids);
    ids.add(s.id);
    result.push(s);
  }
  return result;
}

function uniqueId(s: Sentence, taken: Set<string>): string {
  if (!taken.has(s.id)) return s.id;
  const base = `s-${hash(fingerprint(s))}`;
  let id = base;
  for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
  return id;
}

/** İçeriğin alan sırasından bağımsız özeti (Postgres jsonb anahtar sırasını değiştirir). */
export function fingerprint(s: Sentence): string {
  return hash(
    JSON.stringify([
      s.dayGroup,
      s.english,
      s.turkish,
      s.wordByWord,
      s.tokens.map((t) => [t.text, t.role, t.meaning, t.synonyms, t.antonyms, t.extra]),
      s.grammarNotes,
      s.tags,
    ])
  );
}

export function snapshot(sentences: Sentence[]): Snapshot {
  return Object.fromEntries(sentences.map((s) => [s.id, fingerprint(s)]));
}

export function sameContent(a: Snapshot, b: Snapshot): boolean {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => a[k] === b[k]);
}

/**
 * Üç yönlü birleştirme: `base` son eşitlenen durumdur; bu cihazdaki ve buluttaki değişiklikler
 * ona göre ayırt edilir. Aynı cümle iki yerde de değiştiyse bu cihazdaki sürüm kazanır.
 * `base` bilinmiyorsa hiçbir kayıt silinmez ve ortak kayıtlarda bulut sürümü kullanılır.
 */
export function mergeSentences(base: Snapshot | null, local: Sentence[], remote: Sentence[]): Sentence[] {
  const localById = new Map(local.map((s) => [s.id, s]));
  const remoteIds = new Set(remote.map((s) => s.id));
  const unchanged = (s: Sentence) => base?.[s.id] === fingerprint(s);

  const merged: Sentence[] = [];
  for (const r of remote) {
    const l = localById.get(r.id);
    if (l) merged.push(!base || unchanged(l) ? r : l);
    else if (!unchanged(r)) merged.push(r); // bulutta yeni veya düzenlenmiş
  }
  for (const l of local) {
    if (!remoteIds.has(l.id) && !unchanged(l)) merged.push(l); // bu cihazda yeni veya düzenlenmiş
  }
  return merged;
}

export interface ImportSummary {
  added: number;
  duplicates: number;
  invalid: number;
}

const sentenceKey = (s: Sentence) => fold(s.english).replace(/\s+/g, ' ');

/** İçe aktarılanları ekler. Mevcut cümleler asla değişmez; defterde olan İngilizce cümle atlanır. */
export function addImported(
  existing: Sentence[],
  imported: Sentence[]
): { sentences: Sentence[]; added: number; duplicates: number } {
  const ids = new Set(existing.map((s) => s.id));
  const texts = new Set(existing.map(sentenceKey));
  const fresh: Sentence[] = [];
  for (const s of imported) {
    const key = sentenceKey(s);
    if (texts.has(key)) continue;
    const id = uniqueId(s, ids);
    texts.add(key);
    ids.add(id);
    fresh.push({ ...s, id });
  }
  return {
    sentences: fresh.length ? [...existing, ...fresh] : existing,
    added: fresh.length,
    duplicates: imported.length - fresh.length,
  };
}

/** JSON metnini çözer. Dizi, tek kayıt veya { "sentences": [...] } kabul edilir. */
export function parseImport(text: string): { sentences: Sentence[]; invalid: number } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Dosya geçerli bir JSON değil');
  }
  const wrapped = (parsed as { sentences?: unknown } | null)?.sentences;
  const rows = Array.isArray(parsed) ? parsed : Array.isArray(wrapped) ? wrapped : [parsed];
  const sentences = rows.map(normalizeSentence).filter((s): s is Sentence => s !== null);
  if (sentences.length === 0) {
    throw new Error('Geçerli cümle bulunamadı (english ve turkish alanları zorunlu)');
  }
  return { sentences, invalid: rows.length - sentences.length };
}

export interface Segment {
  text: string;
  /** Öge sırası; öge olmayan ara metinlerde null. */
  token: number | null;
}

/** Cümleyi ögelere ve aradaki işaretlenmemiş metne böler; bir öge sırayla bulunamazsa null döner. */
export function segmentSentence(s: Sentence): Segment[] | null {
  const haystack = s.english.toLowerCase();
  const segments: Segment[] = [];
  let pos = 0;
  for (let i = 0; i < s.tokens.length; i++) {
    const needle = s.tokens[i].text.toLowerCase();
    let at = haystack.indexOf(needle, pos);
    const isWord = (c: string | undefined) => c !== undefined && /[a-z0-9]/.test(c);
    while (at >= 0 && (isWord(haystack[at - 1]) || isWord(haystack[at + needle.length]))) {
      at = haystack.indexOf(needle, at + 1);
    }
    if (at < 0) return null;
    if (at > pos) segments.push({ text: s.english.slice(pos, at), token: null });
    segments.push({ text: s.tokens[i].text, token: i });
    pos = at + needle.length;
  }
  if (pos < s.english.length) segments.push({ text: s.english.slice(pos), token: null });
  return segments;
}
