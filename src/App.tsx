import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Loader2,
  Map as MapIcon,
  Image as ImageIcon,
  List,
  SlidersHorizontal,
} from 'lucide-react';
import { CHAPTERS, COVER_ILLUSTRATION, type StoryMode } from './data/chapters';
import { BOOK2_CHAPTERS, BOOK2_COVER_ILLUSTRATION } from './data/book2Chapters';
import { BOOK3_CHAPTERS, BOOK3_COVER_ILLUSTRATION } from './data/book3Chapters';
import { BOOK4_CHAPTERS, BOOK4_COVER_ILLUSTRATION } from './data/book4Chapters';
import { BOOK5_CHAPTERS, BOOK5_COVER_ILLUSTRATION } from './data/book5Chapters';
import {
  getLanguageOption,
  getUiStrings,
  isValidLanguageCode,
  type LanguageCode,
} from './data/languages';
import {
  translateDirectory,
  type TranslatedDirectoryEntry,
} from './utils/translator';
import { BookReader, type FontScale, type PaperTheme } from './components/BookReader';
import { RouteMapView } from './components/RouteMapView';
import { GalleryView } from './components/GalleryView';
import { SettingsView } from './components/SettingsView';
import { AboutAuthorView } from './components/AboutAuthorView';
import { CharactersView } from './components/CharactersView';
import { PdfExportView } from './components/PdfExportView';
import { ResilientImage } from './components/ResilientImage';
import {
  generateBookPdf,
  PDF_SIZE_PRESETS,
  type PdfFontId,
  type PdfSizePreset,
} from './utils/pdfGenerator';

type ActiveView = 'cover' | 'contents' | 'reader' | 'map' | 'gallery' | 'characters' | 'author' | 'settings' | 'pdf';
type BookNumber = 1 | 2 | 3 | 4 | 5;

const BOOK1_PARTS = [
  'All Parts',
  'Part I · Ellery & Auckland',
  'Part II · The Lost Bus to Moonspire',
  'Part III · Copperville & Nightbramble',
  'Part IV · The Seven-Day Return',
] as const;

const BOOK2_PARTS = [
  'All Parts',
  'Part I · The Trapdoor Under Broadway',
  'Part II · The Spiky Forest & The Maze',
  'Part III · Christmas on Broadway',
  'Part IV · Christmas Eve & Morning',
] as const;

const BOOK3_PARTS = [
  'All Parts',
  'Part I · New Year’s Eve on Broadway',
  'Part II · Moonspire Intermediate & Emerald Line B',
  'Part III · Magic Lessons & The Five-Storey Castle',
  'Part IV · The Missing Wand & Albert’s Trip to Earth',
  'Part V · Home Before Dark & 2027 Ahead',
] as const;

const BOOK4_PARTS = [
  'All Parts',
  'Part I · Back Through the Blue Portal',
  'Part II · Getting Ready for School',
  'Part III · Ready for Term 1',
  'Part IV · First Day of School',
  'Part V · Lunch, Afternoon & Home',
] as const;

