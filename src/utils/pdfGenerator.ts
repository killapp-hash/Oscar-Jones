import { jsPDF } from 'jspdf';
import { CHAPTERS, COVER_ILLUSTRATION, getChapterParagraphs, type StoryMode } from '../data/chapters';
import { BOOK2_CHAPTERS, BOOK2_COVER_ILLUSTRATION } from '../data/book2Chapters';
import { BOOK3_CHAPTERS, BOOK3_COVER_ILLUSTRATION } from '../data/book3Chapters';

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

function sanitizeForPdfTimes(text: string): string {
  return text
    .replace(/ā/g, 'a')
    .replace(/Ā/g, 'A')
    .replace(/ē/g, 'e')
    .replace(/ī/g, 'i')
    .replace(/ō/g, 'o')
    .replace(/ū/g, 'u')
    .replace(/→/g, '->');
}

async function loadImageAsDataUrl(src: string): Promise<LoadedImage | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const maxDim = 1200;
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
          dataUrl: canvas.toDataURL('image/jpeg', 0.88),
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

async function renderFullPageCoverOverlay(
  coverSrc: string,
  bookNumber: 1 | 2 | 3,
  editionLabel: string,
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
        ctx.font = '600 24px "Raleway", sans-serif';
        const eyebrow =
          bookNumber === 3
            ? 'BOOK 3  ·  CHAPTERS 1–20'
            : bookNumber === 2
              ? 'BOOK 2  ·  CHAPTERS 1–20'
              : 'BOOK 1  ·  CHAPTERS 1–20';
        ctx.fillText(eyebrow, w / 2, 118);

        // Main Title in front of the photo
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 84px "Raleway", sans-serif';
        const mainTitle =
          bookNumber === 3
            ? 'OSCAR JONES · BOOK 3'
            : bookNumber === 2
              ? 'OSCAR JONES · BOOK 2'
              : 'OSCAR JONES';
        ctx.fillText(mainTitle, w / 2, 214);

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
        ctx.font = '500 28px "Raleway", sans-serif';
        const subtitle =
          bookNumber === 3
            ? 'Moonspire Magic, The Five-Storey Castle & Home Before Dark'
            : bookNumber === 2
              ? 'The Spiky Forest Rescue & An Ellery Broadway Christmas'
              : 'From Ellery & Auckland to Moonspire, Copperville & Nightbramble';
        ctx.fillText(subtitle, w / 2, 294);

        // Bottom edition line
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.font = '500 22px "Raleway", sans-serif';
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

function renderCleanChapterHeader(
  chapterNum: number,
  title: string,
  location: string,
): string {
  const scale = 3;
  const w = 520;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);

  // Transparent background — crisp ink typography only (no green box or shapes)
  ctx.fillStyle = '#78716C';
  ctx.font = '600 10px "Raleway", sans-serif';
  ctx.fillText(`CHAPTER ${String(chapterNum).padStart(2, '0')}  ·  ${location.toUpperCase()}`, 0, 14);

  ctx.fillStyle = '#1C1917';
  let fontSize = 22;
  ctx.font = `700 ${fontSize}px "Raleway", sans-serif`;
  while (ctx.measureText(title).width > w && fontSize > 14) {
    fontSize -= 1;
    ctx.font = `700 ${fontSize}px "Raleway", sans-serif`;
  }
  ctx.fillText(title, 0, 44);

  ctx.strokeStyle = '#D6CEBE';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, h - 4);
  ctx.lineTo(w, h - 4);
  ctx.stroke();

  return canvas.toDataURL('image/png');
}

export interface PdfOptions {
  showImages?: boolean;
  storyMode?: StoryMode;
  bookNumber?: 1 | 2 | 3;
}

