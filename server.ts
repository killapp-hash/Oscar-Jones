import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const SUPPORTED_TARGET_LANGUAGES: Record<string, string> = {
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  zh: 'Simplified Chinese',
  ja: 'Japanese',
  ko: 'Korean',
  nb: 'Norwegian Bokmål',
  da: 'Danish',
  fi: 'Finnish',
  mi: 'Te Reo Māori',
  sm: 'Samoan (Gagana Sāmoa)',
  to: 'Tongan (Lea Faka-Tonga)',
};

const MAX_CACHE_ENTRIES = 500;
const translationCache = new Map<string, unknown>();

function getCached(key: string): unknown | undefined {
  if (!translationCache.has(key)) return undefined;
  const val = translationCache.get(key);
  translationCache.delete(key);
  translationCache.set(key, val);
  return val;
}

function setCached(key: string, value: unknown): void {
  if (translationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = translationCache.keys().next().value;
    if (oldestKey !== undefined) {
      translationCache.delete(oldestKey);
    }
  }
  translationCache.set(key, value);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function extractStatusCode(err: unknown): number {
  if (err && typeof err === 'object') {
    const status = (err as { status?: unknown; code?: unknown }).status;
    if (typeof status === 'number') return status;
    const code = (err as { code?: unknown }).code;
    if (typeof code === 'number') return code;
  }
  return 500;
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      const status = extractStatusCode(err);
      const retryable = status === 429 || status === 502 || status === 503 || status === 504;
      if (!retryable || attempt >= maxRetries) {
        throw err;
      }
      const delayMs = 600 * 2 ** attempt;
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}

interface ChapterPayload {
  title: string;
  location: string;
  pullQuote: string;
  paragraphs: string[];
  marginNotes: { label: string; text: string }[];
}

interface DirectoryEntry {
  number: number;
  title: string;
  summary: string;
  location: string;
}

function isValidString(val: unknown, maxLen: number): val is string {
  return typeof val === 'string' && val.length <= maxLen;
}

function validateChapterPayload(payload: unknown): ChapterPayload | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  if (!isValidString(p.title, 300)) return null;
  if (!isValidString(p.location, 300)) return null;
  if (!isValidString(p.pullQuote, 800)) return null;
  if (!Array.isArray(p.paragraphs) || p.paragraphs.length === 0 || p.paragraphs.length > 60) {
    return null;
  }
  for (const para of p.paragraphs) {
    if (!isValidString(para, 4000)) return null;
  }
  if (!Array.isArray(p.marginNotes) || p.marginNotes.length > 12) return null;
  const notes: { label: string; text: string }[] = [];
  for (const note of p.marginNotes) {
    if (!note || typeof note !== 'object') return null;
    const n = note as Record<string, unknown>;
    if (!isValidString(n.label, 200) || !isValidString(n.text, 1000)) return null;
    notes.push({ label: n.label, text: n.text });
  }
  return {
    title: p.title,
    location: p.location,
    pullQuote: p.pullQuote,
    paragraphs: p.paragraphs as string[],
    marginNotes: notes,
  };
}

function validateDirectoryPayload(payload: unknown): DirectoryEntry[] | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as Record<string, unknown>;
  if (!Array.isArray(p.entries) || p.entries.length === 0 || p.entries.length > 30) return null;
  const entries: DirectoryEntry[] = [];
  for (const item of p.entries) {
    if (!item || typeof item !== 'object') return null;
    const e = item as Record<string, unknown>;
    if (typeof e.number !== 'number' || !Number.isInteger(e.number) || e.number < 1 || e.number > 200) {
      return null;
    }
    if (!isValidString(e.title, 300) || !isValidString(e.summary, 1000) || !isValidString(e.location, 300)) {
      return null;
    }
    entries.push({
      number: e.number,
      title: e.title,
      summary: e.summary,
      location: e.location,
    });
  }
  return entries;
}

