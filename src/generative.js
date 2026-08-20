const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models/';

const SAFETY_SETTINGS = [
  { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
  { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
];

function buildPrompt({ category, lang, era, tone, maxLength, bannedAuthors, excludeTopics }) {
  const parts = ['Generate a single short, original inspirational quote. Return ONLY valid JSON with no markdown: {"quote": "...", "author": "...", "category": "...", "era": "..."}.'];
  if (category) parts.push(`Category: ${category}.`);
  if (lang) parts.push(`Language: ${lang}.`);
  if (era) parts.push(`Suggested era: ${era}.`);
  if (tone) parts.push(`Tone: ${tone}.`);
  if (maxLength) parts.push(`Quote must be at most ${maxLength} characters.`);
  if (bannedAuthors?.length) parts.push(`Must NOT be attributed to: ${bannedAuthors.join(', ')}.`);
  if (excludeTopics?.length) parts.push(`Must avoid these topics: ${excludeTopics.join(', ')}.`);
  return parts.join(' ');
}

function parseQuote(text) {
  const cleaned = text.replace(/```(?:json)?/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object in model output');
  const parsed = JSON.parse(cleaned.slice(start, end + 1));
  if (!parsed.quote || !parsed.author) throw new Error('Missing quote or author in model output');
  return {
    quote: String(parsed.quote),
    author: String(parsed.author),
    category: parsed.category ? String(parsed.category) : 'Generative',
    era: parsed.era ? String(parsed.era) : null,
    lang: 'en',
  };
}

export async function generateQuote({ apiKey, model, options }) {
  const res = await fetch(`${GEMINI_URL}${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: buildPrompt(options) }] }],
      generationConfig: { temperature: 1.0, candidateCount: 1 },
      safetySettings: SAFETY_SETTINGS,
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini HTTP ${res.status}: ${body.slice(0, 300)}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Gemini returned no text');
  return parseQuote(text);
}