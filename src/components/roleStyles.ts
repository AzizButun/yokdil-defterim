import type { TokenRole } from '@/types';
import { ROLE_STYLES } from '@/types';

export function roleBadgeClass(role: TokenRole, state?: 'correct' | 'wrong' | null): string {
  if (state === 'correct') return 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/60';
  if (state === 'wrong') return 'bg-red-500/25 text-red-200 border border-red-400/60';
  return ROLE_STYLES[role];
}
