const TTL_MS = 24 * 60 * 60 * 1000;

export function createCache() {
  const store = new Map();
  return {
    get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expires) {
        store.delete(key);
        return null;
      }
      return entry.value;
    },
    set(key, value) {
      store.set(key, { value, expires: Date.now() + TTL_MS });
    },
    size() {
      return store.size;
    },
  };
}