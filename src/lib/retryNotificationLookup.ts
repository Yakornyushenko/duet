/** A newly announced record may not be readable on the first cold-start request. */
export async function retryNotificationLookup<T>(
  load: () => Promise<T | null>,
  signal: AbortSignal,
  attempts = 4,
  delayMs = 400,
): Promise<T | null> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    if (signal.aborted) return null;
    try {
      const item = await load();
      if (item || attempt === attempts - 1) return item;
    } catch (error) {
      if (signal.aborted) return null;
      if (attempt === attempts - 1) throw error;
    }
    await new Promise<void>((resolve) => {
      const timeout = setTimeout(done, delayMs * (attempt + 1));
      function done() {
        clearTimeout(timeout);
        signal.removeEventListener('abort', done);
        resolve();
      }
      signal.addEventListener('abort', done, { once: true });
      if (signal.aborted) done();
    });
  }
  return null;
}