export async function generateBookPdf(
  onProgress?: (step: number, total: number, status: string) => void,
  options: PdfOptions = {},
): Promise<void> {
  const showImages = options.showImages ?? true;
  const storyMode: StoryMode = options.storyMode ?? 'original';
  const bookNumber: 1 | 2 | 3 = options.bookNumber ?? 1;
  const bookChapters =
    bookNumber === 3 ? BOOK3_CHAPTERS : bookNumber === 2 ? BOOK2_CHAPTERS : CHAPTERS;
  const hasBookImages = showImages;
  const coverImageSrc =
    bookNumber === 3
      ? BOOK3_COVER_ILLUSTRATION.src
      : bookNumber === 2
        ? BOOK2_COVER_ILLUSTRATION.src
        : COVER_ILLUSTRATION.src;

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89
  const marginX = 56;
  const contentWidth = pageWidth - marginX * 2;
  const topY = 58;
  const bottomLimit = pageHeight - 54;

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
        const loaded = await loadImageAsDataUrl(src);
        if (loaded) imageCache.set(src, loaded);
      }),
    );
  }

  const editionLabel =
    bookNumber === 3
      ? 'Book 3 · Complete Chapters 1–20'
      : bookNumber === 2
        ? 'Book 2 · Complete Chapters 1–20'
        : storyMode === 'original'
          ? 'Original Story Edition (Chapters 1–12 Original · Chapters 13–20 Continuation)'
          : 'Edited Edition · New Zealand English';

  // Page 1: Full-Bleed Cover Photo with Title in Front (or clean ink page if text-only)
  let renderedFullCover = false;
  if (hasBookImages) {
    const fullCoverDataUrl = await renderFullPageCoverOverlay(
      coverImageSrc,
      bookNumber,
      editionLabel,
    );
    if (fullCoverDataUrl) {
      doc.addImage(fullCoverDataUrl, 'JPEG', 0, 0, pageWidth, pageHeight);
      renderedFullCover = true;
    }
  }

  if (!renderedFullCover) {
    doc.setFillColor(251, 249, 245);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setFont('times', 'bold');
    doc.setFontSize(34);
    doc.setTextColor(28, 25, 23);
    doc.text(
      bookNumber === 3 ? 'OSCAR JONES · BOOK 3' : bookNumber === 2 ? 'OSCAR JONES · BOOK 2' : 'OSCAR JONES',
      pageWidth / 2,
      360,
      { align: 'center' },
    );
    doc.setFont('times', 'italic');
    doc.setFontSize(12);
    doc.setTextColor(100, 95, 88);
    doc.text(editionLabel, pageWidth / 2, 396, { align: 'center' });
  }

  // Page 2: Table of Contents (clean dark ink — no green boxes or headings)
  doc.addPage();
  doc.setFillColor(251, 249, 245);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');

  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(28, 25, 23);
  doc.text('Table of Contents', marginX, 66);
  doc.setDrawColor(214, 206, 190);
  doc.line(marginX, 76, pageWidth - marginX, 76);

  let tocY = 104;
  let lastPart = '';
  for (const ch of bookChapters) {
    if (ch.part !== lastPart) {
      lastPart = ch.part;
      tocY += 8;
      doc.setFont('times', 'italic');
      doc.setFontSize(10);
      doc.setTextColor(120, 113, 108);
      doc.text(ch.part.toUpperCase(), marginX, tocY);
      tocY += 16;
    }

    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(28, 25, 23);
    doc.text(`Chapter ${String(ch.number).padStart(2, '0')}`, marginX, tocY);

    doc.setFont('times', 'normal');
    doc.text(sanitizeForPdfTimes(ch.title), marginX + 68, tocY);

    tocY += 21;
  }

  // Chapters 1-20: Title, Fig, and Text only (no green banners)
  let pageCount = 2;
  const addRunningHeaderFooter = (chNum: number, chTitle: string) => {
    pageCount += 1;
    doc.setFillColor(251, 249, 245);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');

    doc.setFont('times', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(120, 113, 108);
    doc.text(
      bookNumber === 3
        ? 'Oscar Jones · Book 3'
        : bookNumber === 2
          ? 'Oscar Jones · Book 2'
          : 'Oscar Jones',
      marginX,
      34,
    );
    doc.text(`Chapter ${chNum} · ${sanitizeForPdfTimes(chTitle)}`, pageWidth - marginX, 34, { align: 'right' });
    doc.setDrawColor(225, 220, 210);
    doc.line(marginX, 40, pageWidth - marginX, 40);

    doc.line(marginX, pageHeight - 40, pageWidth - marginX, pageHeight - 40);
    doc.setFont('times', 'normal');
    doc.setFontSize(9);
    doc.text(`${pageCount}`, pageWidth / 2, pageHeight - 24, { align: 'center' });
  };

  for (let idx = 0; idx < bookChapters.length; idx++) {
    const ch = bookChapters[idx];
    onProgress?.(idx + 2, totalSteps, `Typesetting Chapter ${ch.number}: ${ch.title}...`);

    doc.addPage();
    addRunningHeaderFooter(ch.number, ch.title);

    let y = topY;

    // Clean typographic chapter title (no green box)
    const headerImg = renderCleanChapterHeader(ch.number, ch.title, ch.location);
    const headerH = (contentWidth * 64) / 520;
    doc.addImage(headerImg, 'PNG', marginX, y, contentWidth, headerH);
    y += headerH + 16;

    // Chapter Illustration (Fig.)
    if (hasBookImages && ch.illustration) {
      const loaded = imageCache.get(ch.illustration.src);
      if (loaded) {
        const targetW = ch.illustration.aspect === '3:4' ? 240 : 380;
        const targetH = (targetW * loaded.height) / loaded.width;
        const imgX = (pageWidth - targetW) / 2;
        doc.setDrawColor(214, 206, 190);
        doc.setLineWidth(0.75);
        doc.rect(imgX - 2, y - 2, targetW + 4, targetH + 4);
        doc.addImage(loaded.dataUrl, 'JPEG', imgX, y, targetW, targetH);
        y += targetH + 13;

        doc.setFont('times', 'italic');
        doc.setFontSize(9);
        doc.setTextColor(100, 95, 88);
        const capLines = doc.splitTextToSize(
          sanitizeForPdfTimes(ch.illustration.caption),
          contentWidth - 20,
        );
        doc.text(capLines, pageWidth / 2, y, { align: 'center' });
        y += capLines.length * 12 + 12;
      }
    }

    // Body prose in classic Times serif
    doc.setFont('times', 'normal');
    doc.setFontSize(11.5);
    doc.setTextColor(28, 25, 23);
    const lineHeight = 17.5;

    const paragraphs = getChapterParagraphs(ch, storyMode);
    for (const para of paragraphs) {
      const wrapped = doc.splitTextToSize(sanitizeForPdfTimes(para), contentWidth);
      for (const line of wrapped) {
        if (y + lineHeight > bottomLimit) {
          doc.addPage();
          addRunningHeaderFooter(ch.number, ch.title);
          y = topY + 4;
          doc.setFont('times', 'normal');
          doc.setFontSize(11.5);
          doc.setTextColor(28, 25, 23);
        }
        doc.text(line, marginX, y);
        y += lineHeight;
      }
      y += 7;
    }
  }

  onProgress?.(totalSteps, totalSteps, 'Saving PDF...');
  doc.save(
    bookNumber === 3
      ? 'Oscar-Jones-Book-3-Chapters-1-20.pdf'
      : bookNumber === 2
        ? 'Oscar-Jones-Book-2-Chapters-1-20.pdf'
        : 'Oscar-Jones-Chapters-1-20.pdf',
  );
}
