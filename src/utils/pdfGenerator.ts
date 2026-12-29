import { jsPDF } from 'jspdf';
import { CHAPTERS, COVER_ILLUSTRATION, getChapterParagraphs, type StoryMode } from '../data/chapters';
import { BOOK2_CHAPTERS, BOOK2_COVER_ILLUSTRATION } from '../data/book2Chapters';
import { BOOK3_CHAPTERS, BOOK3_COVER_ILLUSTRATION } from '../data/book3Chapters';
import { BOOK4_CHAPTERS, BOOK4_COVER_ILLUSTRATION } from '../data/book4Chapters';
import { BOOK5_CHAPTERS, BOOK5_COVER_ILLUSTRATION } from '../data/book5Chapters';

export type PdfFontId =
  | 'default'
  | 'raleway'
  | 'arial'
  | 'jim-nightshade'
  | 'abadi'
  | 'google-sans';

export type PdfSizePreset = 'default' | 'small' | 'big' | 'other';

export interface PdfFontOption {
  id: PdfFontId;
  label: string;
  subtitle?: string;
  displayCssFamily: string;
  bodyCssFamily: string;
  preloadFamilies?: string[];
  supportsBold: boolean;
}

export const PDF_FONT_OPTIONS: PdfFontOption[] = [
  {
    id: 'default',
    label: 'Default',
    subtitle: 'Mix of Serif & Raleway',
    displayCssFamily: '"Raleway", sans-serif',
    bodyCssFamily: '"Lora", Georgia, "Times New Roman", serif',
    preloadFamilies: ['16px "Lora"', '700 16px "Lora"', '600 16px "Raleway"', '800 42px "Raleway"'],
    supportsBold: true,
  },
  {
    id: 'raleway',
    label: 'Raleway',
    displayCssFamily: '"Raleway", sans-serif',
    bodyCssFamily: '"Raleway", sans-serif',
    preloadFamilies: ['16px "Raleway"', '700 16px "Raleway"', '800 42px "Raleway"'],
    supportsBold: true,
  },
  {
    id: 'arial',
    label: 'Arial',
    displayCssFamily: 'Arial, Helvetica, sans-serif',
    bodyCssFamily: 'Arial, Helvetica, sans-serif',
    supportsBold: true,
  },
  {
    id: 'jim-nightshade',
    label: 'Jim Nightshade',
    displayCssFamily: '"Jim Nightshade", cursive, serif',
    bodyCssFamily: '"Jim Nightshade", cursive, serif',
    preloadFamilies: ['16px "Jim Nightshade"'],
    supportsBold: false,
  },
  {
    id: 'abadi',
    label: 'Abadi',
    displayCssFamily: '"Abadi", "Abadi MT Condensed Light", "Gill Sans", "Trebuchet MS", sans-serif',
    bodyCssFamily: '"Abadi", "Abadi MT Condensed Light", "Gill Sans", "Trebuchet MS", sans-serif',
    supportsBold: true,
  },
  {
    id: 'google-sans',
    label: 'Google Sans',
    displayCssFamily: '"Google Sans", "Plus Jakarta Sans", Arial, sans-serif',
    bodyCssFamily: '"Google Sans", "Plus Jakarta Sans", Arial, sans-serif',
    preloadFamilies: ['16px "Google Sans"', '700 16px "Google Sans"'],
    supportsBold: true,
  },
];

export const PDF_SIZE_PRESETS: { id: Exclude<PdfSizePreset, 'other'>; label: string; px: number }[] = [
  { id: 'default', label: 'Default', px: 15 },
  { id: 'small', label: 'Small', px: 12 },
  { id: 'big', label: 'Big', px: 19 },
];

export function getPdfFontOption(fontId?: PdfFontId): PdfFontOption {
  return PDF_FONT_OPTIONS.find((f) => f.id === fontId) ?? PDF_FONT_OPTIONS[0];
}

