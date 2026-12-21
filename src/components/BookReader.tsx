import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Sun,
  Moon,
  BookOpen,
  Volume2,
  Pause,
  Play,
  Square,
} from 'lucide-react';
import {
  CHAPTERS,
  getChapterParagraphs,
  type Chapter,
  type StoryMode,
} from '../data/chapters';
import { NztaSignHeader } from './NztaSignHeader';
import { ResilientImage } from './ResilientImage';

export type PaperTheme = 'archival' | 'sepia' | 'night';
export type FontScale = 'sm' | 'md' | 'lg';

interface BookReaderProps {
  bookNumber: 1 | 2;
  chapters: Chapter[];
  chapter: Chapter;
  readChapters: number[];
  paperTheme: PaperTheme;
  fontScale: FontScale;
  storyMode: StoryMode;
  showImages: boolean;
  onChangeBook: (book: 1 | 2) => void;
  onChangePaperTheme: (theme: PaperTheme) => void;
  onChangeFontScale: (scale: FontScale) => void;
  onSelectChapter: (chapterNum: number) => void;
  onToggleRead: (chapterNum: number) => void;
  onOpenContents: () => void;
}

const FONT_SIZE_CLASSES: Record<FontScale, string> = {
  sm: 'text-[16px] leading-[1.78]',
  md: 'text-[18px] leading-[1.82]',
  lg: 'text-[20px] leading-[1.85]',
};

const PAPER_SURFACE: Record<PaperTheme, string> = {
  archival: 'bg-[#FBF9F5] text-[#1C1917]',
  sepia: 'bg-[#F4ECD8] text-[#2B2218]',
  night: 'bg-[#141413] text-[#EAE6DF]',
};

