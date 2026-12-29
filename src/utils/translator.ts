import type { Chapter, MarginNote, StoryMode } from '../data/chapters';
import type { LanguageCode } from '../data/languages';

export interface TranslatedChapterContent {
  title: string;
  location: string;
  pullQuote: string;
  paragraphs: string[];
  marginNotes: MarginNote[];
}

export interface TranslatedDirectoryEntry {
  number: number;
  title: string;
  summary: string;
  location: string;
}

const STORAGE_PREFIX = 'oj_tr_v2';
const inflightChapter = new Map<string, Promise<TranslatedChapterContent>>();
const inflightDirectory = new Map<string, Promise<TranslatedDirectoryEntry[]>>();

function readCache<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeCache<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

export async function translateChapter(
  chapter: Chapter,
  paragraphs: string[],
  bookNumber: 1 | 2 | 3 | 4 | 5,
  storyMode: StoryMode,
  targetLanguage: LanguageCode,
): Promise<TranslatedChapterContent> {
  if (targetLanguage === 'en') {
    return {
      title: chapter.title,
      location: chapter.location,
      pullQuote: chapter.pullQuote,
      paragraphs,
      marginNotes: chapter.marginNotes,
    };
  }

  const modeKey = bookNumber === 1 ? storyMode : 'std';
  const cacheKey = `${STORAGE_PREFIX}:ch:${targetLanguage}:b${bookNumber}:c${chapter.number}:${modeKey}`;
  const cached = readCache<TranslatedChapterContent>(cacheKey);
  if (
    cached &&
    Array.isArray(cached.paragraphs) &&
    cached.paragraphs.length === paragraphs.length
  ) {
    return cached;
  }

  const pending = inflightChapter.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'chapter',
        targetLanguage,
        payload: {
          title: chapter.title,
          location: chapter.location,
          pullQuote: chapter.pullQuote,
          paragraphs,
          marginNotes: chapter.marginNotes,
        },
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.translation) {
      throw new Error(data?.error || 'Translation request failed.');
    }

    const tr = data.translation as TranslatedChapterContent;
    writeCache(cacheKey, tr);
    return tr;
  })().finally(() => {
    inflightChapter.delete(cacheKey);
  });

  inflightChapter.set(cacheKey, task);
  return task;
}

export async function translateDirectory(
  chapters: Chapter[],
  bookNumber: 1 | 2 | 3 | 4 | 5,
  targetLanguage: LanguageCode,
): Promise<TranslatedDirectoryEntry[]> {
  if (targetLanguage === 'en') {
    return chapters.map((ch) => ({
      number: ch.number,
      title: ch.title,
      summary: ch.summary,
      location: ch.location,
    }));
  }

  const cacheKey = `${STORAGE_PREFIX}:dir:${targetLanguage}:b${bookNumber}:${chapters.length}`;
  const cached = readCache<TranslatedDirectoryEntry[]>(cacheKey);
  if (cached && Array.isArray(cached) && cached.length === chapters.length) {
    return cached;
  }

  const pending = inflightDirectory.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const res = await fetch('/api/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'directory',
        targetLanguage,
        payload: {
          entries: chapters.map((ch) => ({
            number: ch.number,
            title: ch.title,
            summary: ch.summary,
            location: ch.location,
          })),
        },
      }),
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !Array.isArray(data?.translation)) {
      throw new Error(data?.error || 'Directory translation request failed.');
    }

    const entries = data.translation as TranslatedDirectoryEntry[];
    writeCache(cacheKey, entries);
    return entries;
  })().finally(() => {
    inflightDirectory.delete(cacheKey);
  });

  inflightDirectory.set(cacheKey, task);
  return task;
}
