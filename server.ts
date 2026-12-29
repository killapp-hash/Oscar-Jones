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

const MAX_TTS_CACHE_ENTRIES = 60;
const ttsCache = new Map<string, string>();

const TTS_LANGUAGE_MAP: Record<string, string> = {
  ko: 'ko-KR',
  en: 'en-GB',
  ja: 'ja-JP',
  zh: 'cmn-CN',
  fr: 'fr-FR',
  es: 'es-ES',
  de: 'de-DE',
};

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir']);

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

function getCachedTts(key: string): string | undefined {
  if (!ttsCache.has(key)) return undefined;
  const val = ttsCache.get(key);
  ttsCache.delete(key);
  ttsCache.set(key, val!);
  return val;
}

function setCachedTts(key: string, value: string): void {
  if (ttsCache.size >= MAX_TTS_CACHE_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (oldestKey !== undefined) {
      ttsCache.delete(oldestKey);
    }
  }
  ttsCache.set(key, value);
}

let cachedAudioClient: GoogleGenAI | null = null;
let cachedAudioKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
function getAudioGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!cachedAudioClient || cachedAudioKey !== apiKey) {
    cachedAudioKey = apiKey;
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioClient;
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

function buildTranslationSystemPrompt(targetLanguage: string): string {
  if (targetLanguage !== 'ko') return TRANSLATION_SYSTEM_PROMPT;
  return `${TRANSLATION_SYSTEM_PROMPT}

Korean Literary & Audiobook Voice Rules (CRITICAL):
- Translate like a beloved native Korean children's novel author and audiobook scriptwriter — NEVER like a stiff literal translator (번역투 절대 금지).
- Give every sentence a natural, warm, musical Korean rhythm (리듬감과 말맛) so it sounds effortless and lively when read aloud in Korean.
- Drop unnecessary English-style pronouns (그는, 그녀는, 그의, 그녀의, 당신, 그것들) whenever the subject is already clear from context.
- Turn clunky passive phrasing (~되었다, ~해졌다, ~에 의해) into vivid, natural active Korean verbs.
- Break long or tangled English sentences into smooth, breath-sized Korean phrases with natural punctuation so spoken cadence rises and falls organically.
- Use classic warm Korean storytelling narration (~했다 / ~이었다) paired with natural spoken dialogue: cheerful 반말 between kids/brothers (오스카, 대니, 앨버트, 제시카, 레오), and warm 자연스러운 해요체 with adults (존스 씨, 존스 부인, 앤더 씨, 힐스 선생님).
- Bring scenes alive with tasteful native Korean sound and motion words (의성어·의태어 like 쿵!, 휙, 싱긋, 우르르, 반짝반짝, 투덜투덜, 꿀꺽) where they fit naturally.
- Use consistent natural Korean names: 오스카, 대니, 존스 씨, 존스 부인, 앨버트, 앤더 씨, 앤더 책방, 엘러리, 브로드웨이, 오클랜드, 문스파이어, 코퍼빌, 나이트브램블, 위키대리, 테라코트, 스팅거 선생님, 힐스 선생님, 제시카, 레오.`;
}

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
          .update(`ch_v2:${targetLanguage}:${JSON.stringify(chapter)}`)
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
            system_instruction: buildTranslationSystemPrompt(targetLanguage),
            generation_config: { thinking_level: targetLanguage === 'ko' ? 'medium' : 'low' },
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
        .update(`dir_v2:${targetLanguage}:${JSON.stringify(entries)}`)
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
          system_instruction: buildTranslationSystemPrompt(targetLanguage),
          generation_config: { thinking_level: targetLanguage === 'ko' ? 'medium' : 'low' },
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

  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown>;
      const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
      const lang = typeof body?.language === 'string' ? body.language : 'ko';
      const requestedVoice = typeof body?.voice === 'string' ? body.voice : 'Kore';
      const voice = ALLOWED_TTS_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

      if (!rawText || rawText.length > 1500) {
        res.status(400).json({ error: 'Text must be between 1 and 1500 characters.' });
        return;
      }

      const speechLang = TTS_LANGUAGE_MAP[lang] ?? 'ko-KR';
      const audioAi = getAudioGeminiClient();
      if (!audioAi) {
        res.status(503).json({
          error: 'Voice service is not configured yet. Please check Settings > Secrets.',
        });
        return;
      }

      const cacheKey = crypto
        .createHash('sha256')
        .update(`tts_v1:${lang}:${voice}:${rawText}`)
        .digest('hex');

      const cached = getCachedTts(cacheKey);
      if (cached) {
        res.json({ audioBase64: cached, mimeType: 'audio/wav', cached: true });
        return;
      }

      const stylePrompt =
        lang === 'ko'
          ? 'Warm, natural native Korean audiobook storyteller reading a children’s adventure novel. Authentic natural Seoul intonation with gentle musical rhythm, lyrical phrasing, warm breathing pauses at commas and dialogue, playful energy for kids speaking, never stiff, flat, or news-anchor robotic.'
          : 'Warm, expressive audiobook storyteller reading a lively children’s adventure novel with gentle musical phrasing and natural pauses.';

      const interaction = await callWithRetry(() =>
        audioAi.interactions.create({
          model: 'gemini-3.8-flash-lite-tts',
          input: [
            {
              type: 'text',
              text: rawText,
              annotations: [
                {
                  type: 'speech_metadata',
                  style: stylePrompt,
                },
              ],
            },
          ],
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: [
              {
                language: speechLang,
                voice,
              },
            ],
          },
          store: false,
        }),
      );

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        res.status(502).json({ error: 'Voice generator returned empty audio.' });
        return;
      }

      setCachedTts(cacheKey, audioData);
      res.json({ audioBase64: audioData, mimeType: 'audio/wav', cached: false });
    } catch (err) {
      const status = extractStatusCode(err);
      if (status === 429) {
        res.status(429).json({
          error: 'Voice quota reached temporarily. Falling back to device voice.',
        });
        return;
      }
      if (status === 401 || status === 403) {
        res.status(502).json({
          error: 'Voice API key could not be verified. Please check Settings > Secrets.',
        });
        return;
      }
      console.error('TTS error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({ error: 'Could not generate natural voice right now.' });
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
