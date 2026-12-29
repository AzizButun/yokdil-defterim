import { useCallback, useEffect, useRef, useState } from 'react';
import type { Sentence } from '@/types';
import { mergeSentences, sameContent, snapshot } from '@/services/sentences';
import { cloudEnabled, loadLocal, onLocalChange, readCloud, saveLocal, writeCloud } from '@/services/storage';
import type { LocalData } from '@/services/storage';

export type SyncStatus = 'local' | 'loading' | 'saving' | 'synced' | 'offline' | 'error';

const RETRY_MS = 15000;
const MAX_CONFLICTS = 5;

/**
 * Cümlelerin tek kaynağı. Her değişiklik anında localStorage'a yazılır, ardından bulutla eşitlenir.
 * Buluta yalnızca başarılı bir okuma ve birleştirmeden sonra yazılır; bu yüzden bağlantı hatası
 * veya eski bir sekme buluttaki veriyi ezemez.
 */
export function useSentences() {
  const [initial] = useState(loadLocal);
  const data = useRef<LocalData>(initial);
  const [sentences, setSentences] = useState(initial.sentences);
  const [status, setStatus] = useState<SyncStatus>(cloudEnabled ? 'loading' : 'local');
  /** Bulut bu oturumda en az bir kez başarıyla okundu mu? */
  const cloudLoaded = useRef(false);
  const [localSaveFailed, setLocalSaveFailed] = useState(false);
  const running = useRef(false);
  const rerun = useRef(false);
  const retryTimer = useRef<number>();

  const commit = useCallback((next: LocalData) => {
    data.current = next;
    setSentences(next.sentences);
    setLocalSaveFailed(!saveLocal(next));
  }, []);

  const sync = useCallback(async () => {
    if (!cloudEnabled) return;
    if (running.current) {
      rerun.current = true;
      return;
    }
    running.current = true;
    window.clearTimeout(retryTimer.current);
    try {
      let conflicts = 0;
      do {
        rerun.current = false;
        const { sentences: before, synced } = data.current;
        const dirty = !synced || !sameContent(snapshot(before), synced);
        if (!cloudLoaded.current) setStatus('loading');
        else if (dirty) setStatus('saving');

        const cloud = await readCloud();
        cloudLoaded.current = true;

        // Okuma sürerken yapılan düzenlemeler de dahil olsun diye güncel veri şimdi alınır.
        const local = data.current;
        const remoteState = snapshot(cloud?.sentences ?? []);
        let merged = local.sentences;
        if (cloud?.sentences) {
          const candidate = mergeSentences(local.synced, local.sentences, cloud.sentences);
          if (!sameContent(snapshot(candidate), snapshot(local.sentences))) merged = candidate;
          commit({ sentences: merged, synced: remoteState });
        }

        const mergedState = snapshot(merged);
        if (!cloud?.sentences || !sameContent(mergedState, remoteState)) {
          setStatus('saving');
          if (await writeCloud(merged, cloud)) {
            commit({ sentences: data.current.sentences, synced: mergedState });
          } else {
            if (++conflicts >= MAX_CONFLICTS) throw new Error('Buluta yazılamadı: kayıt güncellenemiyor');
            rerun.current = true;
          }
        }
      } while (rerun.current);
      setStatus('synced');
    } catch (err) {
      console.error(err);
      setStatus(!navigator.onLine || /fetch|network|abort|load failed/i.test(String(err)) ? 'offline' : 'error');
      retryTimer.current = window.setTimeout(() => void sync(), RETRY_MS);
    } finally {
      running.current = false;
    }
  }, [commit]);

  const update = useCallback(
    (change: (current: Sentence[]) => Sentence[]) => {
      const next = change(data.current.sentences);
      if (next === data.current.sentences) return;
      commit({ ...data.current, sentences: next });
      void sync();
    },
    [commit, sync]
  );

  useEffect(() => {
    void sync();
    const onOnline = () => void sync();
    const onOffline = () => cloudEnabled && setStatus('offline');
    const onVisible = () => document.visibilityState === 'visible' && void sync();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisible);
    const stopListening = onLocalChange(() => {
      data.current = loadLocal();
      setSentences(data.current.sentences);
    });
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisible);
      stopListening();
      window.clearTimeout(retryTimer.current);
    };
  }, [sync]);

  return { sentences, update, status, localSaveFailed, retrySync: sync };
}
