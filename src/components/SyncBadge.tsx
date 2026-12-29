import { AlertTriangle, Check, CloudOff, HardDrive, Loader2 } from 'lucide-react';
import type { SyncStatus } from '@/hooks/useSentences';

const VIEW: Record<SyncStatus, { label: string; hint: string; icon: typeof Check; className: string }> = {
  local: {
    label: 'Yerel',
    hint: 'Bulut bağlantısı ayarlı değil; veriler yalnızca bu cihazda saklanıyor.',
    icon: HardDrive,
    className: 'text-slate-400',
  },
  loading: { label: 'Bağlanıyor...', hint: 'Buluttaki defter okunuyor.', icon: Loader2, className: 'text-sky-300' },
  saving: { label: 'Kaydediliyor...', hint: 'Değişiklikler buluta yazılıyor.', icon: Loader2, className: 'text-sky-300' },
  synced: { label: 'Senkronize', hint: 'Tüm değişiklikler bulutta. Yenilemek için dokun.', icon: Check, className: 'text-emerald-300' },
  offline: {
    label: 'Çevrimdışı',
    hint: 'Değişiklikler bu cihazda saklandı; bağlantı gelince buluta yazılacak. Şimdi denemek için dokun.',
    icon: CloudOff,
    className: 'text-amber-300',
  },
  error: {
    label: 'Bulut hatası',
    hint: 'Buluta yazılamadı; değişiklikler bu cihazda duruyor. Yeniden denemek için dokun.',
    icon: AlertTriangle,
    className: 'text-red-300',
  },
};

export default function SyncBadge({ status, onRetry }: { status: SyncStatus; onRetry: () => void }) {
  const { label, hint, icon: Icon, className } = VIEW[status];
  const busy = status === 'loading' || status === 'saving';
  return (
    <button
      type="button"
      onClick={onRetry}
      disabled={busy || status === 'local'}
      title={hint}
      className={`inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-full bg-slate-800 px-2.5 text-[11px] font-medium ${className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} aria-hidden />
      <span role="status">{label}</span>
    </button>
  );
}
