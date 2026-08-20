import 'dotenv/config';
import { createApp } from './app.js';

const port = Number(process.env.PORT) || 8787;
const app = createApp({
  apiKey: process.env.API_KEY || '',
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.6-flash',
  generativeDailyLimit: Number(process.env.GENERATIVE_DAILY_LIMIT) || 50,
  allowedOrigins: process.env.ALLOWED_ORIGINS === '*' ? '*' : (process.env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean),
});

app.listen(port, () => {
  console.log(`quotes-api listening on http://localhost:${port}`);
});