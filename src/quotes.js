import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_PATH = path.join(__dirname, '..', 'data', 'quotes.json');

export const CURATED_QUOTES = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));

export function getCategories(lang) {
  const map = new Map();
  for (const q of CURATED_QUOTES) {
    if (lang && q.lang !== lang) continue;
    const entry = map.get(q.category) || { name: q.category, langs: new Set(), count: 0 };
    entry.langs.add(q.lang);
    entry.count += 1;
    map.set(q.category, entry);
  }
  return [...map.values()].map((e) => ({
    name: e.name,
    langs: [...e.langs].sort(),
    count: e.count,
  }));
}

export function pickRandom({ category, lang, bannedAuthors, maxLength, excludeTopics } = {}) {
  const banned = new Set((bannedAuthors || []).map((a) => a.toLowerCase()));
  const excluded = (excludeTopics || []).map((t) => t.toLowerCase());
  const pool = CURATED_QUOTES.filter((q) => {
    if (category && q.category !== category) return false;
    if (lang && q.lang !== lang) return false;
    if (banned.size && banned.has(q.author.toLowerCase())) return false;
    if (maxLength && q.quote.length > maxLength) return false;
    if (excluded.length && excluded.some((t) => `${q.quote} ${q.category}`.toLowerCase().includes(t))) return false;
    return true;
  });
  if (pool.length === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}