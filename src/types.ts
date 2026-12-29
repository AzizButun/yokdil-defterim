export type TokenRole =
  | 'subject'
  | 'verb'
  | 'modal'
  | 'gerund'
  | 'object'
  | 'conjunction'
  | 'preposition'
  | 'other';

export interface Token {
  text: string;
  role: TokenRole;
  meaning: string;
  synonyms: string[];
  antonyms: string[];
  extra: string;
}

export interface Sentence {
  id: string;
  dayGroup: string;
  english: string;
  turkish: string;
  wordByWord: string;
  tokens: Token[];
  grammarNotes: string[];
  tags: string[];
}

export type Brush = TokenRole | 'eraser';

export const ROLE_LABELS: Record<TokenRole, string> = {
  subject: 'Özne',
  verb: 'Fiil',
  modal: 'Modal',
  gerund: 'Fiilimsi',
  object: 'Nesne',
  conjunction: 'Bağlaç',
  preposition: 'Edat',
  other: 'Diğer',
};

export const ROLES: TokenRole[] = [
  'subject',
  'verb',
  'modal',
  'gerund',
  'object',
  'conjunction',
  'preposition',
];

export const ROLE_STYLES: Record<TokenRole, string> = {
  subject: 'bg-yellow-400/30 text-yellow-200 font-medium border border-yellow-400/70 shadow-[0_0_8px_rgba(250,204,21,0.25)]',
  verb: 'bg-blue-400/30 text-blue-200 font-medium border-b-2 border-blue-400 underline decoration-blue-400 decoration-2 underline-offset-2 shadow-[0_0_8px_rgba(96,165,250,0.25)]',
  modal: 'bg-purple-400/30 text-purple-200 font-medium border border-purple-400/70 shadow-[0_0_8px_rgba(192,132,252,0.25)]',
  gerund: 'bg-emerald-400/30 text-emerald-200 font-medium border border-emerald-400/70 shadow-[0_0_8px_rgba(52,211,153,0.25)]',
  conjunction: 'bg-orange-400/30 text-orange-200 font-medium border border-orange-400/70 shadow-[0_0_8px_rgba(251,146,60,0.25)]',
  preposition: 'bg-pink-400/30 text-pink-200 font-medium border border-pink-400/70 shadow-[0_0_8px_rgba(244,114,182,0.25)]',
  object: 'bg-cyan-400/30 text-cyan-200 font-medium border border-cyan-400/70 shadow-[0_0_8px_rgba(34,211,238,0.25)]',
  other: 'bg-slate-400/25 text-slate-200 font-medium border border-slate-400/60',
};

export const BRUSH_DOT: Record<TokenRole, string> = {
  subject: 'bg-yellow-400',
  verb: 'bg-blue-400',
  modal: 'bg-purple-400',
  gerund: 'bg-emerald-400',
  conjunction: 'bg-orange-400',
  preposition: 'bg-pink-400',
  object: 'bg-cyan-400',
  other: 'bg-slate-400',
};