interface LoadedImage {
  dataUrl: string;
  image: HTMLImageElement;
  width: number;
  height: number;
}

async function loadImageAsset(src: string): Promise<LoadedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        canvas.width = Math.round(img.naturalWidth * scale);
        canvas.height = Math.round(img.naturalHeight * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          dataUrl: canvas.toDataURL('image/jpeg', 0.9),
          image: img,
          width: canvas.width,
          height: canvas.height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function buildFont(
  fontOption: PdfFontOption,
  sizePx: number,
  options: { weight?: number; italic?: boolean; role?: 'display' | 'body' } = {},
): string {
  const style = options.italic ? 'italic ' : '';
  const rawWeight = options.weight ?? 400;
  const weight = fontOption.supportsBold ? rawWeight : 400;
  const family = options.role === 'display' ? fontOption.displayCssFamily : fontOption.bodyCssFamily;
  return `${style}${weight} ${sizePx}px ${family}`;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const sections = text.split('\n');
  const lines: string[] = [];

  for (const section of sections) {
    const words = section.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let currentLine = words[0];

    for (let i = 1; i < words.length; i += 1) {
      const word = words[i];
      const candidate = `${currentLine} ${word}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = word;
      }
    }
    lines.push(currentLine);
  }

  return lines.length > 0 ? lines : [''];
}

async function ensurePdfFontsLoaded(fontOption: PdfFontOption): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    const loads: Promise<unknown>[] = [document.fonts.ready];
    if (fontOption.preloadFamilies) {
      for (const spec of fontOption.preloadFamilies) {
        loads.push(document.fonts.load(spec));
      }
    }
    loads.push(document.fonts.load('800 42px "Raleway"'));
    await Promise.allSettled(loads);
  } catch {
    // Proceed cleanly with system fallback fonts if font loading settles with errors
  }
}

async function renderFullPageCoverOverlay(
  coverSrc: string,
  bookNumber: 1 | 2 | 3 | 4 | 5,
  editionLabel: string,
  fontOption: PdfFontOption,
  chapterCount: number,
): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        // 2x A4 portrait canvas (595.28 x 841.89 pt)
        const w = 1190;
        const h = 1684;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }

        // Fill edge-to-edge full A4 page using cover scaling
        const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
        const drawW = img.naturalWidth * scale;
        const drawH = img.naturalHeight * scale;
        const drawX = (w - drawW) / 2;
        const drawY = (h - drawH) / 2;
        ctx.drawImage(img, drawX, drawY, drawW, drawH);

        // Soft dark gradient scrim at top for white title contrast in front of photo
        const topGrad = ctx.createLinearGradient(0, 0, 0, 520);
        topGrad.addColorStop(0, 'rgba(15, 13, 12, 0.72)');
        topGrad.addColorStop(0.58, 'rgba(15, 13, 12, 0.34)');
        topGrad.addColorStop(1, 'rgba(15, 13, 12, 0)');
        ctx.fillStyle = topGrad;
        ctx.fillRect(0, 0, w, 520);

        // Subtle dark gradient scrim along bottom edge for quiet edition footer
        const bottomGrad = ctx.createLinearGradient(0, h - 220, 0, h);
        bottomGrad.addColorStop(0, 'rgba(15, 13, 12, 0)');
        bottomGrad.addColorStop(1, 'rgba(15, 13, 12, 0.62)');
        ctx.fillStyle = bottomGrad;
        ctx.fillRect(0, h - 220, w, 220);

        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 3;

        // Eyebrow label
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.font = buildFont(fontOption, 24, { weight: 600, role: 'display' });
        const eyebrow = `BOOK ${bookNumber}  ·  CHAPTERS 1–${chapterCount}`;
        ctx.fillText(eyebrow, w / 2, 118);

        // Main Title in front of the photo
        ctx.fillStyle = '#FFFFFF';
        ctx.font = buildFont(fontOption, 84, { weight: 800, role: 'display' });
        ctx.fillText('OSCAR JONES', w / 2, 214);

        // Subtle divider line
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(w / 2 - 120, 246);
        ctx.lineTo(w / 2 + 120, 246);
        ctx.stroke();

        // Subtitle
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 2;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.font = buildFont(fontOption, 28, { weight: 500, role: 'display' });
        const subtitle =
          bookNumber === 5
            ? 'The Secret Room, Pipe Escape & A New Principal'
            : bookNumber === 4
              ? 'Joining Moonspire Intermediate & The First Day of School'
              : bookNumber === 3
                ? 'Moonspire Magic, The Five-Storey Castle & Home Before Dark'
                : bookNumber === 2
                  ? 'The Spiky Forest Rescue & An Ellery Broadway Christmas'
                  : 'From Ellery & Auckland to Moonspire, Copperville & Nightbramble';
        ctx.fillText(subtitle, w / 2, 294);

        // Bottom edition line
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = buildFont(fontOption, 22, { weight: 500, role: 'display' });
        ctx.fillText(editionLabel, w / 2, h - 64);

        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = coverSrc;
  });
}

export interface PdfOptions {
  showImages?: boolean;
  storyMode?: StoryMode;
  bookNumber?: 1 | 2 | 3 | 4 | 5;
  fontId?: PdfFontId;
  fontSizePx?: number;
  pagesPerSheet?: 1 | 2;
  mode?: 'download' | 'print';
}

export async function generateBookPdf(
  onProgress?: (step: number, total: number, status: string) => void,
  options: PdfOptions = {},
): Promise<void> {
  const showImages = options.showImages ?? true;
  const storyMode: StoryMode = options.storyMode ?? 'original';
  const bookNumber: 1 | 2 | 3 | 4 | 5 = options.bookNumber ?? 1;
  const fontOption = getPdfFontOption(options.fontId);
  const rawSize = Number(options.fontSizePx);
  const bodySizePx = Number.isFinite(rawSize) ? Math.min(32, Math.max(9, rawSize)) : 15;
  const pagesPerSheet: 1 | 2 = options.pagesPerSheet === 2 ? 2 : 1;
  const outputMode = options.mode ?? 'download';

  const bookChapters =
    bookNumber === 5
      ? BOOK5_CHAPTERS
      : bookNumber === 4
        ? BOOK4_CHAPTERS
        : bookNumber === 3
          ? BOOK3_CHAPTERS
          : bookNumber === 2
            ? BOOK2_CHAPTERS
            : CHAPTERS;
  const hasBookImages = showImages;
  const coverImageSrc =
    bookNumber === 5
      ? BOOK5_COVER_ILLUSTRATION.src
      : bookNumber === 4
        ? BOOK4_COVER_ILLUSTRATION.src
        : bookNumber === 3
          ? BOOK3_COVER_ILLUSTRATION.src
          : bookNumber === 2
            ? BOOK2_COVER_ILLUSTRATION.src
            : COVER_ILLUSTRATION.src;

  await ensurePdfFontsLoaded(fontOption);

  const doc = new jsPDF({
    orientation: pagesPerSheet === 2 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const sheetWidth = doc.internal.pageSize.getWidth(); // 595.28 (1-up) or 841.89 (2-up)
  const sheetHeight = doc.internal.pageSize.getHeight(); // 841.89 (1-up) or 595.28 (2-up)
  const slotWidth = pagesPerSheet === 2 ? sheetWidth / 2 : sheetWidth;

  // Reusable 2x print-DPI A4 portrait canvas (1190 x 1684) for crisp custom-font rendering
  const SCALE = 2;
  const canvasW = 1190;
  const canvasH = 1684;
  const marginX = 56 * SCALE; // 112
  const contentWidth = canvasW - marginX * 2; // 966
  const topY = 64 * SCALE; // 128
  const bottomLimit = canvasH - 54 * SCALE; // 1576

  const pageCanvas = document.createElement('canvas');
  pageCanvas.width = canvasW;
  pageCanvas.height = canvasH;
  const ctx = pageCanvas.getContext('2d')!;

  let logicalPageIndex = 0;

  const appendLogicalPageDataUrl = (dataUrl: string) => {
    if (pagesPerSheet === 1) {
      if (logicalPageIndex > 0) {
        doc.addPage();
      }
      doc.addImage(dataUrl, 'JPEG', 0, 0, sheetWidth, sheetHeight);
    } else {
      const slot = logicalPageIndex % 2; // 0 = left half, 1 = right half
      if (slot === 0) {
        if (logicalPageIndex > 0) {
          doc.addPage();
        }
        doc.setFillColor(251, 249, 245);
        doc.rect(0, 0, sheetWidth, sheetHeight, 'F');
      }
      const x = slot === 0 ? 0 : slotWidth;
      doc.addImage(dataUrl, 'JPEG', x, 0, slotWidth, sheetHeight);
      // Clean center divider between Left | Right halves
      doc.setDrawColor(214, 206, 190);
      doc.setLineWidth(0.75);
      doc.line(slotWidth, 0, slotWidth, sheetHeight);
    }
    logicalPageIndex += 1;
  };

  const flushCanvasPage = () => {
    appendLogicalPageDataUrl(pageCanvas.toDataURL('image/jpeg', 0.88));
  };

  const paintPaperBackground = () => {
    ctx.fillStyle = '#FBF9F5';
    ctx.fillRect(0, 0, canvasW, canvasH);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
  };

  const totalSteps = bookChapters.length + 2;
  onProgress?.(
    1,
    totalSteps,
    hasBookImages ? 'Preparing full-page cover & illustrations...' : 'Preparing edition...',
  );

  // Preload unique illustrations only when images are enabled
  const imageCache = new Map<string, LoadedImage>();
  if (hasBookImages) {
    const imagePaths = new Set<string>([coverImageSrc]);
    bookChapters.forEach((ch) => {
      if (ch.illustration) imagePaths.add(ch.illustration.src);
    });

    await Promise.all(
      Array.from(imagePaths).map(async (src) => {
        const loaded = await loadImageAsset(src);
        if (loaded) imageCache.set(src, loaded);
      }),
    );
  }

  const editionLabel =
    bookNumber === 5
      ? 'Book 5 · Aaron L.'
      : bookNumber === 4
        ? 'Book 4 · Aaron L.'
        : bookNumber === 3
          ? 'Book 3 · Aaron L.'
          : bookNumber === 2
            ? 'Book 2 · Aaron L.'
            : storyMode === 'original'
              ? 'FIRST EDITION · Aaron L.'
              : 'Aaron L.';

  // Page 1: Full-Bleed Cover Photo with Title in Front (or clean ink page if text-only)
  let renderedFullCover = false;
  if (hasBookImages) {
    const fullCoverDataUrl = await renderFullPageCoverOverlay(
      coverImageSrc,
      bookNumber,
      editionLabel,
      fontOption,
      bookChapters.length,
    );
    if (fullCoverDataUrl) {
      appendLogicalPageDataUrl(fullCoverDataUrl);
      renderedFullCover = true;
    }
  }

  if (!renderedFullCover) {
    paintPaperBackground();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#78716C';
    ctx.font = buildFont(fontOption, 24, { weight: 600, role: 'display' });
    ctx.fillText(`BOOK ${bookNumber}  ·  CHAPTERS 1–${bookChapters.length}`, canvasW / 2, 650);
    ctx.fillStyle = '#1C1917';
    ctx.font = buildFont(fontOption, 72, { weight: 800, role: 'display' });
    ctx.fillText('OSCAR JONES', canvasW / 2, 728);
    ctx.fillStyle = '#645F58';
    ctx.font = buildFont(fontOption, 24, { italic: true });
    ctx.fillText(editionLabel, canvasW / 2, 792);
    flushCanvasPage();
  }

  // In 2-page landscape spreads, Sheet 1 is COVER (left) | Just GREEN OJ (right)
  if (pagesPerSheet === 2) {
    paintPaperBackground();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#00583A';
    ctx.font = buildFont(fontOption, 92, { weight: 800, role: 'display' });
    ctx.fillText('OJ', canvasW / 2, canvasH / 2);
    flushCanvasPage();
  }

  // Page 2: Table of Contents (clean dark ink — no green boxes or headings)
  paintPaperBackground();
  ctx.fillStyle = '#1C1917';
  ctx.font = buildFont(fontOption, 36, { weight: 700, role: 'display' });
  ctx.fillText('Table of Contents', marginX, 132);
  ctx.strokeStyle = '#D6CEBE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, 152);
  ctx.lineTo(canvasW - marginX, 152);
  ctx.stroke();

  let tocY = 208;
  let lastPart = '';
  for (const ch of bookChapters) {
    if (ch.part !== lastPart) {
      lastPart = ch.part;
      tocY += 16;
      ctx.fillStyle = '#78716C';
      ctx.font = buildFont(fontOption, 20, { italic: true });
      ctx.fillText(ch.part.toUpperCase(), marginX, tocY);
      tocY += 32;
    }

    ctx.fillStyle = '#1C1917';
    ctx.font = buildFont(fontOption, 22, { weight: 700 });
    ctx.fillText(`Chapter ${String(ch.number).padStart(2, '0')}`, marginX, tocY);

    ctx.font = buildFont(fontOption, 22);
    ctx.fillText(ch.title, marginX + 142, tocY);

    tocY += 42;
  }
  flushCanvasPage();

  // Chapters 1-20: Title, Fig, and Text only (no green banners)
  let pageCount = 2;
  const startNewChapterPage = (chNum: number, chTitle: string) => {
    pageCount += 1;
    paintPaperBackground();

    ctx.fillStyle = '#78716C';
    ctx.font = buildFont(fontOption, 17, { italic: true });
    ctx.textAlign = 'left';
    ctx.fillText(
      bookNumber === 5
        ? 'Oscar Jones · Book 5'
        : bookNumber === 4
          ? 'Oscar Jones · Book 4'
          : bookNumber === 3
            ? 'Oscar Jones · Book 3'
            : bookNumber === 2
              ? 'Oscar Jones · Book 2'
              : 'Oscar Jones',
      marginX,
      68,
    );
    ctx.textAlign = 'right';
    ctx.fillText(`Chapter ${chNum} · ${chTitle}`, canvasW - marginX, 68);

    ctx.strokeStyle = '#E1DCD2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(marginX, 80);
    ctx.lineTo(canvasW - marginX, 80);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(marginX, canvasH - 80);
    ctx.lineTo(canvasW - marginX, canvasH - 80);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.font = buildFont(fontOption, 18);
    ctx.fillStyle = '#78716C';
    ctx.fillText(`${pageCount}`, canvasW / 2, canvasH - 48);
    ctx.textAlign = 'left';
  };

  // Scale body font cleanly from user px setting (15 px -> 22.5 canvas px = 11.25 pt on A4)
  const bodyFontCanvasPx = Math.round(bodySizePx * 1.5);
  const lineHeight = Math.round(bodyFontCanvasPx * 1.52);
  const paraGap = Math.round(bodyFontCanvasPx * 0.62);

  for (let idx = 0; idx < bookChapters.length; idx++) {
    const ch = bookChapters[idx];
    onProgress?.(idx + 2, totalSteps, `Typesetting Chapter ${ch.number}: ${ch.title}...`);

    startNewChapterPage(ch.number, ch.title);
    let y = topY;

    // Clean typographic chapter header (no green box)
    ctx.fillStyle = '#78716C';
    ctx.font = buildFont(fontOption, 19, { weight: 600, role: 'display' });
    ctx.fillText(
      `CHAPTER ${String(ch.number).padStart(2, '0')}  ·  ${ch.location.toUpperCase()}`,
      marginX,
      y + 12,
    );

    let titleFontSize = Math.max(34, Math.min(48, Math.round(bodyFontCanvasPx * 1.9)));
    ctx.fillStyle = '#1C1917';
    ctx.font = buildFont(fontOption, titleFontSize, { weight: 700, role: 'display' });
    while (ctx.measureText(ch.title).width > contentWidth && titleFontSize > 24) {
      titleFontSize -= 2;
      ctx.font = buildFont(fontOption, titleFontSize, { weight: 700, role: 'display' });
    }
    ctx.fillText(ch.title, marginX, y + 66);

    const dividerY = y + 88;
    ctx.strokeStyle = '#D6CEBE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, dividerY);
    ctx.lineTo(canvasW - marginX, dividerY);
    ctx.stroke();

    y = dividerY + 34;

    // Chapter Illustration (Fig.)
    if (hasBookImages && ch.illustration) {
      const loaded = imageCache.get(ch.illustration.src);
      if (loaded) {
        const targetW = ch.illustration.aspect === '3:4' ? 480 : 760;
        const targetH = Math.round((targetW * loaded.height) / loaded.width);
        const imgX = Math.round((canvasW - targetW) / 2);

        ctx.strokeStyle = '#D6CEBE';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(imgX - 4, y - 4, targetW + 8, targetH + 8);
        ctx.drawImage(loaded.image, imgX, y, targetW, targetH);
        y += targetH + 26;

        ctx.fillStyle = '#645F58';
        ctx.font = buildFont(fontOption, 18, { italic: true });
        const capLines = wrapCanvasText(ctx, ch.illustration.caption, contentWidth - 40);
        ctx.textAlign = 'center';
        for (const capLine of capLines) {
          ctx.fillText(capLine, canvasW / 2, y);
          y += 24;
        }
        ctx.textAlign = 'left';
        y += 20;
      }
    }

    // Body prose in user-selected font & px size
    ctx.fillStyle = '#1C1917';
    ctx.font = buildFont(fontOption, bodyFontCanvasPx);

    const paragraphs = getChapterParagraphs(ch, storyMode);
    for (const para of paragraphs) {
      const wrapped = wrapCanvasText(ctx, para, contentWidth);
      for (const line of wrapped) {
        if (y + lineHeight > bottomLimit) {
          flushCanvasPage();
          startNewChapterPage(ch.number, ch.title);
          y = topY + 8;
          ctx.fillStyle = '#1C1917';
          ctx.font = buildFont(fontOption, bodyFontCanvasPx);
        }
        ctx.fillText(line, marginX, y);
        y += lineHeight;
      }
      y += paraGap;
    }

    flushCanvasPage();
  }

  const baseFilename =
    bookNumber === 5
      ? `Oscar-Jones-Book-5-Chapters-1-${BOOK5_CHAPTERS.length}`
      : bookNumber === 4
        ? 'Oscar-Jones-Book-4-Chapters-1-20'
        : bookNumber === 3
          ? 'Oscar-Jones-Book-3-Chapters-1-20'
          : bookNumber === 2
            ? 'Oscar-Jones-Book-2-Chapters-1-20'
            : 'Oscar-Jones-Chapters-1-20';
  const filename = `${baseFilename}${pagesPerSheet === 2 ? '-2-Pages' : ''}.pdf`;

  if (outputMode === 'print') {
    onProgress?.(totalSteps, totalSteps, 'Opening print dialog...');
    const blob = doc.output('blob');
    const blobUrl = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = blobUrl;
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        doc.save(filename);
      }
      setTimeout(() => {
        iframe.remove();
        URL.revokeObjectURL(blobUrl);
      }, 60_000);
    };
    document.body.appendChild(iframe);
  } else {
    onProgress?.(totalSteps, totalSteps, 'Saving PDF...');
    doc.save(filename);
  }
}
