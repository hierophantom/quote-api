import { CURATED_QUOTES, getCategories } from '../src/quotes.js';

let failed = false;

for (const q of CURATED_QUOTES) {
  for (const field of ['quote', 'author', 'category', 'era', 'lang']) {
    if (!q[field]) {
      console.error(`Missing field "${field}" in: ${JSON.stringify(q)}`);
      failed = true;
    }
  }
}

const cats = getCategories();
const total = cats.reduce((sum, c) => sum + c.count, 0);

console.log(`quotes: ${CURATED_QUOTES.length}`);
console.log(`categories: ${cats.length}`);
console.log(`category counts sum: ${total}`);

if (total !== CURATED_QUOTES.length) {
  console.error('Category counts do not sum to total quotes');
  failed = true;
}

process.exit(failed ? 1 : 0);