const BOOK5_PARTS = [
  'All Parts',
  'Part I · Back to Moonspire',
  'Part II · The Secret Room & Escape',
  'Part III · The Law & A New Principal',
  'Part IV · Split Classes & Home Time',
] as const;

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('cover');
  const [activeBook, setActiveBook] = useState<BookNumber>(() => {
    try {
      const saved = localStorage.getItem('ellery_active_book');
      return saved === '5' ? 5 : saved === '4' ? 4 : saved === '3' ? 3 : saved === '2' ? 2 : 1;
    } catch {
      return 1;
    }
  });

  const [currentChapterBook1, setCurrentChapterBook1] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ellery_current_chapter');
      const parsed = saved ? Number(saved) : 1;
      return parsed >= 1 && parsed <= 20 ? parsed : 1;
    } catch {
      return 1;
    }
  });

  const [currentChapterBook2, setCurrentChapterBook2] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ellery_book2_current_chapter');
      const parsed = saved ? Number(saved) : 1;
      return parsed >= 1 && parsed <= BOOK2_CHAPTERS.length ? parsed : 1;
    } catch {
      return 1;
    }
  });

  const [currentChapterBook3, setCurrentChapterBook3] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ellery_book3_current_chapter');
      const parsed = saved ? Number(saved) : 1;
      return parsed >= 1 && parsed <= BOOK3_CHAPTERS.length ? parsed : 1;
    } catch {
      return 1;
    }
  });

  const [currentChapterBook4, setCurrentChapterBook4] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ellery_book4_current_chapter');
      const parsed = saved ? Number(saved) : 1;
      return parsed >= 1 && parsed <= BOOK4_CHAPTERS.length ? parsed : 1;
    } catch {
      return 1;
    }
  });

  const [currentChapterBook5, setCurrentChapterBook5] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('ellery_book5_current_chapter');
      const parsed = saved ? Number(saved) : 1;
      return parsed >= 1 && parsed <= BOOK5_CHAPTERS.length ? parsed : 1;
    } catch {
      return 1;
    }
  });

  const [readChaptersBook1, setReadChaptersBook1] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('ellery_read_chapters');
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [readChaptersBook2, setReadChaptersBook2] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('ellery_book2_read_chapters');
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [readChaptersBook3, setReadChaptersBook3] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('ellery_book3_read_chapters');
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [readChaptersBook4, setReadChaptersBook4] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('ellery_book4_read_chapters');
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [readChaptersBook5, setReadChaptersBook5] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('ellery_book5_read_chapters');
      return saved ? (JSON.parse(saved) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [paperTheme, setPaperTheme] = useState<PaperTheme>(() => {
    try {
      const saved = localStorage.getItem('ellery_paper_theme');
      return saved === 'sepia' || saved === 'night' ? saved : 'archival';
    } catch {
      return 'archival';
    }
  });

  const [fontScale, setFontScale] = useState<FontScale>(() => {
    try {
      const saved = localStorage.getItem('ellery_font_scale');
      return saved === 'sm' || saved === 'lg' ? saved : 'md';
    } catch {
      return 'md';
    }
  });

  const [showImages, setShowImages] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('ellery_show_images');
      return saved === 'false' ? false : true;
    } catch {
      return true;
    }
  });

  const [storyMode, setStoryMode] = useState<StoryMode>(() => {
    try {
      const saved = localStorage.getItem('ellery_story_mode');
      return saved === 'edited' ? 'edited' : 'original';
    } catch {
      return 'original';
    }
  });

  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('ellery_language');
      return isValidLanguageCode(saved) ? saved : 'en';
    } catch {
      return 'en';
    }
  });

  const [translatedDir, setTranslatedDir] = useState<TranslatedDirectoryEntry[] | null>(null);
  const [dirLoading, setDirLoading] = useState<boolean>(false);

  const [partFilter, setPartFilter] = useState<string>('All Parts');
  const [pdfBook, setPdfBook] = useState<BookNumber>(activeBook);
  const [pdfFont, setPdfFont] = useState<PdfFontId>('default');
  const [pdfSizePreset, setPdfSizePreset] = useState<PdfSizePreset>('default');
  const [pdfCustomSize, setPdfCustomSize] = useState<string>('16');
  const [pdfPagesPerSheet, setPdfPagesPerSheet] = useState<1 | 2>(1);
  const [pdfState, setPdfState] = useState<{
    generating: boolean;
    status: string;
    error: string | null;
  }>({ generating: false, status: '', error: null });

  useEffect(() => {
    if (paperTheme === 'night') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('ellery_paper_theme', paperTheme);
    } catch {
      // Ignore storage errors
    }
  }, [paperTheme]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_active_book', String(activeBook));
    } catch {
      // Ignore storage errors
    }
  }, [activeBook]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_current_chapter', String(currentChapterBook1));
    } catch {
      // Ignore storage errors
    }
  }, [currentChapterBook1]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book2_current_chapter', String(currentChapterBook2));
    } catch {
      // Ignore storage errors
    }
  }, [currentChapterBook2]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_read_chapters', JSON.stringify(readChaptersBook1));
    } catch {
      // Ignore storage errors
    }
  }, [readChaptersBook1]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book2_read_chapters', JSON.stringify(readChaptersBook2));
    } catch {
      // Ignore storage errors
    }
  }, [readChaptersBook2]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book3_current_chapter', String(currentChapterBook3));
    } catch {
      // Ignore storage errors
    }
  }, [currentChapterBook3]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book3_read_chapters', JSON.stringify(readChaptersBook3));
    } catch {
      // Ignore storage errors
    }
  }, [readChaptersBook3]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book4_current_chapter', String(currentChapterBook4));
    } catch {
      // Ignore storage errors
    }
  }, [currentChapterBook4]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book4_read_chapters', JSON.stringify(readChaptersBook4));
    } catch {
      // Ignore storage errors
    }
  }, [readChaptersBook4]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book5_current_chapter', String(currentChapterBook5));
    } catch {
      // Ignore storage errors
    }
  }, [currentChapterBook5]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_book5_read_chapters', JSON.stringify(readChaptersBook5));
    } catch {
      // Ignore storage errors
    }
  }, [readChaptersBook5]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_font_scale', fontScale);
    } catch {
      // Ignore storage errors
    }
  }, [fontScale]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_show_images', String(showImages));
    } catch {
      // Ignore storage errors
    }
  }, [showImages]);

  useEffect(() => {
    try {
      localStorage.setItem('ellery_story_mode', storyMode);
    } catch {
      // Ignore storage errors
    }
  }, [storyMode]);

  useEffect(() => {
    document.documentElement.lang = getLanguageOption(language).htmlLang;
    try {
      localStorage.setItem('ellery_language', language);
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    let cancelled = false;
    if (language === 'en' || activeView !== 'contents') {
      if (language === 'en') setTranslatedDir(null);
      setDirLoading(false);
      return;
    }

    const list =
      activeBook === 5
        ? BOOK5_CHAPTERS
        : activeBook === 4
          ? BOOK4_CHAPTERS
          : activeBook === 3
            ? BOOK3_CHAPTERS
            : activeBook === 2
              ? BOOK2_CHAPTERS
              : CHAPTERS;
    setDirLoading(true);
    translateDirectory(list, activeBook, language)
      .then((entries) => {
        if (!cancelled) {
          setTranslatedDir(entries);
          setDirLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setTranslatedDir(null);
          setDirLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [language, activeBook, activeView]);

  const handleSwitchBook = (book: BookNumber) => {
    setActiveBook(book);
    setPartFilter('All Parts');
  };

  const openChapter = (num: number, bookOverride?: BookNumber) => {
    const targetBook = bookOverride ?? activeBook;
    if (bookOverride && bookOverride !== activeBook) {
      setActiveBook(bookOverride);
      setPartFilter('All Parts');
    }
    if (targetBook === 5) {
      setCurrentChapterBook5(num);
    } else if (targetBook === 4) {
      setCurrentChapterBook4(num);
    } else if (targetBook === 3) {
      setCurrentChapterBook3(num);
    } else if (targetBook === 2) {
      setCurrentChapterBook2(num);
    } else {
      setCurrentChapterBook1(num);
    }
    setActiveView('reader');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateView = (view: ActiveView) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleReadChapter = (num: number) => {
    if (activeBook === 5) {
      setReadChaptersBook5((prev) =>
        prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num],
      );
    } else if (activeBook === 4) {
      setReadChaptersBook4((prev) =>
        prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num],
      );
    } else if (activeBook === 3) {
      setReadChaptersBook3((prev) =>
        prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num],
      );
    } else if (activeBook === 2) {
      setReadChaptersBook2((prev) =>
        prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num],
      );
    } else {
      setReadChaptersBook1((prev) =>
        prev.includes(num) ? prev.filter((item) => item !== num) : [...prev, num],
      );
    }
  };

  const resetToDefaults = () => {
    setShowImages(true);
    setStoryMode('original');
    setPaperTheme('archival');
    setFontScale('md');
    setLanguage('en');
  };

  const resolvePdfSizePx = (): number => {
    if (pdfSizePreset === 'other') {
      const parsed = Number(pdfCustomSize);
      if (Number.isFinite(parsed) && parsed >= 9 && parsed <= 32) {
        return Math.round(parsed);
      }
      return 15;
    }
    return PDF_SIZE_PRESETS.find((preset) => preset.id === pdfSizePreset)?.px ?? 15;
  };

  const handleDownloadPdf = () => {
    if (activeView !== 'pdf') {
      setPdfBook(activeBook);
    }
    navigateView('pdf');
  };

  const startPdfOutput = async (chosenBook: BookNumber, outputMode: 'download' | 'print' = 'download') => {
    if (pdfState.generating) return;
    const fontSizePx = resolvePdfSizePx();
    setPdfState({ generating: true, status: 'Preparing PDF…', error: null });
    try {
      await generateBookPdf(
        (_step, _total, status) => {
          setPdfState({ generating: true, status, error: null });
        },
        {
          showImages,
          storyMode,
          bookNumber: chosenBook,
          fontId: pdfFont,
          fontSizePx,
          pagesPerSheet: pdfPagesPerSheet,
          mode: outputMode,
        },
      );
      setPdfState({ generating: false, status: '', error: null });
    } catch {
      setPdfState({
        generating: false,
        status: '',
        error: 'Could not generate the PDF. Please try again.',
      });
    }
  };

  const activeChapters =
    activeBook === 5
      ? BOOK5_CHAPTERS
      : activeBook === 4
        ? BOOK4_CHAPTERS
        : activeBook === 3
          ? BOOK3_CHAPTERS
          : activeBook === 2
            ? BOOK2_CHAPTERS
            : CHAPTERS;
  const activeParts =
    activeBook === 5
      ? BOOK5_PARTS
      : activeBook === 4
        ? BOOK4_PARTS
        : activeBook === 3
          ? BOOK3_PARTS
          : activeBook === 2
            ? BOOK2_PARTS
            : BOOK1_PARTS;
  const currentChapterNum =
    activeBook === 5
      ? currentChapterBook5
      : activeBook === 4
        ? currentChapterBook4
        : activeBook === 3
          ? currentChapterBook3
          : activeBook === 2
            ? currentChapterBook2
            : currentChapterBook1;
  const readChapters =
    activeBook === 5
      ? readChaptersBook5
      : activeBook === 4
        ? readChaptersBook4
        : activeBook === 3
          ? readChaptersBook3
          : activeBook === 2
            ? readChaptersBook2
            : readChaptersBook1;
  const t = getUiStrings(language);
  const langMeta = getLanguageOption(language);

  const activeChapter =
    activeChapters.find((c) => c.number === currentChapterNum) ?? activeChapters[0];

  const totalReadMinutes = activeChapters.reduce((sum, ch) => sum + ch.readingTimeMinutes, 0);
  const filteredChapters =
    partFilter === 'All Parts'
      ? activeChapters
      : activeChapters.filter((ch) => ch.part === partFilter);

  const dirMap = new Map<number, TranslatedDirectoryEntry>();
  if (language !== 'en' && translatedDir) {
    for (const entry of translatedDir) {
      dirMap.set(entry.number, entry);
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] dark:bg-[#141413] text-[#1C1917] dark:text-[#EAE6DF] transition-colors duration-200">
      {/* Top Navigation Bar: Single-row on Tablet/Desktop, clean 2-row wrapped on Mobile */}
      <header className="sticky top-0 z-40 bg-[#FBF9F5]/95 dark:bg-[#141413]/95 backdrop-blur-sm border-b border-stone-200 dark:border-stone-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateView('cover')}
            className="font-display text-lg font-extrabold tracking-tight text-stone-900 dark:text-stone-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00583A] rounded"
          >
            Oscar Jones
          </button>

          {/* Right Navigation Links + Download PDF evenly spaced */}
          <div className="flex items-center gap-6 shrink-0">
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-6 font-display text-sm font-medium text-stone-600 dark:text-stone-400"
            >
              {(
                [
                  ['cover', t.navCover],
                  ['contents', t.navContents],
                  ['gallery', t.navGallery],
                  ['characters', t.navCharacters],
                  ['author', t.navAuthor],
                  ['settings', t.navSettings],
                ] as [ActiveView, string][]
              ).map(([view, label]) => {
                const isActive = activeView === view;
                return (
                  <button
                    key={view}
                    type="button"
                    onClick={() => navigateView(view)}
                    className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'border-[#00583A] dark:border-emerald-400 text-stone-900 dark:text-white font-semibold'
                        : 'border-transparent hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={pdfState.generating}
              className={`py-1 border-b-2 font-display text-sm font-medium disabled:opacity-60 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00583A] ${
                activeView === 'pdf'
                  ? 'border-[#00583A] dark:border-emerald-400 text-stone-900 dark:text-white font-semibold'
                  : 'border-transparent text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              {pdfState.generating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{t.buildingPdf}</span>
                </>
              ) : (
                <span>{t.downloadPdf}</span>
              )}
            </button>
          </div>
        </div>

        {/* Clean wrapped mobile navigation (no scrollbar, no clipping, no duplicate Download PDF) */}
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-stone-200 dark:border-stone-800 px-3 py-2 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 font-display text-[11px]"
        >
          {(
            [
              ['cover', t.navCover],
              ['contents', t.navContents],
              ['gallery', t.navGallery],
              ['characters', t.navCharacters],
              ['author', t.navAuthor],
              ['settings', t.navSettings],
            ] as [ActiveView, string][]
          ).map(([view, label]) => (
            <button
              key={view}
              type="button"
              onClick={() => navigateView(view)}
              className={`px-2.5 py-1 rounded font-semibold whitespace-nowrap transition-colors ${
                activeView === view
                  ? 'bg-[#00583A] text-white'
                  : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>

      {/* Non-intrusive PDF Progress / Error Notice when active */}
      {(pdfState.generating || pdfState.error) && (
        <div className="bg-[#00583A] text-white text-xs font-display py-2 px-4 text-center">
          {pdfState.error ? pdfState.error : pdfState.status}
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {activeView === 'cover' && (
          <>
            {/* Editorial Frontispiece Hero Split */}
            <section className="max-w-6xl mx-auto px-4 sm:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                {/* Left Column */}
                <div className={`${showImages ? 'lg:col-span-7' : 'lg:col-span-12 max-w-3xl'} flex flex-col justify-between py-2`}>
                  <div>
                    {/* Book 1 / Book 2 / Book 3 Preview Switcher */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                      <div
                        className="inline-flex flex-wrap items-center gap-1 p-1 bg-stone-200/75 dark:bg-stone-800 rounded-lg"
                        role="group"
                        aria-label="Select book edition"
                      >
                        <button
                          type="button"
                          onClick={() => handleSwitchBook(1)}
                          className={`px-3.5 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                            activeBook === 1
                              ? 'bg-[#00583A] text-white shadow-xs'
                              : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                          }`}
                        >
                          Book 1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchBook(2)}
                          className={`px-3.5 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                            activeBook === 2
                              ? 'bg-[#00583A] text-white shadow-xs'
                              : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                          }`}
                        >
                          Book 2
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchBook(3)}
                          className={`px-3.5 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                            activeBook === 3
                              ? 'bg-[#00583A] text-white shadow-xs'
                              : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                          }`}
                        >
                          Book 3
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchBook(4)}
                          className={`px-3.5 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                            activeBook === 4
                              ? 'bg-[#00583A] text-white shadow-xs'
                              : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                          }`}
                        >
                          Book 4
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchBook(5)}
                          className={`px-3.5 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                            activeBook === 5
                              ? 'bg-[#00583A] text-white shadow-xs'
                              : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                          }`}
                        >
                          Book 5
                        </button>
                      </div>

                      <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400">
                        {activeBook === 5
                          ? `Book 5 · Chapters 1–${BOOK5_CHAPTERS.length}`
                          : activeBook === 4
                            ? `Book 4 · Chapters 1–${BOOK4_CHAPTERS.length}`
                            : activeBook === 3
                              ? `Book 3 · Chapters 1–${BOOK3_CHAPTERS.length}`
                              : activeBook === 2
                                ? `Book 2 · Chapters 1–${BOOK2_CHAPTERS.length}`
                                : `${showImages ? 'Illustrated Edition' : 'Text-Only Edition'} · ${storyMode === 'original' ? 'FIRST EDITION' : 'SECOND EDITION'}`}
                      </p>
                    </div>

                    <div className="bg-[#00583A] text-white rounded-lg p-1.5 mb-6 max-w-xl">
                      <div className="border border-white/80 rounded-[5px] px-5 py-4 sm:px-6 sm:py-5">
                        <div className="flex items-center justify-between gap-2 text-xs font-display font-semibold tracking-[0.14em] uppercase text-white/80 mb-1.5 tabular-nums">
                          <span>
                            {activeBook === 5
                              ? 'THE SECRET ROOM & NEW PRINCIPAL'
                              : activeBook === 4
                                ? 'JOINING MOONSPIRE INTERMEDIATE'
                                : activeBook === 3
                                  ? 'NEW YEAR’S EVE TO 2027'
                                  : activeBook === 2
                                    ? 'NIGHTBRAMBLE TO CHRISTMAS ON BROADWAY'
                                    : 'ELLERY TO NIGHTBRAMBLE'}
                          </span>
                          <span>
                            {activeBook === 5
                              ? `BOOK 5 · ${BOOK5_CHAPTERS.length} CHAPTERS`
                              : activeBook === 4
                                ? `BOOK 4 · ${BOOK4_CHAPTERS.length} CHAPTERS`
                                : activeBook === 3
                                  ? `BOOK 3 · ${BOOK3_CHAPTERS.length} CHAPTERS`
                                  : activeBook === 2
                                    ? `BOOK 2 · ${BOOK2_CHAPTERS.length} CHAPTERS`
                                    : '20 CHAPTERS'}
                          </span>
                        </div>
                        <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.08] [text-wrap:balance]">
                          Oscar Jones
                        </h1>
                      </div>
                    </div>

                    <h2 className="font-display text-xl sm:text-2xl font-semibold text-stone-800 dark:text-stone-200 mb-5 [text-wrap:balance]">
                      {activeBook === 5
                        ? 'Secret Trapdoor, Pipe Escape & Mr. Campbell'
                        : activeBook === 4
                          ? 'Mufti Day, Chippy Pens & Class 7-8B'
                          : activeBook === 3
                            ? 'Moonspire Magic, The Five-Storey Castle & 2027'
                            : activeBook === 2
                              ? t.book2Subtitle
                              : t.book1Subtitle}
                    </h2>

                    <p className="font-serif text-base sm:text-lg leading-relaxed text-stone-700 dark:text-stone-300 max-w-prose mb-6">
                      {activeBook === 5
                        ? '15 of 20 chapters of Book 5 in easy words for kids! Oscar and Albert walk back to Moonspire Intermediate, survive Mr. Stinger’s stinky secret room, escape through a pipe, watch Mrs. Hills call the cops, and get split up into Mr. Coleman’s lively Class 7-8B and Mrs. Kemp’s calm Class 7-8C—sitting on the sticky floor until home time!'
                        : activeBook === 4
                          ? 'All 20 chapters of Book 4! Oscar joins Moonspire Intermediate in mufti (uniforms are gone for good!), visits Albert in his black ST. GERMAIN hoodie, gets all eight school textbooks and cool stationery, writes his enrolment form with a chippy, lands in Class 7-8B, survives grumpy Mr. Stinger, meets awesome Mrs. Hills, plays soccer during Lunch Play, and learns his first wand tricks!'
                          : activeBook === 3
                            ? 'All 20 chapters of Book 3! Ring in 2027, meet twelve-year-old wizard Albert McNeil, master the Emerald Broom, learn instant graffiti, the 7.23-second freeze spell, and mini emeralds—explore Albert’s five-storey castle home, chase a cheeky magpie, and bring Albert safely back home by Chapter 18.'
                            : activeBook === 2
                              ? t.book2Blurb
                              : t.book1Blurb}
                    </p>

                    <p className="font-serif italic text-sm text-stone-500 dark:text-stone-400 mb-8">
                      {language !== 'en'
                        ? `${langMeta.nativeName} (${langMeta.name})`
                        : activeBook === 5
                          ? `${BOOK5_CHAPTERS.length}/20 chapters of Book 5 written in easy words for kids, with ${showImages ? 'eight illustrations, ' : 'text-only mode active, '}Read Aloud mode, and instant Book 5 PDF download.`
                          : activeBook === 4
                            ? `First ${BOOK4_CHAPTERS.length} chapters of Book 4 written in easy, fun everyday words, with ${showImages ? 'five new illustrations, ' : 'text-only mode active, '}Read Aloud mode, and instant Book 4 PDF download.`
                            : activeBook === 3
                              ? `Complete ${BOOK3_CHAPTERS.length}-chapter edition of Book 3 with ${showImages ? 'twelve photorealistic story illustrations, ' : 'text-only mode active, '}Read Aloud mode, and instant Book 3 PDF download.`
                              : activeBook === 2
                                ? `Complete ${BOOK2_CHAPTERS.length}-chapter edition of Book 2 with ${showImages ? 'six story illustrations, ' : 'text-only mode active, '}British-accent Read Aloud mode, and instant Raleway-titled PDF download.`
                                : `Complete 20-chapter edition with switchable FIRST EDITION and SECOND EDITION New Zealand English text, ${showImages ? 'eight story illustrations, ' : 'text-only mode active, '}and instant Raleway-titled PDF download.`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => openChapter(currentChapterNum)}
                      className="px-6 py-3 rounded-md bg-[#00583A] hover:bg-[#00442D] text-white font-display text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <BookOpen className="w-4 h-4" />
                      {currentChapterNum > 1
                        ? `${t.resumeChapter} ${currentChapterNum}`
                        : `${t.startReadingBook} ${activeBook}`}
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateView('contents')}
                      className="px-5 py-3 rounded-md border border-stone-300 dark:border-stone-700 hover:border-stone-500 font-display text-sm font-semibold text-stone-800 dark:text-stone-200 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <List className="w-4 h-4" />
                      {t.browseAllChapters} {activeChapters.length} {t.chaptersWord}
                    </button>

                    <button
                      type="button"
                      onClick={() => navigateView('settings')}
                      className="px-4 py-3 rounded-md border border-stone-300 dark:border-stone-700 hover:border-stone-500 font-display text-sm font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      {t.navSettings}
                    </button>
                  </div>
                </div>

                {/* Right Column: Full-Height Frontispiece Plate */}
                {showImages && (() => {
                  const activeCover =
                    activeBook === 5
                      ? BOOK5_COVER_ILLUSTRATION
                      : activeBook === 4
                        ? BOOK4_COVER_ILLUSTRATION
                        : activeBook === 3
                          ? BOOK3_COVER_ILLUSTRATION
                          : activeBook === 2
                            ? BOOK2_COVER_ILLUSTRATION
                            : COVER_ILLUSTRATION;
                  return (
                    <div className="lg:col-span-5 flex flex-col">
                      <div className="bg-[#EBE6DF] dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg p-3 flex flex-col">
                        <div className="aspect-[896/1200] w-full overflow-hidden rounded">
                          <ResilientImage
                            src={activeCover.src}
                            alt={activeCover.alt}
                            fallbackTitle={
                              activeBook === 5
                                ? 'Oscar Jones · Book 5'
                                : activeBook === 4
                                  ? 'Oscar Jones · Book 4'
                                  : activeBook === 3
                                    ? 'Oscar Jones · Book 3'
                                    : activeBook === 2
                                      ? 'Oscar Jones · Book 2'
                                      : 'Oscar Jones'
                            }
                            className="w-full h-full object-cover rounded"
                          />
                        </div>
                      </div>
                      <p className="mt-2.5 font-serif italic text-xs text-stone-500 dark:text-stone-400">
                        {activeCover.caption}
                      </p>
                    </div>
                  );
                })()}
              </div>

              {/* 4-Column Book Metadata Strip (below hero split) */}
              <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 border-y border-stone-200 dark:border-stone-800">
                <div className="py-5 pr-4 lg:pr-6">
                  <p className="font-display text-xs uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
                    Complete Story
                  </p>
                  <p className="font-display text-2xl font-bold text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                    {activeChapters.length} Chapters
                  </p>
                </div>

                <div className="py-5 pl-4 lg:px-6 border-l border-stone-200 dark:border-stone-800">
                  <p className="font-display text-xs uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
                    Illustrations
                  </p>
                  <p className="font-display text-2xl font-bold text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                    {activeBook === 5
                      ? `${BOOK5_CHAPTERS.filter((ch) => Boolean(ch.illustration)).length + 1} Plates`
                      : activeBook === 4
                        ? `${BOOK4_CHAPTERS.filter((ch) => Boolean(ch.illustration)).length + 1} Plates`
                        : activeBook === 3
                          ? '12 Plates'
                          : activeBook === 2
                            ? '6 Plates'
                            : '8 Plates'}
                  </p>
                </div>

                <div className="py-5 pr-4 lg:px-6 border-t border-stone-200 dark:border-stone-800 lg:border-t-0 lg:border-l">
                  <p className="font-display text-xs uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
                    Reading Time
                  </p>
                  <p className="font-display text-2xl font-bold text-stone-900 dark:text-stone-100 mt-1 tabular-nums">
                    ~{totalReadMinutes} Mins
                  </p>
                  <p className="font-serif text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    {readChapters.length} of {activeChapters.length} chapters completed
                  </p>
                </div>

                <div className="py-5 pl-4 lg:pl-6 border-t border-l border-stone-200 dark:border-stone-800 lg:border-t-0">
                  <p className="font-display text-xs uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
                    Typography &amp; Export
                  </p>
                  <p className="font-display text-2xl font-bold text-stone-900 dark:text-stone-100 mt-1">
                    Raleway + Serif
                  </p>
                  <p className="font-serif text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                    Book {activeBook} A4 PDF ready to save
                  </p>
                </div>
              </div>
            </section>

            {/* Story Arc Overview */}
            <section className="max-w-6xl mx-auto px-4 sm:px-8 pb-16">
              <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                  <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400 mb-2">
                    {activeBook === 5
                      ? 'Book 5 · Four-Part Moonspire Return Arc (15/20 Chapters)'
                      : activeBook === 4
                        ? 'Book 4 · Five-Part Moonspire Intermediate Arc'
                        : activeBook === 3
                          ? 'Book 3 · Five-Part Moonspire & Ellery Arc'
                          : activeBook === 2
                            ? 'Book 2 · Four-Part Adventure & Christmas Arc'
                            : 'Four-Part Structure'}
                  </p>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
                    {activeBook === 5
                      ? `Explore Book 5 (Chapters 1–${BOOK5_CHAPTERS.length})`
                      : activeBook === 4
                        ? `Explore Book 4 (Chapters 1–${BOOK4_CHAPTERS.length})`
                        : activeBook === 3
                          ? `Explore Book 3 (Chapters 1–${BOOK3_CHAPTERS.length})`
                          : activeBook === 2
                            ? `Explore Book 2 (Chapters 1–${BOOK2_CHAPTERS.length})`
                            : 'Explore the Journey'}
                  </h2>
                </div>
                <div className="flex items-center gap-4 font-display text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => navigateView('map')}
                    className="inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-300 hover:text-[#00583A] dark:hover:text-emerald-400 transition-colors"
                  >
                    <MapIcon className="w-4 h-4" />
                    Route Map
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateView('gallery')}
                    className="inline-flex items-center gap-1.5 text-stone-600 dark:text-stone-300 hover:text-[#00583A] dark:hover:text-emerald-400 transition-colors"
                  >
                    <ImageIcon className="w-4 h-4" />
                    Plate Gallery
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {activeParts.slice(1).map((partName) => {
                  const partList = activeChapters.filter((c) => c.part === partName);
                  const firstCh = partList[0];
                  const lastCh = partList[partList.length - 1];
                  return (
                    <div
                      key={partName}
                      className="bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-lg p-6 flex flex-col justify-between"
                    >
                      <div>
                        <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[#00583A] dark:text-emerald-400 mb-2 tabular-nums">
                          Chapters {firstCh.number}–{lastCh.number}
                        </p>
                        <h3 className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100 mb-4">
                          {partName.replace(/^Part [IV]+ · /, '')}
                        </h3>
                        <ul className="space-y-2.5 border-t border-stone-200/80 dark:border-stone-800 pt-4">
                          {partList.map((ch) => (
                            <li key={ch.number}>
                              <button
                                type="button"
                                onClick={() => openChapter(ch.number)}
                                className="w-full text-left flex items-baseline justify-between gap-3 group"
                              >
                                <span className="font-serif text-sm text-stone-800 dark:text-stone-200 group-hover:text-[#00583A] dark:group-hover:text-emerald-400 transition-colors">
                                  <span className="font-display font-semibold text-xs text-stone-400 tabular-nums mr-2">
                                    {String(ch.number).padStart(2, '0')}
                                  </span>
                                  {ch.title}
                                </span>
                                <span className="font-display text-xs text-stone-400 shrink-0 tabular-nums">
                                  {readChapters.includes(ch.number) ? 'Read' : `${ch.readingTimeMinutes}m`}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="mt-5 pt-4 border-t border-stone-200/80 dark:border-stone-800">
                        <button
                          type="button"
                          onClick={() => openChapter(firstCh.number)}
                          className="font-display text-xs font-semibold text-[#00583A] dark:text-emerald-400 inline-flex items-center gap-1 hover:underline"
                        >
                          Begin {partName.split(' · ')[0]}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {activeView === 'contents' && (
          <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12">
            <div className="border-b border-stone-200 dark:border-stone-800 pb-8 mb-8">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400">
                  Table of Contents · Book {activeBook} · Chapters 1–{activeChapters.length}
                </p>

                <div
                  className="inline-flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-800 rounded-lg"
                  role="group"
                  aria-label="Select book contents"
                >
                  <button
                    type="button"
                    onClick={() => handleSwitchBook(1)}
                    className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeBook === 1
                        ? 'bg-[#00583A] text-white shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    Book 1
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchBook(2)}
                    className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeBook === 2
                        ? 'bg-[#00583A] text-white shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    Book 2
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchBook(3)}
                    className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeBook === 3
                        ? 'bg-[#00583A] text-white shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    Book 3
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchBook(4)}
                    className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeBook === 4
                        ? 'bg-[#00583A] text-white shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    Book 4
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchBook(5)}
                    className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                      activeBook === 5
                        ? 'bg-[#00583A] text-white shadow-xs'
                        : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                    }`}
                  >
                    Book 5
                  </button>
                </div>
              </div>

              <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
                <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
                  {activeBook === 5
                    ? `Book 5 · ${t.bookDirectory}`
                    : activeBook === 4
                      ? `Book 4 · ${t.bookDirectory}`
                      : activeBook === 3
                        ? `Book 3 · ${t.bookDirectory}`
                        : activeBook === 2
                          ? `Book 2 · ${t.bookDirectory}`
                          : t.bookDirectory}
                </h2>

                {/* Interactive Part Filter Tabs */}
                <div
                  className="flex items-center gap-1 p-1 bg-stone-200/70 dark:bg-stone-800 rounded-lg overflow-x-auto max-w-full [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  role="tablist"
                  aria-label="Filter chapters by part"
                >
                  {activeParts.map((part) => {
                    const shortLabel =
                      part === 'All Parts' ? `All (${activeChapters.length})` : part.split(' · ')[0];
                    const active = partFilter === part;
                    return (
                      <button
                        key={part}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPartFilter(part)}
                        className={`px-3 py-1.5 text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-white dark:bg-stone-700 text-stone-900 dark:text-white shadow-xs'
                            : 'text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-white'
                        }`}
                      >
                        {shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {language !== 'en' && dirLoading && (
              <div className="mb-4 flex items-center gap-2 font-display text-xs font-semibold text-[#00583A] dark:text-emerald-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{t.contentsLoading}</span>
              </div>
            )}

            <div className="divide-y divide-stone-200 dark:divide-stone-800 border-b border-stone-200 dark:border-stone-800">
              {filteredChapters.map((ch) => {
                const isRead = readChapters.includes(ch.number);
                const isCurrent = currentChapterNum === ch.number;
                const tr = dirMap.get(ch.number);

                return (
                  <button
                    key={ch.number}
                    type="button"
                    onClick={() => openChapter(ch.number)}
                    className="w-full text-left py-6 px-3 sm:px-5 hover:bg-stone-100/80 dark:hover:bg-stone-900/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                  >
                    <div className="space-y-1.5 max-w-2xl">
                      <div className="flex flex-wrap items-center gap-2 font-display text-xs text-stone-500 dark:text-stone-400 tabular-nums">
                        <span className="font-bold text-[#00583A] dark:text-emerald-400 uppercase">
                          {t.chapterWord} {String(ch.number).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{tr?.location ?? ch.location}</span>
                        {ch.illustration && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{ch.illustration.figureNumber}</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-xl font-bold tracking-tight text-stone-900 dark:text-stone-100 group-hover:text-[#00583A] dark:group-hover:text-emerald-400 transition-colors">
                        {tr?.title ?? ch.title}
                      </h3>

                      <p className="font-serif text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                        {tr?.summary ?? ch.summary}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 font-display text-xs font-semibold tabular-nums">
                      <span className="text-stone-500 dark:text-stone-400">
                        {ch.readingTimeMinutes} {t.minRead}
                      </span>

                      {isRead ? (
                        <span className="inline-flex items-center gap-1 text-[#00583A] dark:text-emerald-400">
                          <Check className="w-4 h-4" />
                          {t.read}
                        </span>
                      ) : isCurrent ? (
                        <span className="text-[#00583A] dark:text-emerald-400">
                          {t.continueArrow}
                        </span>
                      ) : (
                        <span className="text-stone-700 dark:text-stone-300 group-hover:text-[#00583A] dark:group-hover:text-emerald-400">
                          {t.readArrow}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeView === 'reader' && (
          <BookReader
            bookNumber={activeBook}
            chapters={activeChapters}
            chapter={activeChapter}
            readChapters={readChapters}
            paperTheme={paperTheme}
            fontScale={fontScale}
            storyMode={storyMode}
            showImages={showImages}
            language={language}
            onChangeBook={handleSwitchBook}
            onChangePaperTheme={setPaperTheme}
            onChangeFontScale={setFontScale}
            onSelectChapter={(num) => openChapter(num)}
            onToggleRead={toggleReadChapter}
            onOpenContents={() => navigateView('contents')}
            onSwitchToEnglish={() => setLanguage('en')}
          />
        )}

        {activeView === 'map' && (
          <RouteMapView
            currentChapter={currentChapterBook1}
            readChapters={readChaptersBook1}
            onSelectChapter={(num) => openChapter(num, 1)}
          />
        )}

        {activeView === 'gallery' && (
          <GalleryView
            showImages={showImages}
            initialBook={activeBook}
            onOpenSettings={() => navigateView('settings')}
            onSelectChapter={(num, book) => openChapter(num, book)}
          />
        )}

        {activeView === 'characters' && (
          <CharactersView
            showImages={showImages}
            onSelectChapter={(num, book) => openChapter(num, book)}
          />
        )}

        {activeView === 'author' && (
          <AboutAuthorView
            language={language}
            onOpenReader={() => navigateView('reader')}
            onOpenContents={() => navigateView('contents')}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            language={language}
            showImages={showImages}
            storyMode={storyMode}
            paperTheme={paperTheme}
            fontScale={fontScale}
            onChangeLanguage={setLanguage}
            onChangeShowImages={setShowImages}
            onChangeStoryMode={setStoryMode}
            onChangePaperTheme={setPaperTheme}
            onChangeFontScale={setFontScale}
            onResetDefaults={resetToDefaults}
            onOpenReader={() => navigateView('reader')}
            onOpenRouteMap={() => navigateView('map')}
          />
        )}

        {activeView === 'pdf' && (
          <PdfExportView
            pdfBook={pdfBook}
            pdfFont={pdfFont}
            pdfSizePreset={pdfSizePreset}
            pdfCustomSize={pdfCustomSize}
            pdfPagesPerSheet={pdfPagesPerSheet}
            resolvedSizePx={resolvePdfSizePx()}
            showImages={showImages}
            storyMode={storyMode}
            pdfState={pdfState}
            onChangeBook={setPdfBook}
            onChangeFont={setPdfFont}
            onChangeSizePreset={setPdfSizePreset}
            onChangeCustomSize={setPdfCustomSize}
            onChangePagesPerSheet={setPdfPagesPerSheet}
            onDownload={() => startPdfOutput(pdfBook, 'download')}
            onPrint={() => startPdfOutput(pdfBook, 'print')}
            onOpenSettings={() => navigateView('settings')}
            onOpenReader={() => navigateView('reader')}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-200 dark:border-stone-800 bg-[#F1EDE5]/60 dark:bg-stone-950/60">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-display text-xs text-stone-600 dark:text-stone-400">
          <div>
            <span className="font-bold text-stone-900 dark:text-stone-200">Oscar Jones</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Book {activeBook} · {storyMode === 'original' ? 'FIRST EDITION' : 'SECOND EDITION'} · {showImages ? 'Images On' : 'No Images'}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateView('contents')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              Contents
            </button>
            <button
              type="button"
              onClick={() => navigateView('reader')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              Reader
            </button>
            <button
              type="button"
              onClick={() => navigateView('map')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              Route Map
            </button>
            <button
              type="button"
              onClick={() => navigateView('characters')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              Characters
            </button>
            <button
              type="button"
              onClick={() => navigateView('author')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              About the Author
            </button>
            <button
              type="button"
              onClick={() => navigateView('settings')}
              className="hover:text-stone-900 dark:hover:text-white transition-colors"
            >
              Settings
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="text-[#00583A] dark:text-emerald-400 font-semibold hover:underline"
            >
              Download PDF
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
