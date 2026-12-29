import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { ResilientImage } from './ResilientImage';

type BookNumber = 1 | 2 | 3 | 4 | 5;

interface CharactersViewProps {
  showImages: boolean;
  onSelectChapter: (chapterNumber: number, book: BookNumber) => void;
}

interface CharacterEntry {
  name: string;
  initials: string;
  role: string;
  home: string;
  books: BookNumber[];
  description: string;
  highlights: string;
  portrait?: string;
  portraitAlt?: string;
  firstAppearance: { book: BookNumber; chapter: number; label: string };
}

const CHARACTERS: CharacterEntry[] = [
  {
    name: 'Oscar Jones',
    initials: 'OJ',
    role: 'Age 11 · Main Explorer',
    home: 'Ellery, New Zealand',
    books: [1, 2, 3, 4, 5],
    description:
      'Blonde-haired, curious, and always ready for a trip through a hidden doorway. Oscar wears ordinary clothes—a dark blue Oxford shirt and black shorts—loves road trips and pizza, and keeps the secret of the Blue Portal safe.',
    highlights: 'Emerald Broom · Rusty patterned wand · Route 1 copper mini bus',
    portrait: '/src/assets/images/oscar_solo_rooftop_broom_1798325901426.jpg',
    portraitAlt: 'Blonde-haired Oscar in a dark blue Oxford shirt and black shorts flying solo on his Emerald Broom over Moonspire’s rooftops toward the clock tower and viaduct.',
    firstAppearance: { book: 1, chapter: 2, label: 'Book 1 · Ch. 2' },
  },
  {
    name: 'Albert McNeil',
    initials: 'AM',
    role: 'Age 12 · Year 7/8 Wizard',
    home: 'Moonspire Region (Five-Storey Castle)',
    books: [3, 4, 5],
    description:
      'A friendly young wizard at Moonspire Intermediate who wears his black ST. GERMAIN hoodie every day now that the principal got rid of school uniforms permanently because kids complained they were uncomfortable. He built the secret Blue Portal under Ander’s Books and lives in a castle-looking five-storey stone home measuring 42.145 sqm on every floor.',
    highlights: 'Knows Skipikii!, Spray-Scrawl!, Stop-Point! (7.23s), and Green-Drop!',
    portrait: '/src/assets/images/albert_castle_broom_higher_smaller_1798338989250.jpg',
    portraitAlt: 'Albert McNeil wearing a dark ST. GERMAIN hoodie flying high on his wooden broomstick beside his five-storey stone castle home.',
    firstAppearance: { book: 3, chapter: 7, label: 'Book 3 · Ch. 7' },
  },
  {
    name: 'Danny Jones',
    initials: 'DJ',
    role: 'Age 8 · Oscar’s Little Brother',
    home: 'Ellery, New Zealand',
    books: [1, 2, 3, 4, 5],
    description:
      'Boundless energy, giant grins, and always asking Oscar for pocket money at Ander’s Books. Blonde-haired Danny wears a khaki zip-up jacket (jumper) and jean shorts, loves burgers and chips from Terracoat and BurgerFuel, collects toy buses, and treasures his glowing green 2027 lucky stone.',
    highlights: 'Reindeer-kid fan of the Broadway fire show · Lego bus collector',
    portrait: '/src/assets/images/char_danny_lego60478_clean_1798487868400.jpg',
    portraitAlt: 'Smiling blonde-haired eight-year-old Danny Jones in a khaki zip-up jacket (jumper) and jean shorts sitting on the rug in his bedroom partway through building the LEGO City 60478 Cement Mixer Truck, with its detached rear chute, grey wheelbarrow, numbered polybag, and instruction booklet around him.',
    firstAppearance: { book: 1, chapter: 2, label: 'Book 1 · Ch. 2' },
  },
  {
    name: 'Mr Jones',
    initials: 'MJ',
    role: 'Dad · Chef & Restaurant Owner',
    home: 'Ellery, New Zealand',
    books: [1, 2, 3, 4, 5],
    description:
      'Tall and broad with brown hair and a deep voice, Mr Jones wears a crisp black Oxford shirt, owns Terracoat restaurant, and loves oven-fired pizza so much the family home has three pizza ovens. He buys heaps of books even if he doesn’t finish most of them.',
    highlights: 'Terracoat owner · Fast pizza eater · Weekend walk leader',
    portrait: '/src/assets/images/char_mr_jones_1798485889181.jpg',
    portraitAlt: 'Brown-haired Mr Jones smiling in his crisp black Oxford shirt.',
    firstAppearance: { book: 1, chapter: 2, label: 'Book 1 · Ch. 2' },
  },
  {
    name: 'Mrs Jones',
    initials: 'SJ',
    role: 'Mum · Artist & Reader',
    home: 'Ellery, New Zealand',
    books: [1, 2, 3, 4, 5],
    description:
      'Tall, calm, and sharp-eyed with neatly tied-back blonde hair, jeans, and her brown Huffer t-shirt, Mrs Jones is an artist who actually reads every book she buys, listens to pop songs, helps at Terracoat, and gently keeps Mr Jones from booking the wrong hotel or eating too much junk food.',
    highlights: 'Painter · Book lover · Family trip planner',
    portrait: '/src/assets/images/char_mrs_jones_tied_hair_1798528141297.jpg',
    portraitAlt: 'Mrs Jones with neatly tied-back blonde hair smiling warmly in her brown Huffer t-shirt and jeans.',
    firstAppearance: { book: 1, chapter: 2, label: 'Book 1 · Ch. 2' },
  },
  {
    name: 'Mr Ander',
    initials: 'MA',
    role: 'Owner · Ander’s Books',
    home: 'Broadway, Ellery',
    books: [1, 2, 3, 4, 5],
    description:
      'The young, blonde-haired, spectacled owner of Ellery’s narrow two-storey castle-shaped bookshop, usually seen in a petrol blue Barkers Hylton peached polo shirt. Above ground it smells of crisp paperbacks and stationery; down its hidden cellar stairs glows the secret sapphire-blue portal to Moonspire.',
    highlights: 'Petrol blue polo · Two-storey castle bookshop · Blue Portal gateway',
    portrait: '/src/assets/images/char_mr_ander_fun_book_1798529180155.jpg',
    portraitAlt: 'Young blonde-haired Mr Ander laughing warmly in his petrol blue peached cotton polo shirt and thin round glasses, holding an open book while grabbing another off the shelf inside Ander’s Books.',
    firstAppearance: { book: 1, chapter: 1, label: 'Book 1 · Ch. 1' },
  },
  {
    name: 'Inspector Bramwell',
    initials: 'IB',
    role: 'Lead Officer · Nightbramble Police',
    home: 'Nightbramble',
    books: [1],
    description:
      'A brisk, good-natured police officer in a navy cloak and brass-buttoned helmet. He teams up with Oscar to round up Nightbramble’s noisy ghosts and zombies—and kindly lets Oscar sleep in his cosy spare room in Book 1 Chapter 16.',
    highlights: 'Navy cloak & brass helmet · Hosts Oscar overnight',
    firstAppearance: { book: 1, chapter: 14, label: 'Book 1 · Ch. 14' },
  },
  {
    name: 'Albert (Comic Shop)',
    initials: 'AC',
    role: 'Shopkeeper · Comic Shop',
    home: 'Ravenspire Street, Moonspire',
    books: [1],
    description:
      'A notoriously grumpy comic shop owner on Ravenspire Street right near the Copper Line stop—completely separate from twelve-year-old wizard Albert McNeil!',
    highlights: 'Ravenspire Street (not Copperville) · Rare comics',
    firstAppearance: { book: 1, chapter: 10, label: 'Book 1 · Ch. 10' },
  },
  {
    name: 'Constable Briggs',
    initials: 'CB',
    role: 'Officer · Nightbramble Police',
    home: 'Nightbramble',
    books: [2],
    description:
      'Warm-hearted Nightbramble officer who enlists Oscar’s sharp throwing arm to clear The Spiky Forest using throwable cyan Fizz-Copper Solvent potion flasks.',
    highlights: 'Tin-bucket aim coach · Spiky Forest rescue',
    firstAppearance: { book: 2, chapter: 4, label: 'Book 2 · Ch. 4' },
  },
  {
    name: 'Constable Finch',
    initials: 'CF',
    role: 'Officer · Nightbramble Police',
    home: 'Nightbramble',
    books: [2],
    description:
      'Steady partner alongside Constable Briggs who remembers when The Spiky Forest was Nightbramble’s prettiest Sunday walking track and cheers once the trail is safe again.',
    highlights: 'Trail guardian · Safe-distance strategist',
    firstAppearance: { book: 2, chapter: 4, label: 'Book 2 · Ch. 4' },
  },
  {
    name: 'Fire-Show Performer',
    initials: 'FP',
    role: 'Broadway Entertainer',
    home: 'Touring · Ellery Events',
    books: [2, 3],
    description:
      'A tall performer in a black-and-gold cloak with a half-moon tattoo on his wrist. He dazzles Ellery beside the sealed railway station at the Christmas Party—and comes straight back for New Year’s Eve 2026!',
    highlights: 'Twin fire hoops & poi · Calls Danny “reindeer kid”',
    portrait: '/src/assets/images/bk2_ch15_fire_show_ellery_1798484175873.jpg',
    portraitAlt: 'The fire-show performer twirling fire beside Ellery’s sealed red-and-white station on Broadway.',
    firstAppearance: { book: 2, chapter: 15, label: 'Book 2 · Ch. 15' },
  },
  {
    name: 'The Moonspire Magpie',
    initials: 'MM',
    role: 'Cheeky Wand Thief',
    home: 'Moonspire Rooftops',
    books: [3],
    description:
      'A bold black-and-white bird that swoops past the Floor 4 window of Albert’s five-storey castle and flies off with Oscar’s rusty patterned wand—until Albert’s Skipikii! spell makes it drop it straight onto the cobblestones.',
    highlights: 'Outsmarted by Skipikii! and a circle with a number two',
    firstAppearance: { book: 3, chapter: 13, label: 'Book 3 · Ch. 13' },
  },
  {
    name: 'Mr. Stinger',
    initials: 'MS',
    role: 'Teacher · Maths & English',
    home: 'Moonspire Intermediate · Class 7-8B',
    books: [4, 5],
    description:
      'A grumpy, strict teacher in a dark grey tweed jacket and round glasses who tries to ban all normal stationery and make Class 7-8B use chippys and wands instead—even though he only teaches Maths and English!',
    highlights: 'Strict homeroom teacher · Takes gel pens and highlighters',
    portrait: '/src/assets/images/book4_mr_stinger_pe_1798442691489.jpg',
    portraitAlt: 'Grumpy teacher Mr. Stinger collecting colourful stationery into a crate while laying out chippys in front of the Class 7-8B timetable.',
    firstAppearance: { book: 4, chapter: 7, label: 'Book 4 · Ch. 7' },
  },
  {
    name: 'Mrs. Hills',
    initials: 'MH',
    role: 'Teacher · All Magic Subjects',
    home: 'Moonspire Intermediate · Class 7-8B',
    books: [4, 5],
    description:
      'A kind, cheerful teacher in an olive knit cardigan who teaches Broom Care, Room Spells, Quick Fixes, Yard Rules, Potions, PE, and The Ultimate Wand Guide. She saves Day 1 by handing everyone’s stationery right back.',
    highlights: 'Returns confiscated pencil cases · Makes magic fun and easy',
    portrait: '/src/assets/images/book4_mrs_hills_return_1798435895533.jpg',
    portraitAlt: 'Smiling teacher Mrs. Hills handing colourful pencil cases and gel pens back to Oscar and Albert in their castle classroom.',
    firstAppearance: { book: 4, chapter: 10, label: 'Book 4 · Ch. 10' },
  },
  {
    name: 'Jessica',
    initials: 'JE',
    role: 'Classmate · Class 7-8B',
    home: 'Moonspire Intermediate',
    books: [4],
    description:
      'A friendly Class 7-8B classmate with bright orange hair who wears a yellow hoodie, laughs about her tricky teacup in Quick Fixes, sits with Oscar and Albert at Lunchtime, and joins in the sunny Lunch Play soccer match.',
    highlights: 'Orange hair · Yellow hoodie · Lunch Play defender',
    portrait: '/src/assets/images/char_jessica_orange_hair_1798529180732.jpg',
    portraitAlt: 'Smiling fair-skinned Class 7-8B classmate Jessica with bright orange hair in a ponytail, wearing a yellow hoodie and backpack outside Moonspire Intermediate.',
    firstAppearance: { book: 4, chapter: 15, label: 'Book 4 · Ch. 15' },
  },
  {
    name: 'Leo',
    initials: 'LE',
    role: 'Classmate · Class 7-8B',
    home: 'Moonspire Intermediate',
    books: [4],
    description:
      'A curly-haired classmate in Class 7-8B who brings massive ham rolls to Lunchtime, cheers Albert’s goals during Lunch Play, and becomes one of Oscar’s first new friends at Moonspire Intermediate.',
    highlights: 'Curly hair · Massive ham rolls · Loudest goal cheerer',
    portrait: '/src/assets/images/char_leo_classmate_1798485892668.jpg',
    portraitAlt: 'Curly-haired Class 7-8B classmate Leo smiling brightly at Moonspire Intermediate.',
    firstAppearance: { book: 4, chapter: 15, label: 'Book 4 · Ch. 15' },
  },
  {
    name: 'Mr. Campbell',
    initials: 'MC',
    role: 'New Principal · Former Deputy',
    home: 'Moonspire Intermediate',
    books: [5],
    description:
      'Former deputy principal who becomes the new principal of Moonspire Intermediate after Mr. Stinger and the old principal get arrested. Super cheerful about his big pay rise, he is hiring a new deputy principal and announces that Class 7-8A will soon split into Class 7-8B and Class 7-8C for Blocks 1 and 2.',
    highlights: 'Big pay rise grin · Reads out the split-class list',
    portrait: '/src/assets/images/bk5_ch9_campbell_split_class_1798533024594.jpg',
    portraitAlt: 'Smiling new Principal Mr. Campbell in a navy suit and burgundy tie holding a clipboard inside Class 7-8A.',
    firstAppearance: { book: 5, chapter: 9, label: 'Book 5 · Ch. 9' },
  },
  {
    name: 'Mr. Coleman',
    initials: 'CO',
    role: 'Teacher · Class 7-8B',
    home: 'Moonspire Intermediate',
    books: [5],
    description:
      'Oscar’s friendly, loud, and super lively teacher during the split-class mornings in Class 7-8B. He tells funny jokes, turns Maths and English into fast games, and makes sitting on the sticky floor a lot easier.',
    highlights: 'Loud & fun style · Fast board games · Big warm grin',
    portrait: '/src/assets/images/bk5_ch11_coleman_more_floor_kids_1798533161887.jpg',
    portraitAlt: 'Smiling energetic teacher Mr. Coleman in a light blue button-up shirt teaching Class 7-8B while Oscar and seven classmates sit on the wooden floor.',
    firstAppearance: { book: 5, chapter: 11, label: 'Book 5 · Ch. 11' },
  },
  {
    name: 'Mrs. Kemp',
    initials: 'MK',
    role: 'Teacher · Class 7-8C',
    home: 'Moonspire Intermediate',
    books: [5],
    description:
      'Albert’s kind, calm, and very neat teacher during the split-class mornings in Class 7-8C. She speaks softly, keeps every rule tidy on the board, loves quiet reading, and checks in kindly on the kids sitting on the sticky floor.',
    highlights: 'Calm & neat style · Quiet reading · Soft blue cardigan',
    portrait: '/src/assets/images/bk5_ch12_kemp_more_floor_kids_1798533179924.jpg',
    portraitAlt: 'Gentle smiling teacher Mrs. Kemp in a soft blue cardigan holding a book in calm Class 7-8C while Albert and six classmates sit on the wooden floor.',
    firstAppearance: { book: 5, chapter: 12, label: 'Book 5 · Ch. 12' },
  },
];