const TRANSLATION_SYSTEM_PROMPT = `You are a literary translator translating the children's/young-adult fantasy novel series "Oscar Jones" from English into the requested target language.
Guidelines:
- Translate naturally, warmly, and faithfully for young readers while keeping the original humour and tone.
- Preserve proper names of characters and places accurately (e.g., Oscar, Danny, Mr Jones, Mrs Jones, Ellery, Broadway, Honsonby, Auckland, Moonspire, Copperville, Nightbramble, Wikkidary, Ander's Books, Terracoat, Basilic, The Grange Cafe, Horizon by SkyCity, Inspector Bramwell, Sergeant Briggs, Constable Finch, Barnaby, McLaren).
- Keep currency symbols like "$60" or "|5" / "|65" / "|495" intact exactly as written.
- Preserve the exact number of items in every array ("paragraphs", "marginNotes", "entries") in the exact same order.
- Return valid JSON matching the requested schema only.`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.post('/api/translate', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const kind = body?.kind;
      const targetLanguage = body?.targetLanguage;

      if (typeof targetLanguage !== 'string' || !SUPPORTED_TARGET_LANGUAGES[targetLanguage]) {
        res.status(400).json({ error: 'Unsupported target language.' });
        return;
      }

      if (kind !== 'chapter' && kind !== 'directory') {
        res.status(400).json({ error: 'Invalid translation request kind.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Translation service is not configured yet. Please check Settings > Secrets.',
        });
        return;
      }

      const langName = SUPPORTED_TARGET_LANGUAGES[targetLanguage];

      if (kind === 'chapter') {
        const chapter = validateChapterPayload(body.payload);
        if (!chapter) {
          res.status(400).json({ error: 'Invalid chapter payload.' });
          return;
        }

        const cacheKey = crypto
          .createHash('sha256')
          .update(`ch:${targetLanguage}:${JSON.stringify(chapter)}`)
          .digest('hex');

        const cached = getCached(cacheKey);
        if (cached) {
          res.json({ translation: cached, cached: true });
          return;
        }

        const interaction = await callWithRetry(() =>
          ai.interactions.create({
            model: 'gemini-helium',
            store: false,
            system_instruction: TRANSLATION_SYSTEM_PROMPT,
            generation_config: { thinking_level: 'low' },
            input: `Translate the following JSON chapter object into ${langName}:\n\n${JSON.stringify(chapter)}`,
            response_format: {
              type: 'text',
              mime_type: 'application/json',
              schema: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  location: { type: 'string' },
                  pullQuote: { type: 'string' },
                  paragraphs: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                  marginNotes: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        label: { type: 'string' },
                        text: { type: 'string' },
                      },
                      required: ['label', 'text'],
                    },
                  },
                },
                required: ['title', 'location', 'pullQuote', 'paragraphs', 'marginNotes'],
              },
            },
          }),
        );

        const raw = interaction.output_text?.trim();
        if (!raw) {
          res.status(502).json({ error: 'Translation returned an empty response.' });
          return;
        }

        const parsed = JSON.parse(raw) as ChapterPayload;
        if (!Array.isArray(parsed.paragraphs) || parsed.paragraphs.length === 0) {
          res.status(502).json({ error: 'Translation format was incomplete.' });
          return;
        }

        setCached(cacheKey, parsed);
        res.json({ translation: parsed, cached: false });
        return;
      }

      const entries = validateDirectoryPayload(body.payload);
      if (!entries) {
        res.status(400).json({ error: 'Invalid directory payload.' });
        return;
      }

      const cacheKey = crypto
        .createHash('sha256')
        .update(`dir:${targetLanguage}:${JSON.stringify(entries)}`)
        .digest('hex');

      const cached = getCached(cacheKey);
      if (cached) {
        res.json({ translation: cached, cached: true });
        return;
      }

      const interaction = await callWithRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          store: false,
          system_instruction: TRANSLATION_SYSTEM_PROMPT,
          generation_config: { thinking_level: 'low' },
          input: `Translate the "title", "summary", and "location" fields of every entry in this JSON array into ${langName}, keeping each "number" unchanged:\n\n${JSON.stringify(entries)}`,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  number: { type: 'integer' },
                  title: { type: 'string' },
                  summary: { type: 'string' },
                  location: { type: 'string' },
                },
                required: ['number', 'title', 'summary', 'location'],
              },
            },
          },
        }),
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'Translation returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(raw) as DirectoryEntry[];
      if (!Array.isArray(parsed) || parsed.length !== entries.length) {
        res.status(502).json({ error: 'Translation list was incomplete.' });
        return;
      }

      setCached(cacheKey, parsed);
      res.json({ translation: parsed, cached: false });
    } catch (err) {
      const status = extractStatusCode(err);
      if (status === 429) {
        res.status(429).json({
          error: 'Translation quota reached temporarily. Please wait a moment and try again.',
        });
        return;
      }
      if (status === 401 || status === 403) {
        res.status(502).json({
          error: 'Translation API key could not be verified. Please check Settings > Secrets.',
        });
        return;
      }
      console.error('Translation error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({ error: 'Could not complete translation right now. Please try again.' });
    }
  });

  if (isProduction) {
    const distPath = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Oscar Jones server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
