import { useState } from 'react';
import { BookOpen, Calendar, ChevronDown, ChevronUp, List } from 'lucide-react';
import { getUiStrings, type LanguageCode } from '../data/languages';

interface AboutAuthorViewProps {
  language: LanguageCode;
  onOpenReader: () => void;
  onOpenContents: () => void;
}

const AUTHOR_PLAN_ITEMS = [
  { book: 'BOOK 1', note: 'Published November' },
  { book: 'BOOK 2', note: '(XMAS Special) Published 26th December' },
  { book: 'BOOK 3', note: 'Complete 20/20 Chapters available' },
  { book: 'BOOK 4', note: 'Complete 20/20 Chapters available (Moonspire Intermediate)' },
  { book: 'BOOK 5', note: '15/20 Chapters complete' },
  { book: 'BOOK 6', note: 'Coming Soon!' },
  { book: 'BOOK 7', note: 'Coming Soon!' },
];

export function AboutAuthorView({
  language,
  onOpenReader,
  onOpenContents,
}: AboutAuthorViewProps) {
  const [showPlan, setShowPlan] = useState(false);
  const t = getUiStrings(language);

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="border-b border-stone-200 dark:border-stone-800 pb-8 mb-10">
        <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400 mb-3">
          {t.aboutTheAuthorEyebrow}
        </p>
        <div className="bg-[#00583A] text-white rounded-lg p-1.5 max-w-2xl">
          <div className="border border-white/80 rounded-[5px] px-5 py-4 sm:px-6 sm:py-5">
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.1]">
              Aaron
            </h1>
            <p className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-white/85 mt-2">
              {t.authorLocation}
            </p>
          </div>
        </div>
      </div>

      <article className="max-w-2xl">
        <div className="space-y-5 font-serif text-[18px] leading-[1.82] text-stone-800 dark:text-stone-200">
          <p className="chapter-drop-cap text-pretty">{t.authorBio1}</p>
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={() => setShowPlan((prev) => !prev)}
            aria-expanded={showPlan}
            aria-controls="authors-plan-panel"
            className="px-4 py-2.5 rounded-md border border-[#00583A]/40 dark:border-emerald-500/40 bg-white dark:bg-stone-900/70 hover:border-[#00583A] dark:hover:border-emerald-400 font-display text-xs font-semibold text-[#00583A] dark:text-emerald-400 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Calendar className="w-4 h-4" />
            {showPlan ? t.hideAuthorPlan : t.seeAuthorPlan}
            {showPlan ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showPlan && (
            <div
              id="authors-plan-panel"
              className="mt-5 bg-white dark:bg-stone-900/70 border border-stone-200 dark:border-stone-800 rounded-lg p-6 sm:p-7"
            >
              <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400 mb-2">
                {t.authorPlanTitle}
              </p>
              <p className="font-serif text-base leading-relaxed text-stone-800 dark:text-stone-200 mb-5">
                {t.authorPlanIntro}
              </p>

              <ul className="divide-y divide-stone-200 dark:divide-stone-800 border-y border-stone-200 dark:border-stone-800">
                {AUTHOR_PLAN_ITEMS.map((item) => (
                  <li
                    key={item.book}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-4"
                  >
                    <span className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#00583A] dark:text-emerald-400 shrink-0 w-20 tabular-nums">
                      {item.book}
                    </span>
                    <span className="font-serif text-base text-stone-800 dark:text-stone-200">
                      {item.note}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="font-serif italic text-sm text-stone-600 dark:text-stone-400 mt-5">
                {t.authorPlanThanks}
              </p>
            </div>
          )}
        </div>
      </article>

      <div className="mt-12 pt-6 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onOpenReader}
          className="px-5 py-2.5 rounded-md bg-[#00583A] hover:bg-[#00442D] text-white font-display text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <BookOpen className="w-4 h-4" />
          {t.openReader}
        </button>
        <button
          type="button"
          onClick={onOpenContents}
          className="px-4 py-2.5 rounded-md border border-stone-300 dark:border-stone-700 hover:border-stone-500 font-display text-xs font-semibold text-stone-700 dark:text-stone-300 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
        >
          <List className="w-4 h-4" />
          {t.tableOfContents}
        </button>
      </div>
    </section>
  );
}
