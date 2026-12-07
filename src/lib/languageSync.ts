import type { AppLanguage } from '@/context/LocaleContext';

/** Serializes writes; only the latest requested language remains pending after a failure. */
export function createLanguageSync(
  send: (language: AppLanguage) => Promise<void>,
  onError: (error: unknown) => void,
  retryAfterMs = 15_000,
) {
  let desired: AppLanguage | null = null;
  let sending = false;
  let disposed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function scheduleRetry() {
    if (disposed || timer) return;
    timer = setTimeout(() => { timer = undefined; retry(); }, retryAfterMs);
  }

  async function flush() {
    if (sending || disposed || !desired) return;
    sending = true;
    try {
      while (!disposed && desired) {
        const next: AppLanguage = desired;
        try {
          await send(next);
          if (desired === next) desired = null;
        } catch (error) {
          onError(error);
          scheduleRetry();
          return;
        }
      }
    } finally {
      sending = false;
    }
  }

  function retry() {
    if (timer) { clearTimeout(timer); timer = undefined; }
    void flush();
  }

  return {
    request(language: AppLanguage) { desired = language; retry(); },
    retry,
    get pending() { return desired; },
    dispose() { disposed = true; if (timer) clearTimeout(timer); timer = undefined; },
  };
}
