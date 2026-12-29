import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Download,
  Loader2,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CHAPTERS,
  COVER_ILLUSTRATION,
  getChapterParagraphs,
  type StoryMode,
} from '../data/chapters';
import { BOOK2_CHAPTERS, BOOK2_COVER_ILLUSTRATION } from '../data/book2Chapters';
import { BOOK3_CHAPTERS, BOOK3_COVER_ILLUSTRATION } from '../data/book3Chapters';
import { BOOK4_CHAPTERS, BOOK4_COVER_ILLUSTRATION } from '../data/book4Chapters';
import { BOOK5_CHAPTERS, BOOK5_COVER_ILLUSTRATION } from '../data/book5Chapters';
import {
  PDF_FONT_OPTIONS,
  PDF_SIZE_PRESETS,
  getPdfFontOption,
  type PdfFontId,
  type PdfSizePreset,
} from '../utils/pdfGenerator';

export type PdfBookNumber = 1 | 2 | 3 | 4 | 5;
type PreviewTab = 'cover' | 'contents' | 'chapter';

interface PdfExportViewProps {
  pdfBook: PdfBookNumber;
  pdfFont: PdfFontId;
  pdfSizePreset: PdfSizePreset;
  pdfCustomSize: string;
  pdfPagesPerSheet: 1 | 2;
  resolvedSizePx: number;
  showImages: boolean;
  storyMode: StoryMode;
  pdfState: {
    generating: boolean;
    status: string;
    error: string | null;
  };
  onChangeBook: (book: PdfBookNumber) => void;
  onChangeFont: (font: PdfFontId) => void;
  onChangeSizePreset: (preset: PdfSizePreset) => void;
  onChangeCustomSize: (value: string) => void;
  onChangePagesPerSheet: (pages: 1 | 2) => void;
  onDownload: () => void;
  onPrint: () => void;
  onOpenSettings: () => void;
  onOpenReader: () => void;
}

const BOOK_META: Record<
  PdfBookNumber,
  { subtitle: string; editionSuffix: string }
> = {
  1: {
    subtitle: 'From Ellery & Auckland to Moonspire, Copperville & Nightbramble',
    editionSuffix: 'Aaron L.',
  },
  2: {
    subtitle: 'The Spiky Forest Rescue & An Ellery Broadway Christmas',
    editionSuffix: 'Book 2 · Aaron L.',
  },
  3: {
    subtitle: 'Moonspire Magic, The Five-Storey Castle & Home Before Dark',
    editionSuffix: 'Book 3 · Aaron L.',
  },
  4: {
    subtitle: 'Joining Moonspire Intermediate & The First Day of School',
    editionSuffix: 'Book 4 · Aaron L.',
  },
  5: {
    subtitle: 'The Secret Room, Pipe Escape & A New Principal',
    editionSuffix: 'Book 5 · Aaron L.',
  },
};

