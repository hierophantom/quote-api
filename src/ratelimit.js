export function createRateLimiter({ dailyLimit, now = () => Date.now() }) {
  const days = new Map();
  const dayKey = (ts) => new Date(ts).toISOString().slice(0, 10);
  const prune = () => {
    const today = dayKey(now());
    for (const [key, value] of days) {
      if (key !== today) days.delete(key);
    }
  };
  return {
    consume(id) {
      prune();
      const today = dayKey(now());
      const count = days.get(today)?.get(id) || 0;
      if (count >= dailyLimit) return false;
      days.set(today, new Map(days.get(today) || []).set(id, count + 1));
      return true;
    },
  };
}