export function BookReader({
  bookNumber,
  chapters,
  chapter,
  readChapters,
  paperTheme,
  fontScale,
  storyMode,
  showImages,
  onChangeBook,
  onChangePaperTheme,
  onChangeFontScale,
  onSelectChapter,
  onToggleRead,
  onOpenContents,
}: BookReaderProps) {
  const activeBookChapters = chapters.length > 0 ? chapters : CHAPTERS;
  const isRead = readChapters.includes(chapter.number);
  const prevChapter = activeBookChapters.find((c) => c.number === chapter.number - 1);
  const nextChapter = activeBookChapters.find((c) => c.number === chapter.number + 1);
  const partChapters = activeBookChapters.filter((c) => c.part === chapter.part);
  const progressPct = Math.round((chapter.number / activeBookChapters.length) * 100);
  const activeParagraphs = getChapterParagraphs(chapter, storyMode);

  const speechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const [speechStatus, setSpeechStatus] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [spokenIndex, setSpokenIndex] = useState<number | null>(null);
  const [speechRate, setSpeechRate] = useState<number>(1);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [, setVoicesLoaded] = useState<number>(0);

  const sessionRef = useRef<number>(0);
  const spokenIndexRef = useRef<number>(0);
  const isActiveSpeechRef = useRef<boolean>(false);
  const utterancesRef = useRef<SpeechSynthesisUtterance[]>([]);
  const restartTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!speechSupported) return;
    const handleVoicesChanged = () => setVoicesLoaded((n) => n + 1);
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
    };
  }, [speechSupported]);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const pickBritishVoice = useCallback((): SpeechSynthesisVoice | null => {
    if (!speechSupported) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const isBritish = (v: SpeechSynthesisVoice) => {
      const lang = v.lang.replace('_', '-').toLowerCase();
      return lang.startsWith('en-gb') || /uk english|british/i.test(v.name);
    };

    const pickBest = (list: SpeechSynthesisVoice[]) =>
      list.find((v) =>
        /natural|google|daniel|libby|sonia|ryan|kate|oliver|george|hazel|serena|martha|arthur/i.test(
          v.name,
        ),
      ) ?? list[0];

    // Prefer on-device local voices first so mobile browsers never stall on un-downloaded voices
    const localBritish = voices.filter((v) => isBritish(v) && v.localService);
    if (localBritish.length > 0) return pickBest(localBritish);

    const anyBritish = voices.filter(isBritish);
    if (anyBritish.length > 0) return pickBest(anyBritish);

    const fallbackLangs = ['en-nz', 'en-au', 'en'];
    for (const lang of fallbackLangs) {
      const localMatch = voices.find(
        (v) => v.localService && v.lang.replace('_', '-').toLowerCase().startsWith(lang),
      );
      if (localMatch) return localMatch;
    }
    for (const lang of fallbackLangs) {
      const match = voices.find((v) => v.lang.replace('_', '-').toLowerCase().startsWith(lang));
      if (match) return match;
    }
    return null;
  }, [speechSupported]);

  const buildQueueItems = useCallback(() => {
    const items: { text: string; paragraphIdx: number }[] = [
      { text: `Chapter ${chapter.number}. ${chapter.title}.`, paragraphIdx: -1 },
    ];
    activeParagraphs.forEach((paragraph, idx) => {
      const trimmed = paragraph.trim();
      if (!trimmed) return;
      // Split very long paragraphs at sentence boundaries so mobile engines don't silently stall
      if (trimmed.length <= 240) {
        items.push({ text: trimmed, paragraphIdx: idx });
      } else {
        const sentences = trimmed.match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g) ?? [trimmed];
        let chunk = '';
        for (const s of sentences) {
          if (chunk && chunk.length + s.length > 240) {
            items.push({ text: chunk.trim(), paragraphIdx: idx });
            chunk = s;
          } else {
            chunk += s;
          }
        }
        if (chunk.trim()) {
          items.push({ text: chunk.trim(), paragraphIdx: idx });
        }
      }
    });
    return items;
  }, [chapter.number, chapter.title, activeParagraphs]);

  const stopSpeech = useCallback(
    (forceCancel = false) => {
      clearRestartTimer();
      sessionRef.current += 1;
      utterancesRef.current = [];
      if (
        speechSupported &&
        (forceCancel || isActiveSpeechRef.current || window.speechSynthesis.speaking || window.speechSynthesis.pending)
      ) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore mobile cancel errors
        }
      }
      isActiveSpeechRef.current = false;
      spokenIndexRef.current = 0;
      setSpeechStatus('idle');
      setSpokenIndex(null);
      setSpeechNotice(null);
    },
    [speechSupported, clearRestartTimer],
  );

  const enqueueSpeech = useCallback(
    (startParagraphIdx: number, rate: number, useExplicitVoice: boolean) => {
      if (!speechSupported) {
        setSpeechNotice('Read Aloud is not supported in this browser. Try opening in Safari or Chrome.');
        return;
      }

      const items = buildQueueItems();
      const startQueuePos = Math.max(
        0,
        items.findIndex((item) => item.paragraphIdx >= startParagraphIdx),
      );
      const safeStart = startQueuePos >= 0 ? startQueuePos : 0;

      const sessionId = ++sessionRef.current;
      const synth = window.speechSynthesis;
      const voice = useExplicitVoice ? pickBritishVoice() : null;
      const created: SpeechSynthesisUtterance[] = [];
      let retriedWithoutVoice = false;

      if (synth.paused) {
        try {
          synth.resume();
        } catch {
          // Ignore resume errors
        }
      }

      setSpeechNotice(null);
      setSpeechStatus('playing');
      isActiveSpeechRef.current = true;
      spokenIndexRef.current = items[safeStart].paragraphIdx;
      setSpokenIndex(items[safeStart].paragraphIdx);

      // Queue all utterances synchronously inside the user gesture so iOS/Android
      // continue playing automatically from paragraph to paragraph without losing activation.
      for (let i = safeStart; i < items.length; i++) {
        const entry = items[i];
        const utterance = new SpeechSynthesisUtterance(entry.text);
        utterance.rate = rate;
        utterance.pitch = 1;
        utterance.volume = 1;
        utterance.lang = voice?.lang || 'en-GB';
        if (voice) utterance.voice = voice;

        const isLast = i === items.length - 1;

        utterance.onstart = () => {
          if (sessionRef.current !== sessionId) return;
          spokenIndexRef.current = entry.paragraphIdx;
          setSpokenIndex(entry.paragraphIdx);
          setSpeechStatus('playing');
          setSpeechNotice(null);
        };

        utterance.onend = () => {
          if (sessionRef.current !== sessionId) return;
          if (isLast) {
            isActiveSpeechRef.current = false;
            utterancesRef.current = [];
            spokenIndexRef.current = 0;
            setSpeechStatus('idle');
            setSpokenIndex(null);
          }
        };

        utterance.onerror = (event) => {
          if (sessionRef.current !== sessionId) return;
          const err = event.error;
          if (err === 'canceled' || err === 'interrupted') return;

          // If a specific voice fails on mobile, retry once using the phone's default voice
          if (useExplicitVoice && voice && !retriedWithoutVoice) {
            retriedWithoutVoice = true;
            try {
              synth.cancel();
            } catch {
              // Ignore
            }
            clearRestartTimer();
            restartTimerRef.current = window.setTimeout(() => {
              if (sessionRef.current === sessionId) {
                enqueueSpeech(entry.paragraphIdx, rate, false);
              }
            }, 80);
            return;
          }

          isActiveSpeechRef.current = false;
          utterancesRef.current = [];
          setSpeechStatus('idle');
          setSpeechNotice(
            'Audio could not start on this device. Make sure Silent Mode is off and try opening in Safari or Chrome.',
          );
        };

        created.push(utterance);
        synth.speak(utterance);
      }

      utterancesRef.current = created;
    },
    [speechSupported, buildQueueItems, pickBritishVoice, clearRestartTimer],
  );

  const handleTogglePlayPause = () => {
    if (!speechSupported) {
      setSpeechNotice('Read Aloud is not supported in this browser. Try opening in Safari or Chrome.');
      return;
    }

    clearRestartTimer();

    if (speechStatus === 'playing') {
      sessionRef.current += 1;
      utterancesRef.current = [];
      isActiveSpeechRef.current = false;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
      setSpeechStatus('paused');
    } else if (speechStatus === 'paused') {
      // Do NOT call cancel() before speak() here — mobile Safari/Chrome drop the new utterance if cancelled immediately
      const resumeIdx = spokenIndexRef.current ?? -1;
      enqueueSpeech(resumeIdx, speechRate, true);
    } else {
      // Only cancel if something stale is genuinely still active
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
        restartTimerRef.current = window.setTimeout(() => {
          enqueueSpeech(-1, speechRate, true);
        }, 80);
      } else {
        enqueueSpeech(-1, speechRate, true);
      }
    }
  };

  const handleChangeRate = (nextRate: number) => {
    setSpeechRate(nextRate);
    if (speechStatus === 'playing') {
      clearRestartTimer();
      const resumeIdx = spokenIndexRef.current ?? -1;
      sessionRef.current += 1;
      utterancesRef.current = [];
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
      restartTimerRef.current = window.setTimeout(() => {
        enqueueSpeech(resumeIdx, nextRate, true);
      }, 80);
    }
  };

  // Stop active audio only when changing books, chapters, story mode, or unmounting (never cancel on fresh mount)
  const prevChapterKeyRef = useRef<string>(`${bookNumber}-${chapter.number}-${storyMode}`);
  useEffect(() => {
    const key = `${bookNumber}-${chapter.number}-${storyMode}`;
    if (prevChapterKeyRef.current !== key) {
      prevChapterKeyRef.current = key;
      stopSpeech(false);
    }
  }, [bookNumber, chapter.number, storyMode, stopSpeech]);

  useEffect(() => {
    return () => {
      clearRestartTimer();
      sessionRef.current += 1;
      utterancesRef.current = [];
      if (
        isActiveSpeechRef.current &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [clearRestartTimer]);

  return (
    <div className={`${PAPER_SURFACE[paperTheme]} transition-colors duration-200 min-h-[calc(100vh-4.5rem)]`}>
      {/* Thin editorial reading progress hairline */}
      <div className="w-full h-0.5 bg-stone-200 dark:bg-stone-800">
        <div
          className="h-full bg-[#00583A] dark:bg-emerald-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Reader Utility Ribbon (below top bar, never cluttering the header) */}
      <div className="border-b border-stone-200/80 dark:border-stone-800 bg-black/[0.02] dark:bg-white/[0.02]">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
            <div
              className="flex items-center gap-0.5 p-0.5 bg-stone-200/70 dark:bg-stone-800 rounded-md shrink-0"
              role="group"
              aria-label="Select book"
            >
              {([1, 2] as const).map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onChangeBook(num)}
                  className={`px-2.5 py-1.5 text-xs font-display font-semibold rounded transition-colors whitespace-nowrap ${
                    bookNumber === num
                      ? 'bg-[#00583A] text-white shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  Book {num}
                </button>
              ))}
            </div>

            <label htmlFor="chapter-select" className="sr-only">
              Select Chapter
            </label>
            <select
              id="chapter-select"
              value={chapter.number}
              onChange={(e) => onSelectChapter(Number(e.target.value))}
              className="font-display text-xs sm:text-sm font-semibold bg-white/80 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 rounded-md px-3 py-2 text-stone-900 dark:text-stone-100 max-w-[230px] sm:max-w-xs truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00583A]"
            >
              {activeBookChapters.map((ch) => (
                <option key={ch.number} value={ch.number}>
                  Ch. {String(ch.number).padStart(2, '0')} — {ch.title}
                </option>
              ))}
            </select>

            <span className="hidden lg:inline font-display text-xs text-stone-500 dark:text-stone-400 tabular-nums whitespace-nowrap">
              {chapter.readingTimeMinutes} min read · {chapter.part}
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {speechSupported && (
              <div
                className="flex items-center gap-1 p-0.5 bg-stone-200/70 dark:bg-stone-800 rounded-md"
                role="group"
                aria-label="Chapter read aloud"
              >
                <button
                  type="button"
                  onClick={handleTogglePlayPause}
                  aria-label={
                    speechStatus === 'playing'
                      ? 'Pause reading chapter aloud'
                      : speechStatus === 'paused'
                        ? 'Resume reading chapter aloud'
                        : 'Read chapter aloud'
                  }
                  className={`px-2.5 py-1.5 text-xs font-display font-semibold rounded inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    speechStatus === 'playing'
                      ? 'bg-[#00583A] text-white shadow-xs'
                      : speechStatus === 'paused'
                        ? 'bg-amber-600 text-white shadow-xs'
                        : 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs hover:bg-stone-50 dark:hover:bg-stone-600'
                  }`}
                >
                  {speechStatus === 'playing' ? (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Pause</span>
                    </>
                  ) : speechStatus === 'paused' ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Resume</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400" />
                      <span>Read Aloud</span>
                    </>
                  )}
                </button>

                <select
                  aria-label="Reading speed"
                  value={speechRate}
                  onChange={(e) => handleChangeRate(Number(e.target.value))}
                  className="px-2 py-1.5 text-xs font-display font-semibold rounded bg-transparent text-stone-700 dark:text-stone-200 hover:bg-white/70 dark:hover:bg-stone-700 transition-colors tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00583A] cursor-pointer"
                >
                  {[1.15, 1, 0.9, 0.75, 0.5].map((rate) => (
                    <option
                      key={rate}
                      value={rate}
                      className="bg-white dark:bg-stone-900 text-stone-900 dark:text-stone-100"
                    >
                      {rate}x
                    </option>
                  ))}
                </select>

                {speechStatus !== 'idle' && (
                  <button
                    type="button"
                    onClick={() => stopSpeech(true)}
                    aria-label="Stop reading aloud"
                    title="Stop"
                    className="p-1.5 rounded text-stone-700 dark:text-stone-200 hover:bg-white/70 dark:hover:bg-stone-700 transition-colors"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                )}
              </div>
            )}

            {/* Segmented Text Size */}
            <div
              className="flex items-center gap-0.5 p-0.5 bg-stone-200/70 dark:bg-stone-800 rounded-md"
              role="group"
              aria-label="Text size"
            >
              {(['sm', 'md', 'lg'] as FontScale[]).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => onChangeFontScale(size)}
                  className={`px-2.5 py-1.5 text-xs font-display font-semibold rounded transition-colors whitespace-nowrap ${
                    fontScale === size
                      ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs'
                      : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                  }`}
                >
                  {size === 'sm' ? 'A-' : size === 'md' ? 'A' : 'A+'}
                </button>
              ))}
            </div>

            {/* Segmented Paper Mode */}
            <div
              className="flex items-center gap-0.5 p-0.5 bg-stone-200/70 dark:bg-stone-800 rounded-md"
              role="group"
              aria-label="Reading paper theme"
            >
              <button
                type="button"
                onClick={() => onChangePaperTheme('archival')}
                className={`px-2.5 py-1.5 text-xs font-display font-semibold rounded inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  paperTheme === 'archival'
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Paper
              </button>
              <button
                type="button"
                onClick={() => onChangePaperTheme('sepia')}
                className={`px-2.5 py-1.5 text-xs font-display font-semibold rounded inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  paperTheme === 'sepia'
                    ? 'bg-[#F4ECD8] text-stone-900 shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                Warm
              </button>
              <button
                type="button"
                onClick={() => onChangePaperTheme('night')}
                className={`px-2.5 py-1.5 text-xs font-display font-semibold rounded inline-flex items-center gap-1 transition-colors whitespace-nowrap ${
                  paperTheme === 'night'
                    ? 'bg-stone-900 text-white shadow-xs'
                    : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Night
              </button>
            </div>
          </div>
        </div>
        {speechNotice && (
          <div className="border-t border-amber-300/60 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/40 px-4 sm:px-8 py-2">
            <p className="max-w-6xl mx-auto font-display text-xs text-amber-900 dark:text-amber-200">
              {speechNotice}
            </p>
          </div>
        )}
      </div>

      {/* Asymmetric 70 / 30 Editorial Reading Layout */}
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Main Prose Column (70%) */}
          <article className="lg:col-span-8 max-w-2xl w-full mx-auto lg:mx-0">
            <NztaSignHeader chapter={chapter} />

            {/* Chapter Illustration */}
            {showImages && chapter.illustration && (
              <figure className="my-8">
                <div className="bg-[#EBE6DF] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-2.5 sm:p-3">
                  <ResilientImage
                    src={chapter.illustration.src}
                    alt={chapter.illustration.alt}
                    fallbackTitle={chapter.title}
                    className={`w-full rounded object-cover ${
                      chapter.illustration.aspect === '3:4'
                        ? 'max-h-[520px] object-top'
                        : 'max-h-[420px]'
                    }`}
                  />
                </div>
                <figcaption className="mt-2.5 text-xs font-serif italic text-stone-500 dark:text-stone-400">
                  {chapter.illustration.caption}
                </figcaption>
              </figure>
            )}

            {/* Chapter Prose in Classic Serif */}
            <div className={`mt-7 space-y-5 font-serif ${FONT_SIZE_CLASSES[fontScale]}`}>
              {activeParagraphs.map((paragraph, idx) => {
                const isFirst = idx === 0;
                const isMidPullQuote =
                  activeParagraphs.length >= 6 && idx === Math.floor(activeParagraphs.length / 2);
                const isBeingSpoken = speechStatus !== 'idle' && spokenIndex === idx;

                return (
                  <div key={`${chapter.number}-p-${idx}`}>
                    <p
                      className={`${isFirst ? 'chapter-drop-cap' : ''} ${
                        isBeingSpoken
                          ? 'bg-[#00583A]/10 dark:bg-emerald-400/10 rounded-md px-3 py-1.5 -mx-3 transition-colors'
                          : ''
                      } text-pretty`}
                    >
                      {paragraph}
                    </p>

                    {isMidPullQuote && (
                      <blockquote className="my-8 py-5 border-y border-stone-300/80 dark:border-stone-700/80 text-center px-4">
                        <p className="font-serif italic text-xl sm:text-2xl leading-snug text-stone-800 dark:text-stone-200">
                          “{chapter.pullQuote.replace(/^[“"]|[”"]$/g, '')}”
                        </p>
                      </blockquote>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Chapter Completion & Prev / Next Controls */}
            <div className="mt-12 pt-8 border-t border-stone-300/80 dark:border-stone-800">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                <button
                  type="button"
                  onClick={() => onToggleRead(chapter.number)}
                  className={`px-4 py-2 rounded-md border font-display text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap ${
                    isRead
                      ? 'bg-[#00583A] border-[#00583A] text-white'
                      : 'border-stone-300 dark:border-stone-700 hover:border-stone-500 text-stone-700 dark:text-stone-200'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  {isRead ? 'Chapter Completed' : 'Mark Chapter Read'}
                </button>

                <button
                  type="button"
                  onClick={onOpenContents}
                  className="font-display text-xs font-semibold text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white underline-offset-4 hover:underline whitespace-nowrap"
                >
                  All {activeBookChapters.length} Chapters
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prevChapter ? (
                  <button
                    type="button"
                    onClick={() => onSelectChapter(prevChapter.number)}
                    className="text-left p-4 rounded-lg border border-stone-200 dark:border-stone-800 hover:border-[#00583A] dark:hover:border-emerald-500 transition-colors group"
                  >
                    <span className="font-display text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 inline-flex items-center gap-1">
                      <ChevronLeft className="w-3.5 h-3.5" />
                      Previous · Ch. {prevChapter.number}
                    </span>
                    <p className="font-display text-base font-bold mt-1 text-stone-900 dark:text-stone-100 group-hover:text-[#00583A] dark:group-hover:text-emerald-400 truncate">
                      {prevChapter.title}
                    </p>
                  </button>
                ) : (
                  <div />
                )}

                {nextChapter ? (
                  <button
                    type="button"
                    onClick={() => onSelectChapter(nextChapter.number)}
                    className="text-left sm:text-right p-4 rounded-lg border border-stone-200 dark:border-stone-800 hover:border-[#00583A] dark:hover:border-emerald-500 transition-colors group"
                  >
                    <span className="font-display text-xs font-semibold uppercase tracking-wider text-[#00583A] dark:text-emerald-400 inline-flex items-center gap-1">
                      Next · Ch. {nextChapter.number}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                    <p className="font-display text-base font-bold mt-1 text-stone-900 dark:text-stone-100 group-hover:text-[#00583A] dark:group-hover:text-emerald-400 truncate">
                      {nextChapter.title}
                    </p>
                  </button>
                ) : (
                  <div className="p-4 rounded-lg border border-stone-200 dark:border-stone-800 sm:text-right">
                    <span className="font-display text-xs font-semibold uppercase tracking-wider text-[#00583A] dark:text-emerald-400">
                      {bookNumber === 2 ? 'Chapters 1–10 Complete' : 'The End'}
                    </span>
                    <p className="font-display text-base font-bold mt-1">
                      {bookNumber === 2 ? 'More Book 2 Chapters Coming Soon' : 'Back Safely in Ellery'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </article>

          {/* Right Margin Notes & Part Directory (30%) */}
          <aside className="lg:col-span-4 space-y-8 lg:sticky lg:top-24">
            <div className="border-t border-stone-300/80 dark:border-stone-800 pt-5">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400 mb-4">
                Reader’s Margin Notes
              </p>
              <dl className="space-y-5">
                {chapter.marginNotes.map((note) => (
                  <div key={note.label} className="pb-4 border-b border-stone-200/80 dark:border-stone-800/80 last:border-b-0 last:pb-0">
                    <dt className="font-display text-xs font-bold uppercase tracking-wider text-[#00583A] dark:text-emerald-400 mb-1">
                      {note.label}
                    </dt>
                    <dd className="font-serif text-sm leading-relaxed text-stone-700 dark:text-stone-300">
                      {note.text}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="border-t border-stone-300/80 dark:border-stone-800 pt-5">
              <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-stone-500 dark:text-stone-400 mb-3">
                {chapter.part}
              </p>
              <ul className="space-y-1.5">
                {partChapters.map((item) => {
                  const active = item.number === chapter.number;
                  const done = readChapters.includes(item.number);
                  return (
                    <li key={item.number}>
                      <button
                        type="button"
                        onClick={() => onSelectChapter(item.number)}
                        className={`w-full text-left px-3 py-2 rounded-md font-display text-sm transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#00583A] text-white font-semibold'
                            : 'hover:bg-black/5 dark:hover:bg-white/5 text-stone-700 dark:text-stone-300'
                        }`}
                      >
                        <span className="truncate">
                          <span className="tabular-nums opacity-75 mr-2">
                            {String(item.number).padStart(2, '0')}.
                          </span>
                          {item.title}
                        </span>
                        {done && !active && (
                          <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