export function PdfExportView({
  pdfBook,
  pdfFont,
  pdfSizePreset,
  pdfCustomSize,
  pdfPagesPerSheet,
  resolvedSizePx,
  showImages,
  storyMode,
  pdfState,
  onChangeBook,
  onChangeFont,
  onChangeSizePreset,
  onChangeCustomSize,
  onChangePagesPerSheet,
  onDownload,
  onPrint,
  onOpenSettings,
  onOpenReader,
}: PdfExportViewProps) {
  const [previewTab, setPreviewTab] = useState<PreviewTab>('cover');

  const fontOption = useMemo(() => getPdfFontOption(pdfFont), [pdfFont]);

  const bookChapters = useMemo(
    () =>
      pdfBook === 5
        ? BOOK5_CHAPTERS
        : pdfBook === 4
          ? BOOK4_CHAPTERS
          : pdfBook === 3
            ? BOOK3_CHAPTERS
            : pdfBook === 2
              ? BOOK2_CHAPTERS
              : CHAPTERS,
    [pdfBook],
  );

  const coverSrc =
    pdfBook === 5
      ? BOOK5_COVER_ILLUSTRATION.src
      : pdfBook === 4
        ? BOOK4_COVER_ILLUSTRATION.src
        : pdfBook === 3
          ? BOOK3_COVER_ILLUSTRATION.src
          : pdfBook === 2
            ? BOOK2_COVER_ILLUSTRATION.src
            : COVER_ILLUSTRATION.src;

  const editionLabel =
    pdfBook === 1
      ? storyMode === 'original'
        ? 'FIRST EDITION · Aaron L.'
        : 'Aaron L.'
      : BOOK_META[pdfBook].editionSuffix;

  const sampleChapter = bookChapters[0];
  const sampleParagraphs = useMemo(
    () => getChapterParagraphs(sampleChapter, storyMode),
    [sampleChapter, storyMode],
  );

  const displayFont = fontOption.displayCssFamily;
  const bodyFont = fontOption.bodyCssFamily;
  const headingWeight = fontOption.supportsBold ? 800 : 400;
  const strongWeight = fontOption.supportsBold ? 700 : 400;
  const semiWeight = fontOption.supportsBold ? 600 : 400;

  // Scale body font proportionally for the miniature preview sheet (15px -> ~8.5px in 1-up, ~7px in 2-up)
  const previewBodyPx = Math.max(
    5.5,
    Math.min(18, resolvedSizePx * (pdfPagesPerSheet === 2 ? 0.42 : 0.56)),
  );
  const previewTitlePx = Math.max(
    11,
    Math.min(22, previewBodyPx * 1.9),
  );

  // Build grouped TOC rows (cap cleanly inside the preview page)
  const tocItems = useMemo(() => {
    const items: Array<{ type: 'part'; text: string } | { type: 'chapter'; num: number; title: string }> = [];
    let lastPart = '';
    for (const ch of bookChapters) {
      if (ch.part !== lastPart) {
        lastPart = ch.part;
        items.push({ type: 'part', text: ch.part.toUpperCase() });
      }
      items.push({ type: 'chapter', num: ch.number, title: ch.title });
    }
    return items;
  }, [bookChapters]);

  const renderCoverSheet = () => (
    <div
      className="relative w-full h-full overflow-hidden bg-[#FBF9F5] select-none"
      style={{ aspectRatio: '210 / 297' }}
    >
      {showImages ? (
        <>
          <img
            src={coverSrc}
            alt={`Book ${pdfBook} PDF cover preview`}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-x-0 top-0 h-[32%]"
            style={{
              background:
                'linear-gradient(to bottom, rgba(15,13,12,0.72) 0%, rgba(15,13,12,0.34) 58%, rgba(15,13,12,0) 100%)',
            }}
          />
          <div
            className="absolute inset-x-0 bottom-0 h-[14%]"
            style={{
              background:
                'linear-gradient(to top, rgba(15,13,12,0.62) 0%, rgba(15,13,12,0) 100%)',
            }}
          />
          <div className="relative z-10 h-full flex flex-col items-center justify-between text-center px-[7%] pt-[6.5%] pb-[4%]">
            <div className="w-full flex flex-col items-center">
              <p
                className="text-white/90 tracking-[0.14em] uppercase leading-tight"
                style={{
                  fontFamily: displayFont,
                  fontWeight: semiWeight,
                  fontSize: pdfPagesPerSheet === 2 ? '8px' : '11px',
                  textShadow: '0 2px 8px rgba(0,0,0,0.55)',
                }}
              >
                BOOK {pdfBook} · CHAPTERS 1–{bookChapters.length}
              </p>
              <h3
                className="text-white uppercase leading-[1.06] mt-[1.5%]"
                style={{
                  fontFamily: displayFont,
                  fontWeight: headingWeight,
                  fontSize: pdfPagesPerSheet === 2 ? '20px' : 'clamp(24px, 3.3vw, 38px)',
                  textShadow: '0 3px 12px rgba(0,0,0,0.55)',
                }}
              >
                OSCAR JONES
              </h3>
              <div className="w-[22%] h-[1px] bg-white/60 my-[2.2%]" />
              <p
                className="text-white/92 leading-snug max-w-[92%]"
                style={{
                  fontFamily: displayFont,
                  fontWeight: fontOption.supportsBold ? 500 : 400,
                  fontSize: pdfPagesPerSheet === 2 ? '7.5px' : '12px',
                  textShadow: '0 2px 8px rgba(0,0,0,0.55)',
                }}
              >
                {BOOK_META[pdfBook].subtitle}
              </p>
            </div>
            <p
              className="text-white/85"
              style={{
                fontFamily: displayFont,
                fontWeight: fontOption.supportsBold ? 500 : 400,
                fontSize: pdfPagesPerSheet === 2 ? '7px' : '10px',
                textShadow: '0 2px 8px rgba(0,0,0,0.55)',
              }}
            >
              {editionLabel}
            </p>
          </div>
        </>
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-center px-[10%]">
          <p
            className="text-[#78716C] tracking-[0.16em] uppercase mb-2"
            style={{
              fontFamily: displayFont,
              fontWeight: semiWeight,
              fontSize: pdfPagesPerSheet === 2 ? '7.5px' : '11px',
            }}
          >
            BOOK {pdfBook} · CHAPTERS 1–{bookChapters.length}
          </p>
          <h3
            className="text-[#1C1917] uppercase tracking-tight leading-none"
            style={{
              fontFamily: displayFont,
              fontWeight: headingWeight,
              fontSize: pdfPagesPerSheet === 2 ? '19px' : '32px',
            }}
          >
            OSCAR JONES
          </h3>
          <p
            className="text-[#645F58] italic mt-3"
            style={{
              fontFamily: bodyFont,
              fontSize: pdfPagesPerSheet === 2 ? '8px' : '11px',
            }}
          >
            {editionLabel}
          </p>
        </div>
      )}
    </div>
  );

  const renderFlyleafSheet = () => (
    <div
      className="w-full h-full bg-[#FBF9F5] flex items-center justify-center select-none"
      style={{ aspectRatio: '210 / 297' }}
    >
      <span
        className="text-[#00583A] tracking-tight"
        style={{
          fontFamily: displayFont,
          fontWeight: headingWeight,
          fontSize: pdfPagesPerSheet === 2 ? '24px' : '38px',
        }}
      >
        OJ
      </span>
    </div>
  );

  const renderContentsSheet = () => (
    <div
      className="w-full h-full bg-[#FBF9F5] text-[#1C1917] flex flex-col overflow-hidden select-none px-[9.4%] pt-[7.8%] pb-[6%]"
      style={{ aspectRatio: '210 / 297' }}
    >
      <h4
        className="leading-tight"
        style={{
          fontFamily: displayFont,
          fontWeight: strongWeight,
          fontSize: pdfPagesPerSheet === 2 ? '11px' : '16px',
        }}
      >
        Table of Contents
      </h4>
      <div className="w-full h-[1px] bg-[#D6CEBE] mt-[2%] mb-[3%]" />
      <div className="flex-1 overflow-hidden space-y-[1.15%]">
        {tocItems.map((item, index) =>
          item.type === 'part' ? (
            <p
              key={`part-${index}`}
              className="text-[#78716C] italic truncate pt-[1.4%]"
              style={{
                fontFamily: bodyFont,
                fontSize: pdfPagesPerSheet === 2 ? '5.5px' : '7.8px',
              }}
            >
              {item.text}
            </p>
          ) : (
            <div
              key={`ch-${item.num}`}
              className="flex items-baseline gap-2 leading-tight truncate"
              style={{
                fontFamily: bodyFont,
                fontSize: pdfPagesPerSheet === 2 ? '6px' : '8.5px',
              }}
            >
              <span
                className="shrink-0 tabular-nums"
                style={{ fontWeight: strongWeight }}
              >
                Chapter {String(item.num).padStart(2, '0')}
              </span>
              <span className="truncate text-[#1C1917]">{item.title}</span>
            </div>
          ),
        )}
      </div>
    </div>
  );

  const renderChapterSheet = (pageIndex: 1 | 2 = 1) => {
    const startIdx = pageIndex === 1 ? 0 : 3;
    const paras = sampleParagraphs.slice(startIdx, startIdx + (pageIndex === 1 ? 3 : 6));

    return (
      <div
        className="w-full h-full bg-[#FBF9F5] text-[#1C1917] flex flex-col overflow-hidden select-none px-[9.4%] pt-[4%] pb-[3%]"
        style={{ aspectRatio: '210 / 297' }}
      >
        {/* Running header */}
        <div
          className="flex items-center justify-between gap-2 text-[#78716C] italic border-b border-[#E1DCD2] pb-[1.2%]"
          style={{
            fontFamily: bodyFont,
            fontSize: pdfPagesPerSheet === 2 ? '5.2px' : '7.2px',
          }}
        >
          <span className="truncate">
            {pdfBook === 1 ? 'Oscar Jones' : `Oscar Jones · Book ${pdfBook}`}
          </span>
          <span className="truncate">
            Chapter {sampleChapter.number} · {sampleChapter.title}
          </span>
        </div>

        <div className="flex-1 overflow-hidden pt-[4.5%]">
          {pageIndex === 1 && (
            <>
              <p
                className="text-[#78716C] uppercase tracking-[0.06em] truncate"
                style={{
                  fontFamily: displayFont,
                  fontWeight: semiWeight,
                  fontSize: pdfPagesPerSheet === 2 ? '5.5px' : '7.8px',
                }}
              >
                CHAPTER {String(sampleChapter.number).padStart(2, '0')} · {sampleChapter.location.toUpperCase()}
              </p>
              <h4
                className="text-[#1C1917] leading-tight mt-[1%] truncate"
                style={{
                  fontFamily: displayFont,
                  fontWeight: strongWeight,
                  fontSize: `${previewTitlePx}px`,
                }}
              >
                {sampleChapter.title}
              </h4>
              <div className="w-full h-[1px] bg-[#D6CEBE] my-[2.5%]" />

              {showImages && sampleChapter.illustration && (
                <div className="mb-[3%] flex flex-col items-center">
                  <div className="w-[78%] border border-[#D6CEBE] p-[2px] bg-[#FBF9F5]">
                    <img
                      src={sampleChapter.illustration.src}
                      alt={sampleChapter.illustration.caption}
                      className="w-full h-auto object-cover block"
                    />
                  </div>
                  <p
                    className="text-[#645F58] italic text-center mt-[1.2%] line-clamp-2 max-w-[90%]"
                    style={{
                      fontFamily: bodyFont,
                      fontSize: pdfPagesPerSheet === 2 ? '5px' : '6.8px',
                    }}
                  >
                    {sampleChapter.illustration.caption}
                  </p>
                </div>
              )}
            </>
          )}

          <div
            className="space-y-[0.6em] text-[#1C1917]"
            style={{
              fontFamily: bodyFont,
              fontSize: `${previewBodyPx}px`,
              lineHeight: 1.5,
            }}
          >
            {paras.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>
        </div>

        {/* Footer page number */}
        <div
          className="border-t border-[#E1DCD2] pt-[1.2%] text-center text-[#78716C] tabular-nums"
          style={{
            fontFamily: bodyFont,
            fontSize: pdfPagesPerSheet === 2 ? '5.5px' : '7.5px',
          }}
        >
          {pageIndex === 1 ? 3 : 4}
        </div>
      </div>
    );
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12">
      {/* Header matching Gallery / Contents / Settings */}
      <div className="border-b border-stone-200 dark:border-stone-800 pb-8 mb-10">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400 mb-3">
          Print &amp; Download PDF
        </p>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
              PDF Export &amp; Live Preview
            </h2>
            <p className="font-serif text-base leading-relaxed text-stone-600 dark:text-stone-400 mt-2">
              Pick a book, typeface, text size, and page layout, inspect the live preview beside you, then download or print.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onPrint}
              disabled={pdfState.generating}
              className="px-4 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-800 hover:bg-stone-100 dark:hover:bg-stone-700 disabled:opacity-60 text-stone-800 dark:text-stone-100 font-display text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onDownload}
              disabled={pdfState.generating}
              className="px-5 py-2.5 rounded-md bg-[#00583A] hover:bg-[#00442D] disabled:opacity-60 text-white font-display text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {pdfState.generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{pdfState.status || 'Building PDF…'}</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main 2-column Studio Layout: Settings (left) + Live Preview (right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Column: Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* 1 · Book */}
          <div className="bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-lg p-5 sm:p-6">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#00583A] dark:text-emerald-400 mb-3">
              1 · Book
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    book: 1 as PdfBookNumber,
                    title: 'Book 1',
                    meta: storyMode === 'original' ? 'FIRST EDITION' : 'SECOND EDITION',
                  },
                  {
                    book: 2 as PdfBookNumber,
                    title: 'Book 2',
                    meta: `Chapters 1–${BOOK2_CHAPTERS.length}`,
                  },
                  {
                    book: 3 as PdfBookNumber,
                    title: 'Book 3',
                    meta: `Chapters 1–${BOOK3_CHAPTERS.length}`,
                  },
                  {
                    book: 4 as PdfBookNumber,
                    title: 'Book 4',
                    meta: `Chapters 1–${BOOK4_CHAPTERS.length}`,
                  },
                  {
                    book: 5 as PdfBookNumber,
                    title: 'Book 5',
                    meta: `Chapters 1–${BOOK5_CHAPTERS.length}`,
                  },
                ]
              ).map(({ book, title, meta }) => {
                const selected = pdfBook === book;
                return (
                  <button
                    key={book}
                    type="button"
                    onClick={() => onChangeBook(book)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      book === 5 ? 'col-span-2' : ''
                    } ${
                      selected
                        ? 'border-[#00583A] bg-[#00583A]/10 dark:border-emerald-500 dark:bg-emerald-950/40'
                        : 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-950/40 hover:border-[#00583A]/60 dark:hover:border-emerald-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-stone-900 dark:text-stone-100">
                        {title}
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="font-serif text-xs text-stone-600 dark:text-stone-400 mt-0.5 truncate">
                      {meta}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2 · Font */}
          <div className="bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-lg p-5 sm:p-6">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#00583A] dark:text-emerald-400 mb-3">
              2 · Font
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {PDF_FONT_OPTIONS.map((option) => {
                const selected = pdfFont === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onChangeFont(option.id)}
                    className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
                      selected
                        ? 'border-[#00583A] bg-[#00583A]/10 dark:border-emerald-500 dark:bg-emerald-950/40'
                        : 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-950/40 hover:border-[#00583A]/60 dark:hover:border-emerald-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="text-sm font-semibold text-stone-900 dark:text-stone-100 truncate"
                        style={{ fontFamily: option.displayCssFamily }}
                      >
                        {option.label}
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p
                      className="text-xs text-stone-500 dark:text-stone-400 mt-0.5 truncate"
                      style={{ fontFamily: option.bodyCssFamily }}
                    >
                      {option.subtitle ?? 'Oscar Jones'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 · Size */}
          <div className="bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-lg p-5 sm:p-6">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#00583A] dark:text-emerald-400 mb-3">
              3 · Size
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {PDF_SIZE_PRESETS.map((preset) => {
                const selected = pdfSizePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeSizePreset(preset.id)}
                    className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                      selected
                        ? 'border-[#00583A] bg-[#00583A]/10 dark:border-emerald-500 dark:bg-emerald-950/40'
                        : 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-950/40 hover:border-[#00583A]/60 dark:hover:border-emerald-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {preset.label}
                      </span>
                      {selected && (
                        <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                      )}
                    </div>
                    <p className="font-display text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                      ({preset.px} px.)
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => onChangeSizePreset('other')}
                className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                  pdfSizePreset === 'other'
                    ? 'border-[#00583A] bg-[#00583A]/10 dark:border-emerald-500 dark:bg-emerald-950/40'
                    : 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-950/40 hover:border-[#00583A]/60 dark:hover:border-emerald-600'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-display text-sm font-semibold text-stone-900 dark:text-stone-100">
                    Other
                  </span>
                  {pdfSizePreset === 'other' && (
                    <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                  )}
                </div>
                <p className="font-display text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                  Custom px.
                </p>
              </button>
            </div>

            {pdfSizePreset === 'other' && (
              <div className="mt-3 flex items-center gap-3 px-3.5 py-2.5 rounded-lg bg-[#FBF9F5] dark:bg-stone-950/50 border border-stone-200 dark:border-stone-800">
                <label
                  htmlFor="pdf-custom-size"
                  className="font-display text-xs font-semibold text-stone-700 dark:text-stone-300 whitespace-nowrap"
                >
                  Custom size:
                </label>
                <input
                  id="pdf-custom-size"
                  type="number"
                  min={9}
                  max={32}
                  step={1}
                  value={pdfCustomSize}
                  onChange={(event) => onChangeCustomSize(event.target.value)}
                  className="w-20 px-2.5 py-1 rounded border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-display font-semibold text-stone-900 dark:text-stone-100 focus:outline-none focus:ring-2 focus:ring-[#00583A]"
                />
                <span className="font-display text-xs text-stone-500 dark:text-stone-400">
                  px. (9–32 px.)
                </span>
              </div>
            )}
          </div>

          {/* 4 · Show at a time */}
          <div className="bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-lg p-5 sm:p-6">
            <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[#00583A] dark:text-emerald-400 mb-3">
              4 · Show at a time
            </p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onChangePagesPerSheet(1)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                  pdfPagesPerSheet === 1
                    ? 'border-[#00583A] bg-[#00583A]/10 dark:border-emerald-500 dark:bg-emerald-950/40'
                    : 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-950/40 hover:border-[#00583A]/60 dark:hover:border-emerald-600'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-6 h-8 rounded-[3px] border-2 border-stone-400 dark:border-stone-500 bg-[#FBF9F5] dark:bg-stone-800 shrink-0"
                  />
                  <div className="min-w-0">
                    <span className="font-display text-sm font-semibold text-stone-900 dark:text-stone-100 block">
                      1 page at a time
                    </span>
                    <span className="font-display text-xs text-stone-500 dark:text-stone-400">
                      Portrait · Standard A4
                    </span>
                  </div>
                </div>
                {pdfPagesPerSheet === 1 && (
                  <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onChangePagesPerSheet(2)}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                  pdfPagesPerSheet === 2
                    ? 'border-[#00583A] bg-[#00583A]/10 dark:border-emerald-500 dark:bg-emerald-950/40'
                    : 'border-stone-200 dark:border-stone-800 bg-[#FBF9F5] dark:bg-stone-950/40 hover:border-[#00583A]/60 dark:hover:border-emerald-600'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-9 h-6 rounded-[3px] border-2 border-stone-400 dark:border-stone-500 bg-[#FBF9F5] dark:bg-stone-800 shrink-0 flex overflow-hidden"
                  >
                    <span className="flex-1 border-r border-stone-400 dark:border-stone-500" />
                    <span className="flex-1" />
                  </span>
                  <div className="min-w-0">
                    <span className="font-display text-sm font-semibold text-stone-900 dark:text-stone-100 block">
                      2 pages at a time
                    </span>
                    <span className="font-display text-xs text-stone-500 dark:text-stone-400">
                      Landscape · Left | Right half &amp; half
                    </span>
                  </div>
                </div>
                {pdfPagesPerSheet === 2 && (
                  <Check className="w-3.5 h-3.5 text-[#00583A] dark:text-emerald-400 shrink-0" />
                )}
              </button>
            </div>
          </div>

          {/* Active Edition & Images note */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-lg border border-stone-200 dark:border-stone-800 bg-stone-100/70 dark:bg-stone-900/40 font-display text-xs text-stone-600 dark:text-stone-400">
            <span>
              {showImages ? 'Images included' : 'Text-only PDF'} ·{' '}
              {pdfBook === 1
                ? storyMode === 'original'
                  ? 'FIRST EDITION'
                  : 'SECOND EDITION'
                : `Book ${pdfBook}`}
            </span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center gap-1 font-semibold text-[#00583A] dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Settings
            </button>
          </div>
        </div>

        {/* Right Column: Live PDF Preview */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          <div className="bg-stone-200/70 dark:bg-stone-900/80 border border-stone-200 dark:border-stone-800 rounded-xl p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400">
                  Live Preview
                </p>
                <p className="font-display text-xs text-stone-600 dark:text-stone-400 mt-0.5">
                  Book {pdfBook} · {fontOption.label} · {resolvedSizePx} px. ·{' '}
                  {pdfPagesPerSheet === 2 ? 'Landscape 2-page spread' : 'A4 Portrait'}
                </p>
              </div>

              <div
                className="inline-flex items-center gap-1 p-1 bg-white/80 dark:bg-stone-800 rounded-lg border border-stone-200 dark:border-stone-700"
                role="tablist"
                aria-label="Preview page"
              >
                {(
                  [
                    ['cover', 'Cover'],
                    ['contents', 'Contents'],
                    ['chapter', 'Chapter 1'],
                  ] as [PreviewTab, string][]
                ).map(([tab, label]) => {
                  const active = previewTab === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewTab(tab)}
                      className={`px-3 py-1.5 rounded-md font-display text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#00583A] text-white shadow-xs'
                          : 'text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paper Sheet(s) Stage */}
            <div className="flex items-center justify-center py-2">
              {pdfPagesPerSheet === 1 ? (
                <div className="w-full max-w-[400px] shadow-xl rounded-[2px] overflow-hidden border border-stone-300/80 dark:border-stone-700 bg-[#FBF9F5]">
                  {previewTab === 'cover' && renderCoverSheet()}
                  {previewTab === 'contents' && renderContentsSheet()}
                  {previewTab === 'chapter' && renderChapterSheet(1)}
                </div>
              ) : (
                <div className="w-full max-w-[640px] shadow-xl rounded-[2px] overflow-hidden border border-stone-300/80 dark:border-stone-700 bg-[#FBF9F5] grid grid-cols-2">
                  <div className="border-r border-[#D6CEBE] overflow-hidden">
                    {previewTab === 'cover' && renderCoverSheet()}
                    {previewTab === 'contents' && renderContentsSheet()}
                    {previewTab === 'chapter' && renderChapterSheet(1)}
                  </div>
                  <div className="overflow-hidden">
                    {previewTab === 'cover' && renderFlyleafSheet()}
                    {previewTab === 'contents' && renderChapterSheet(1)}
                    {previewTab === 'chapter' && renderChapterSheet(2)}
                  </div>
                </div>
              )}
            </div>

            <p className="text-center font-display text-[11px] text-stone-500 dark:text-stone-400 mt-4">
              {pdfPagesPerSheet === 2
                ? previewTab === 'cover'
                  ? 'Sheet 1: Cover (left)  |  OJ flyleaf (right)'
                  : previewTab === 'contents'
                    ? 'Sheet 2: Table of Contents (left)  |  Chapter 1 (right)'
                    : 'Spread: Chapter 1 pages side by side'
                : previewTab === 'cover'
                  ? 'Page 1: Full-page cover (A4 Portrait)'
                  : previewTab === 'contents'
                    ? 'Page 2: Table of Contents (A4 Portrait)'
                    : 'Page 3: Chapter 1 opening page (A4 Portrait)'}
            </p>
          </div>
        </div>
      </div>

      {/* Quiet bottom links matching Settings */}
      <div className="mt-10 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center justify-between gap-4">
        <span className="font-display text-xs text-stone-500 dark:text-stone-400">
          Ready: Book {pdfBook} · {fontOption.label} · {resolvedSizePx} px. ·{' '}
          {pdfPagesPerSheet === 2 ? '2 pages (Landscape)' : '1 page (Portrait)'}
          {showImages ? '' : ' · Text-only'}
        </span>
        <button
          type="button"
          onClick={onOpenReader}
          className="px-4 py-2 rounded-md border border-stone-300 dark:border-stone-700 hover:border-[#00583A] font-display text-xs font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4" />
          Return to Reader
        </button>
      </div>
    </section>
  );
}
