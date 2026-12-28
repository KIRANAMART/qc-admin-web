const KEY = 'qc-pricing-store';

/** The store opened last on this device. Private windows may refuse the storage. */
export function rememberedStore(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function rememberStore(code: string) {
  try {
    window.localStorage.setItem(KEY, code);
  } catch {
    // Then the first store opens next time.
  }
}