type FilterTab = 'all' | BookNumber;

export function CharactersView({ showImages, onSelectChapter }: CharactersViewProps) {
  const [filter, setFilter] = useState<FilterTab>('all');

  const filtered =
    filter === 'all' ? CHARACTERS : CHARACTERS.filter((c) => c.books.includes(filter));

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-8 py-12 lg:py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-stone-200 dark:border-stone-800 pb-8 mb-10">
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-[#00583A] dark:text-emerald-400 mb-3">
            Who’s Who · Books 1–5
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-stone-100">
            Characters
          </h2>
          <p className="font-serif text-base text-stone-600 dark:text-stone-400 mt-2 max-w-xl">
            Meet the family, wizards, teachers, classmates, Nightbramble police officers, and familiar faces across Ellery, Nightbramble, and Moonspire.
          </p>
        </div>

        <div
          className="flex w-full md:w-auto items-center gap-0.5 p-1 bg-stone-200/75 dark:bg-stone-800 rounded-lg md:self-start overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="tablist"
          aria-label="Filter characters by book"
        >
          {(
            [
              ['all', 'All Books'],
              [1, 'Book 1'],
              [2, 'Book 2'],
              [3, 'Book 3'],
              [4, 'Book 4'],
              [5, 'Book 5'],
            ] as [FilterTab, string][]
          ).map(([val, label]) => (
            <button
              key={String(val)}
              type="button"
              role="tab"
              aria-selected={filter === val}
              onClick={() => setFilter(val)}
              className={`flex-1 md:flex-none text-center px-2 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-display font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === val
                  ? 'bg-[#00583A] text-white shadow-xs'
                  : 'text-stone-700 dark:text-stone-300 hover:text-stone-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((char) => (
          <article
            key={char.name}
            className="bg-white dark:bg-stone-900/60 border border-stone-200 dark:border-stone-800 rounded-lg overflow-hidden flex flex-col justify-between"
          >
            <div>
              {showImages && char.portrait ? (
                <div className="bg-[#F1EDE5] dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800">
                  <ResilientImage
                    src={char.portrait}
                    alt={char.portraitAlt ?? char.name}
                    fallbackTitle={char.name}
                    className="w-full aspect-video object-cover object-top"
                  />
                </div>
              ) : (
                <div className="h-24 px-6 flex items-center bg-[#F1EDE5] dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800">
                  <div className="w-12 h-12 rounded-full bg-[#00583A] text-white font-display font-bold text-sm tracking-wider flex items-center justify-center shrink-0">
                    {char.initials}
                  </div>
                  <div className="ml-4 min-w-0">
                    <p className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[#00583A] dark:text-emerald-400 truncate">
                      {char.home}
                    </p>
                    <p className="font-serif italic text-xs text-stone-500 dark:text-stone-400 truncate">
                      {char.books.length === 1
                        ? `Book ${char.books[0]}`
                        : `Books ${char.books.join(', ')}`}
                    </p>
                  </div>
                </div>
              )}

              <div className="p-6">
                <p className="font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[#00583A] dark:text-emerald-400 mb-1.5">
                  {char.role}
                </p>
                <h3 className="font-display text-xl font-bold text-stone-900 dark:text-stone-100 leading-snug">
                  {char.name}
                </h3>
                {showImages && char.portrait && (
                  <p className="font-serif italic text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                    {char.home} ·{' '}
                    {char.books.length === 1
                      ? `Book ${char.books[0]}`
                      : `Books ${char.books.join(', ')}`}
                  </p>
                )}
                <p className="font-serif text-sm leading-relaxed text-stone-700 dark:text-stone-300 mt-3">
                  {char.description}
                </p>
                <p className="font-display text-[11px] text-stone-500 dark:text-stone-400 mt-4 pt-3 border-t border-stone-100 dark:border-stone-800/80">
                  {char.highlights}
                </p>
              </div>
            </div>

            <div className="px-6 pb-5">
              <button
                type="button"
                onClick={() =>
                  onSelectChapter(char.firstAppearance.chapter, char.firstAppearance.book)
                }
                className="font-display text-xs font-semibold text-[#00583A] dark:text-emerald-400 hover:underline inline-flex items-center gap-1.5"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>First seen: {char.firstAppearance.label}</span>
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
