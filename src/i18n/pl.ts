import type { AchievementGroup, AchievementId, Goal } from '../domain/achievements';
import type { GearId, GearSlot, GearStats } from '../domain/armory';
import type { CraftingStation, IngredientId, RecipeId } from '../domain/crafting';
import type { FloorStatus, LandId, RoomKind } from '../domain/dungeon';
import type { RoomId, RoomStatus, UnlockRule } from '../domain/house';
import {
  ACHIEVEMENT_XP,
  FOCUS_BONUSES,
  FOCUS_BONUSES_PER_DAY,
  FULL_STUDY_PER_DAY,
  MAX_STUDY_PER_DAY,
  NEW_FLOOR_XP,
  NOTE_MIN_SESSION,
  NOTE_XP,
  NOTES_PER_DAY,
  PLAN_XP,
  PLANS_PER_DAY,
  ROOM_XP,
  STREAK_BONUS_MAX,
  STREAK_BONUS_STEP,
  XP_PER_MINUTE,
  type XpSource,
} from '../domain/level';
import type { ItemId, StashKind } from '../domain/expedition/items';
import type { BlessingId, WareId } from '../domain/expedition/events';
import { TEST_PURSE } from '../domain/expedition/events';
import { GOLD_POINTS } from '../domain/expedition/goldRoom';
import { SKILL_COST, type GolemSkill, type GuardianId } from '../domain/expedition/golemFight';
import type { TurnKind } from '../domain/expedition/guardianTurns';
import { LOCKPICKS, PERFECT_GOLD } from '../domain/expedition/lockRoom';
import { RUNE_ROUNDS } from '../domain/expedition/runeRoom';
import type { Riddle } from '../domain/expedition/sphinxRoom';
import { HEARTS } from '../domain/expedition/trapRoom';
import type { KeyRarity } from '../domain/keys';
import { KEY_EVERY, MIN_SAVED_SESSION } from '../domain/rewards';
import type { Recall } from '../domain/flashcards';
import type { CardStage } from '../domain/flashcards';
import type { NoteColor } from '../domain/notes';
import { PLAN_KINDS, type DayPlans, type PlanKind, type PlanPriority } from '../domain/planner';
import type { ProjectColor } from '../domain/projects';
import { daysBetween, MINUTE, weekdayOf, type DayKey } from '../domain/time';
import type { CosmeticId, OutfitSlot } from '../domain/wardrobe';
import {
  countLabel,
  formatCalendarDate,
  formatDate,
  formatDuration,
  formatNumber,
  NBSP,
  pluralPl,
  type PluralForms,
} from './format';

const POINTS: PluralForms = ['punkt', 'punkty', 'punktów'];
const KEYS: PluralForms = ['klucz', 'klucze', 'kluczy'];
const BLADES: PluralForms = ['ostrze', 'ostrza', 'ostrzy'];
const DAYS: PluralForms = ['dzień', 'dni', 'dni'];
const DAYS_SINCE: PluralForms = ['dnia', 'dni', 'dni'];
const SESSIONS: PluralForms = ['sesja', 'sesje', 'sesji'];
const TASKS: PluralForms = ['zadanie', 'zadania', 'zadań'];
const MEETINGS: PluralForms = ['spotkanie', 'spotkania', 'spotkań'];
const MATTERS: PluralForms = ['sprawa', 'sprawy', 'spraw'];

/** How a number of plans of each kind is said: "1 egzamin", "2 zadania". */
const PLAN_COUNTS: Readonly<Record<PlanKind, PluralForms>> = {
  task: TASKS,
  meeting: MEETINGS,
  exam: ['egzamin', 'egzaminy', 'egzaminów'],
  test: ['test', 'testy', 'testów'],
  event: ['wydarzenie', 'wydarzenia', 'wydarzeń'],
};

/** "2 zadania, 1 egzamin – odhaczone 1 z 3" — what a day of the calendar holds. */
function planSummary(plans: DayPlans): string {
  const kinds = PLAN_KINDS.filter((kind) => plans.planned[kind] > 0);
  if (kinds.length === 0) return 'nic nie zaplanowano';
  const parts = kinds.map((kind) => countLabel(plans.planned[kind], PLAN_COUNTS[kind]));
  const total = kinds.reduce((sum, kind) => sum + plans.planned[kind], 0);
  const done = kinds.reduce((sum, kind) => sum + plans.done[kind], 0);
  if (done === 0) return parts.join(', ');
  const ticked = done === total ? 'wszystko odhaczone' : `odhaczone ${done} z ${total}`;
  return `${parts.join(', ')} – ${ticked}`;
}

interface RoomCopy {
  readonly name: string;
  /** Short label for the bottom bar. */
  readonly tab: string;
  readonly description: string;
  readonly enter: string;
}

const rooms: Readonly<Record<RoomId, RoomCopy>> = {
  salon: {
    name: 'Salon',
    tab: 'Salon',
    description: 'Kominek, biurko i ulubiony fotel. Tu Pufek się uczy i odpoczywa.',
    enter: 'Wejdź do salonu',
  },
  kitchen: {
    name: 'Kuchnia',
    tab: 'Kuchnia',
    description: 'Kocioł do warzenia mikstur i piec pełen przysmaków dla Pufka.',
    enter: 'Wejdź do kuchni',
  },
  chronicle: {
    name: 'Kronika',
    tab: 'Kronika',
    description: 'Medale, osiągnięcia i cała historia Twojej nauki.',
    enter: 'Otwórz Kronikę',
  },
  wardrobe: {
    name: 'Garderoba',
    tab: 'Szafa',
    description: 'Szafa ze strojami i dodatkami dla Pufka – za osiągnięcia i z lochów.',
    enter: 'Wejdź do garderoby',
  },
  cellar: {
    name: 'Piwnica',
    tab: 'Piwnica',
    description: 'Skrzynia ze skarbami i tajemne przejście do lochów.',
    enter: 'Zejdź do piwnicy',
  },
  armory: {
    name: 'Zbrojownia',
    tab: 'Broń',
    description: 'Broń, zbroje i talizmany na wyprawy oraz skrzynia na skarby.',
    enter: 'Wejdź do zbrojowni',
  },
  shop: {
    name: 'Sklep',
    tab: 'Sklep',
    description: 'Sklepik tajemniczego sklepikarza w drewnianej masce. Półki już pełne.',
    enter: 'Wejdź do sklepu',
  },
  attic: {
    name: 'Strych',
    tab: 'Strych',
    description: 'Zamknięty na kłódkę. Co się tam kryje?',
    enter: 'Wejdź na strych',
  },
  greenhouse: {
    name: 'Rozbudowa',
    tab: 'Rozbudowa',
    description: 'Wolne miejsce na pierwszą rozbudowę domu – może szklarnia z ziołami?',
    enter: 'Zobacz plac budowy',
  },
};

/** Copy for the room screens (the salon has its own). */
export interface RoomScreenCopy {
  /** Pufek's line or the room's motto. */
  readonly heading: string;
  readonly lead: string;
  /** Planned features, shown as "soon" buttons until the room gets working actions. */
  readonly features?: readonly string[];
  readonly sceneLabel: string;
}

const roomScreens = {
  chronicle: {
    heading: 'Każda sesja to nowy wpis',
    lead: 'Pufek zapisuje tu wszystko, czego się uczysz. Dotknij tablicy z medalami albo księgi na pulpicie.',
    sceneLabel:
      'Kronika: na zielonej ścianie tablica z medalami, świece i półki z pucharami, na środku pulpit z otwartą księgą, a przed nim stoi Pufek.',
  },
  kitchen: {
    heading: 'Mmm, pachnie ciasteczkami!',
    lead: 'Tu powstają mikstury i przysmaki. Dotknij kotła albo pieca, żeby zajrzeć do przepisów.',
    sceneLabel:
      'Kuchnia alchemika: Pufek stoi za kotłem przed paleniskiem i patrzy w bulgoczącą miksturę, a po prawej, pod oknem, stoi czerwony piec z piekarnikiem.',
  },
  wardrobe: {
    heading: 'Jak wyglądam?',
    lead: 'Otwórz szafę i wybierz, co Pufek założy. Nowe rzeczy dostaniesz za osiągnięcia, a kilka znajdziesz w skarbcach lochów.',
    sceneLabel:
      'Garderoba: otwarta szafa pełna kolorowych szat, półka z drobiazgami, stojące lustro i girlanda lampek. Na środku Pufek pokazuje swój strój.',
  },
  armory: {
    heading: 'Gotowy na przygodę!',
    lead: 'Wybierz ze stojaka, co Pufek weźmie na wyprawę. Skrzynia w rogu to schowek – otworzy się po kilku godzinach nauki i z czasem urośnie.',
    sceneLabel:
      'Zbrojownia: kominek z ogniem, zbroja na manekinie, półki z biżuterią i gablota z tarczami. Po lewej stojak z mieczami i kosturem, w rogu skrzynia pełna skarbów, a na dywanie Pufek.',
  },
  shop: {
    heading: 'Witaj, wędrowcze!',
    lead: 'Za ladą czeka sklepikarz w drewnianej masce. Półki już pełne, ale sklep otworzy się dopiero wkrótce – na razie możesz się z nim przywitać.',
    features: ['Wejdź do sklepu'],
    sceneLabel:
      'Sklep: za drewnianą ladą stoi sklepikarz w kapturze i drewnianej masce, z niebieską latarenką w dłoni. Za nim kominek z ogniem i okno, na półkach słoje z ziołami, zwoje i księgi, na ścianie torby i mapy, po lewej gablota z biżuterią. Na dywanie przed ladą stoi Pufek i patrzy na sklepikarza.',
  },
  cellar: {
    heading: 'Słyszysz? Coś chrapie w lochu…',
    lead: 'Za tymi drzwiami schody prowadzą w dół, do lochów. Każdy klucz, który zdobywasz za naukę, otwiera w nich jedną komnatę.',
    features: ['Otwórz skrzynię'],
    sceneLabel:
      'Piwnica: kamienne ściany, otwarte drzwi do schodów w fioletowym blasku, kryształy we wnęce i skrzynia pełna skarbów. Pufek szykuje się do wyprawy.',
  },
} as const satisfies Readonly<Record<string, RoomScreenCopy>>;

/** Rules that open with the first saved session are described in words, not minutes. */
function opensWithFirstSession(rule: UnlockRule): boolean {
  return rule.minMs <= MIN_SAVED_SESSION;
}

function unlockRequirement(rule: UnlockRule): string {
  return opensWithFirstSession(rule)
    ? 'po pierwszej sesji nauki'
    : `po ${formatDuration(rule.minMs)} nauki`;
}

interface StationCopy {
  /** Label on the picture and on the panel button. */
  readonly name: string;
  readonly hint: string;
  /** Name of the tappable spot in the picture, for screen readers. */
  readonly open: string;
  readonly title: string;
  readonly description: string;
  readonly craft: string;
}

const crafting = {
  stations: {
    cauldron: {
      name: 'Kocioł',
      hint: 'Mikstury z bonusami',
      open: 'Kocioł – mikstury',
      title: 'Kocioł alchemika',
      description: 'Mikstury dają bonusy do nauki i do wypraw w lochach.',
      craft: 'Uwarz',
    },
    stove: {
      name: 'Piec',
      hint: 'Przysmaki dla Pufka',
      open: 'Piec – jedzenie',
      title: 'Piec kuchenny',
      description: 'Przysmaki poprawiają Pufkowi humor i dodają mu sił na wyprawy.',
      craft: 'Przygotuj',
    },
  } satisfies Readonly<Record<CraftingStation, StationCopy>>,
  recipes: {
    focusElixir: {
      name: 'Eliksir skupienia',
      effect: '+20% punktów umiejętności w następnej sesji nauki.',
    },
    streakTonic: {
      name: 'Napar wytrwałości',
      effect: 'Ogień w kominku przetrwa jeden dzień przerwy.',
    },
    luckDraught: {
      name: 'Wywar szczęścia',
      effect: 'Lepsze łupy z następnej wyprawy do lochów.',
    },
    oatCookies: {
      name: 'Ciasteczka owsiane',
      effect: 'Poprawiają Pufkowi humor na cały dzień.',
    },
    hotCocoa: {
      name: 'Kakao z piankami',
      effect: 'Ciepło i dobry humor na zimowy wieczór nauki.',
    },
    pumpkinSoup: {
      name: 'Zupa dyniowa',
      effect: 'Pufek ma siłę na dłuższą wyprawę do lochów.',
    },
  } satisfies Readonly<Record<RecipeId, { readonly name: string; readonly effect: string }>>,
  ingredients: {
    glowshroom: 'Grzyb-świetlik',
    focusCrystal: 'Kryształ skupienia',
    lavender: 'Lawenda',
    emberMoss: 'Mech żarowy',
    oats: 'Płatki owsiane',
    honey: 'Miód',
    cocoa: 'Ziarna kakao',
    milk: 'Mleko',
    pumpkin: 'Dynia',
  } satisfies Readonly<Record<IngredientId, string>>,
  ingredientsLabel: 'Składniki',
  owned: (owned: number, needed: number) => `masz ${owned} z ${needed}`,
  note: 'Składniki zdobędziesz w lochach i w szklarni – wytwarzanie ruszy razem z nimi.',
};

const MEDALS: PluralForms = ['medal', 'medale', 'medali'];
const TOPICS: PluralForms = ['temat', 'tematy', 'tematów'];
const DESCRIBED: PluralForms = ['opisana sesja', 'opisane sesje', 'opisanych sesji'];

/** Time studied so far, for progress lines: "0 min" rather than "less than a minute". */
function studiedSoFar(duration: number): string {
  return duration < MINUTE ? `0${NBSP}min` : formatDuration(duration);
}

/** "A, B i C" — a list in a Polish sentence. */
function listPl(items: readonly string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} i ${items[items.length - 1]}`;
}

const achievements = {
  title: 'Osiągnięcia',
  description: 'Medale za naukę: za godziny, za dni z rzędu i za małe niespodzianki.',
  /** The medal board in the picture, for screen readers. */
  open: 'Tablica z medalami – osiągnięcia',
  name: 'Osiągnięcia',
  hint: (earned: number, total: number) => `${earned} z ${total} zdobytych`,
  summary: (earned: number, total: number) => `Zdobyte: ${earned} z ${total}`,
  board: (lit: number) =>
    `Na tablicy świeci ${countLabel(lit, MEDALS)} z 6. Wszystkie zabłysną, gdy zdobędziesz komplet osiągnięć.`,
  earned: (date: string) => `Zdobyte ${date}`,
  notYet: 'Jeszcze przed Tobą',
  groups: {
    start: 'Pierwsze kroki',
    time: 'Czas nauki',
    sessions: 'Sesje',
    focus: 'W jednym ciągu',
    streak: 'Dni z rzędu',
    special: 'Niespodzianki',
  } satisfies Readonly<Record<AchievementGroup, string>>,
  items: {
    firstSpark: { name: 'Pierwsza iskra', description: 'Zakończ pierwszą sesję nauki.' },
    firstKey: {
      name: 'Pierwszy klucz',
      description: `Ucz się łącznie 30${NBSP}min – tyle trzeba na klucz do lochów.`,
    },
    allRooms: { name: 'Gospodarz', description: 'Otwórz wszystkie pokoje w domu Pufka.' },
    hour1: { name: 'Pierwsza godzina', description: `Ucz się łącznie 1${NBSP}h.` },
    hours5: { name: 'Rozgrzany umysł', description: `Ucz się łącznie 5${NBSP}h.` },
    hours10: { name: 'Mól książkowy', description: `Ucz się łącznie 10${NBSP}h.` },
    hours25: { name: 'Mistrz skupienia', description: `Ucz się łącznie 25${NBSP}h.` },
    hours50: { name: 'Mędrzec', description: `Ucz się łącznie 50${NBSP}h.` },
    hours100: { name: 'Legenda domu Pufka', description: `Ucz się łącznie 100${NBSP}h.` },
    sessions10: { name: 'Stały bywalec', description: `Zakończ 10${NBSP}sesji nauki.` },
    sessions50: { name: 'Kronikarz', description: `Zakończ 50${NBSP}sesji nauki.` },
    sessions100: { name: 'Setka w Kronice', description: `Zakończ 100${NBSP}sesji nauki.` },
    focus25: {
      name: 'Pełne skupienie',
      description: `Ucz się 25${NBSP}min w jednej sesji (pauzy się nie liczą).`,
    },
    focus60: { name: 'Maraton', description: `Ucz się 1${NBSP}h w jednej sesji.` },
    focus120: { name: 'Ultramaraton', description: `Ucz się 2${NBSP}h w jednej sesji.` },
    streak3: {
      name: 'Iskra nie gaśnie',
      description: `Ucz się 3${NBSP}dni z rzędu, co najmniej 5${NBSP}min dziennie.`,
    },
    streak7: { name: 'Tydzień przy kominku', description: `Ucz się 7${NBSP}dni z rzędu.` },
    streak30: { name: 'Wieczny płomień', description: `Ucz się 30${NBSP}dni z rzędu.` },
    nightOwl: { name: 'Nocny marek', description: 'Skończ sesję między 22:00 a 4:00.' },
    earlyBird: { name: 'Ranny ptaszek', description: 'Zacznij sesję między 4:00 a 8:00.' },
    weekend: { name: 'Weekendowy zapał', description: 'Ucz się w sobotę albo w niedzielę.' },
    diary: {
      name: 'Pamiętnik',
      description: `Opisz 10${NBSP}sesji – czego się w nich uczyłeś.`,
    },
    topics: {
      name: 'Ciekawski',
      description: `Ucz się 5${NBSP}różnych rzeczy (różne opisy sesji).`,
    },
  } satisfies Readonly<
    Record<AchievementId, { readonly name: string; readonly description: string }>
  >,
  /** How far along an achievement is; `null` for the ones that are simply done or not. */
  progress: (goal: Goal, current: number): string | null => {
    switch (goal.kind) {
      case 'totalStudy':
        return `${studiedSoFar(current)} z ${formatDuration(goal.ms)}`;
      case 'longestSession':
        return `Najdłuższa sesja: ${studiedSoFar(current)} z ${formatDuration(goal.ms)}`;
      case 'sessions':
        return `${current} z ${countLabel(goal.count, SESSIONS)}`;
      case 'streak':
        return `Najdłuższa seria: ${current} z ${countLabel(goal.days, DAYS)}`;
      case 'described':
        return `${current} z ${countLabel(goal.count, DESCRIBED)}`;
      case 'topics':
        return `${current} z ${countLabel(goal.count, TOPICS)}`;
      case 'moment':
        return null;
    }
  },
};

const chronicleBook = {
  title: 'Księga Kroniki',
  description: 'Twoja nauka dzień po dniu i wszystko, co dzięki niej zdobyłeś.',
  /** The book on the lectern in the picture, for screen readers. */
  open: 'Księga na pulpicie – historia nauki',
  name: 'Księga',
  hint: 'Historia i statystyki',
  statsLabel: 'Statystyki',
  stats: {
    total: 'Razem',
    sessions: 'Sesje',
    days: 'Dni nauki',
    streak: 'Najdłuższa seria',
    longest: 'Najdłuższa sesja',
    average: 'Średnio na sesję',
  },
  days: (count: number) => countLabel(count, DAYS),
  historyLabel: 'Historia nauki',
  empty: 'Księga jest jeszcze pusta. Zakończ pierwszą sesję nauki, a Pufek ją tu zapisze.',
  untitled: 'Nauka bez opisu',
  achievement: (name: string) => `Osiągnięcie: ${name}`,
  room: (name: string) => `Nowy pokój w domu: ${name}`,
  rewards: (points: number, keys: number) =>
    [
      points > 0 ? `+${countLabel(points, POINTS)}` : '',
      keys > 0 ? `+${countLabel(keys, KEYS)}` : '',
    ]
      .filter((part) => part !== '')
      .join(' · '),
  more: 'Pokaż wcześniejsze dni',
};

const closet = {
  title: 'Szafa Pufka',
  description:
    'Wybierz, co Pufek założy zamiast swojego beretu, szalika czy peleryny. Wybór już się zapisuje, ale na malowanym Pufku stroje pokażą się dopiero wkrótce. Nowe rzeczy dostaniesz za osiągnięcia, a kilka znajdziesz w skarbcach lochów.',
  /** The wardrobe in the picture, for screen readers. */
  open: 'Szafa – stroje i dodatki',
  name: 'Szafa',
  hint: (owned: number, total: number) => `${owned} z ${total}${NBSP}rzeczy`,
  previewLabel: 'Pufek w lustrze, w swoim stroju.',
  wearing: (names: readonly string[]) =>
    names.length === 0
      ? 'Pufek nosi swój beret, szalik i pelerynę.'
      : `Założone: ${names.join(', ')}.`,
  wear: 'Załóż',
  takeOff: 'Zdejmij',
  worn: 'Założone',
  slots: {
    head: 'Na głowę',
    eyes: 'Na oczy',
    neck: 'Na szyję',
    back: 'Na plecy',
  } satisfies Readonly<Record<OutfitSlot, string>>,
  starter: 'W szafie od początku.',
  reward: (achievement: string) => `Nagroda za osiągnięcie „${achievement}”.`,
  rewardLocked: (achievement: string, how: string) =>
    `Zdobędziesz za osiągnięcie „${achievement}”: ${how}`,
  dungeon: (floor: number) => `Skarb z lochów – czeka na poziomie ${floor}.`,
  dungeonFound: (floor: number) => `Skarb z lochów, z poziomu ${floor}.`,
  items: {
    beanie: 'Czapka zimowa',
    mortarboard: 'Biret absolwenta',
    explorerHat: 'Kapelusz podróżnika',
    crown: 'Korona',
    wizardHat: 'Kapelusz czarodzieja',
    readingGlasses: 'Okulary do czytania',
    sunglasses: 'Okulary przeciwsłoneczne',
    scarf: 'Szalik w paski',
    bowtie: 'Mucha',
    cape: 'Peleryna',
    wings: 'Skrzydełka',
  } satisfies Readonly<Record<CosmeticId, string>>,
};

const THINGS: PluralForms = ['rzecz', 'rzeczy', 'rzeczy'];
const SPACES: PluralForms = ['miejsce', 'miejsca', 'miejsc'];

/** Verbs for picking gear up and putting it down: a sword is taken, armour is put on. */
interface GearVerbs {
  readonly equip: string;
  readonly unequip: string;
}

const statNames: Readonly<Record<keyof GearStats, string>> = {
  attack: 'Atak',
  defense: 'Obrona',
  magic: 'Magia',
};

const rack = {
  title: 'Stojak z bronią',
  description:
    'Wybierz, co Pufek weźmie na wyprawę: broń, zbroję, tarczę i talizman. Nowe rzeczy dostaniesz za osiągnięcia, a kilka znajdziesz w skarbcach lochów.',
  /** The weapon rack in the picture, for screen readers. */
  open: 'Stojak z bronią – ekwipunek Pufka',
  name: 'Stojak',
  hint: (owned: number, total: number) => `${owned} z ${total}${NBSP}rzeczy`,
  previewLabel: 'Pufek ze swoim ekwipunkiem.',
  carrying: (names: readonly string[]) =>
    names.length === 0 ? 'Pufek ma puste łapki.' : `W ekwipunku: ${listPl(names)}.`,
  stats: statNames,
  /** Pufek's strength with the gear he carries, e.g. "Atak 3 · Obrona 2 · Magia 0". */
  power: (stats: GearStats) =>
    (Object.keys(statNames) as (keyof GearStats)[])
      .map((stat) => `${statNames[stat]}${NBSP}${stats[stat]}`)
      .join(' · '),
  powerLabel: 'Siła na wyprawy',
  /** A stat a piece of gear adds, e.g. "Atak +3". */
  bonus: (stat: keyof GearStats, value: number) => `${statNames[stat]}${NBSP}+${value}`,
  verbs: {
    weapon: { equip: 'Weź', unequip: 'Odłóż' },
    armor: { equip: 'Załóż', unequip: 'Zdejmij' },
    shield: { equip: 'Weź', unequip: 'Odłóż' },
    charm: { equip: 'Załóż', unequip: 'Zdejmij' },
  } satisfies Readonly<Record<GearSlot, GearVerbs>>,
  equipped: 'W ekwipunku',
  inChest: 'W skrzyni',
  slots: {
    weapon: 'Broń',
    armor: 'Zbroje',
    shield: 'Tarcze',
    charm: 'Talizmany',
  } satisfies Readonly<Record<GearSlot, string>>,
  starter: 'W zbrojowni od początku.',
  reward: (achievement: string) => `Nagroda za osiągnięcie „${achievement}”.`,
  rewardLocked: (achievement: string, how: string) =>
    `Zdobędziesz za osiągnięcie „${achievement}”: ${how}`,
  dungeon: (floor: number) => `Skarb z lochów – czeka na poziomie ${floor}.`,
  dungeonFound: (floor: number) => `Skarb z lochów, z poziomu ${floor}.`,
  items: {
    woodenSword: 'Drewniany miecz',
    dagger: 'Sztylet',
    steelSword: 'Stalowy miecz',
    magicStaff: 'Magiczny kostur',
    knightSword: 'Miecz rycerza',
    leatherVest: 'Skórzana kamizelka',
    chainmail: 'Kolczuga',
    plateArmor: 'Zbroja płytowa',
    mageRobe: 'Szata maga',
    woodenShield: 'Drewniana tarcza',
    crestShield: 'Tarcza z herbem',
    crystalShield: 'Kryształowa tarcza',
    luckyClover: 'Czterolistna koniczyna',
    owlAmulet: 'Sowi amulet',
    sunAmulet: 'Słoneczny amulet',
    dragonEye: 'Smocze oko',
  } satisfies Readonly<Record<GearId, string>>,
};

/** Time still to study, never "less than a minute" (it reads badly after "za"). */
function studyLeft(remainingMs: number): string {
  return formatDuration(Math.max(MINUTE, remainingMs));
}

const chest = {
  title: 'Skrzynia',
  description: 'Schowek na rzeczy, których Pufek akurat nie używa.',
  /** The chest in the picture, for screen readers. */
  open: 'Skrzynia – schowek',
  name: 'Skrzynia',
  /** "Zajęte: 2 z 4 miejsc" — after "z" the count always takes the genitive plural. */
  hint: (used: number, spaces: number) => `Zajęte: ${used} z ${spaces}${NBSP}miejsc`,
  hintLocked: (remainingMs: number) => `Otworzy się za ${studyLeft(remainingMs)} nauki`,
  sceneLocked: 'Na skrzyni wisi kłódka.',
  /** On the plaque in the chest window while the chest is shut. */
  shut: 'Na skrzyni wisi kłódka',
  opens: (opensAtMs: number, remainingMs: number) =>
    `Otworzy się po ${formatDuration(opensAtMs)} nauki – zostało ${studyLeft(remainingMs)}.`,
  rule: (first: number, everyMs: number, max: number) =>
    `Na początek zmieści ${countLabel(first, THINGS)}. Potem z każdymi ${formatDuration(everyMs)} nauki zrobi się w niej miejsce na jeszcze jedną – aż do ${max}.`,
  progressLabel: 'Postęp do otwarcia skrzyni',
  nextSpace: (remainingMs: number) => `Kolejne miejsce za ${studyLeft(remainingMs)} nauki.`,
  biggest: (max: number) => `Skrzynia jest już największa – ma ${countLabel(max, SPACES)}.`,
  /** The spaces of the chest, for screen readers. */
  spacesLabel: 'Miejsca w skrzyni',
  free: 'Wolne miejsce',
  /** A space that opens later, with the study total it needs, e.g. "po 9 h". */
  spaceAt: (opensAtMs: number) => `po ${formatDuration(opensAtMs)}`,
  spaceLocked: (opensAtMs: number) =>
    `Zamknięte miejsce – otworzy się po ${formatDuration(opensAtMs)} nauki`,
  takeOut: 'Wyjmij',
  takeOutHint: 'Dotknij rzeczy w skrzyni, żeby ją wyjąć.',
  putAway: 'Schowaj',
  putAwayTitle: 'Do schowania',
  full: 'Skrzynia jest pełna. Wyjmij coś albo ucz się dalej – zrobi się miejsce.',
  nothingToPutAway: 'Nie masz nic więcej do schowania.',
};

const keyring = {
  title: 'Pęk kluczy',
  description: 'Wszystkie klucze Pufka na jednym kółku.',
  /** The key ring on the cellar wall, for screen readers. */
  open: 'Pęk kluczy – ile masz kluczy',
  /** On the tag of the key ring in the picture. */
  name: 'Klucze',
  /** Under the name of the room panel's button. */
  hint: (total: number) => `Razem ${countLabel(total, KEYS)}`,
  rarities: {
    common: 'Normalne',
    rare: 'Rzadkie',
    epic: 'Epickie',
    legendary: 'Legendarne',
  } satisfies Readonly<Record<KeyRarity, string>>,
  /** The kinds of keys, for screen readers. */
  kindsLabel: 'Rodzaje kluczy',
  /** One kind of key, for screen readers: "Normalne klucze: 12". */
  count: (rarity: string, count: number) => `${rarity} klucze: ${count}`,
  /** On the plaque. */
  total: (total: number) =>
    total === 0 ? 'Na kółku nie ma jeszcze kluczy' : `Razem: ${countLabel(total, KEYS)}`,
  commonRule: `Normalne otwierają komnaty w lochach – jeden za każde ${formatDuration(KEY_EVERY)} nauki.`,
};

/**
 * Klucznik, the troll in the cellar: he keeps the dungeons' door and the key ring in chains until
 * Pufek beats him, in a fight that shows every move of the dungeons' guardians, one by one.
 */
const keeper = {
  name: 'Klucznik',
  /** The troll in the cellar's picture, for screen readers. */
  spot: 'Klucznik strzeże lochów – stuknij, żeby z nim walczyć',
  /** The cellar panel's buttons while he is there. */
  fight: 'Pokonaj Klucznika',
  fightHint: 'Strzeże lochów i kluczy',
  keysHint: (total: number) => `Zakuty łańcuchem · ${countLabel(total, KEYS)}`,
  /** The cellar's picture while he is there, for screen readers. */
  sceneLabel:
    'Piwnica zakuta w łańcuchy: przez całą ścianę biegną grube łańcuchy z wielką kłódką nad drzwiami do lochów, a przed drzwiami stoi Klucznik – rogaty troll z kosturem, pękami kluczy, kłódkami i latarenką.',
  /** The cellar panel while he is there: Pufek's line, its lead and the keys waiting. */
  heading: 'Drogę zastąpił Klucznik!',
  lead: 'Troll zakuł drzwi do lochów i pęk kluczy w łańcuchy. Pokonaj go, a zejdziesz na dół – klucze zdobyte za naukę już tam na Ciebie czekają.',
  info: (keys: number) => `Klucze do lochów: ${keys} – czekają za łańcuchem`,
  /** The key ring's button in the panel while it is chained. */
  keysLocked: 'Pęk kluczy jest zakuty łańcuchem – najpierw pokonaj Klucznika.',
  /** The fight's window, for screen readers, and the line over his name in it. */
  dialog: 'Walka z Klucznikiem',
  kicker: 'Strażnik piwnicy',
  /** What the cellar asks before the fight. */
  prompt: {
    text: 'Zakuł lochy i pęk kluczy w łańcuchy. Przepuści Cię dopiero, gdy go pokonasz.',
    question: 'Chcesz z nim walczyć?',
    about: (hp: number, seconds: number) =>
      `Ma ${hp} życia, a Ty ${seconds} sekund. Za każdą piątą część życia, którą mu zabierzesz, pokaże Ci nową sztuczkę strażników z lochów – a przy każdej walka stanie na chwilę i dostaniesz podpowiedź.`,
    fight: 'Walcz!',
    later: 'Nie teraz',
  },
  /** The windows that stop the fight to explain each of its parts. */
  tips: {
    kicker: 'Podpowiedź',
    ok: 'Rozumiem!',
    start: {
      title: 'Bij Klucznika',
      text: 'Stukaj w Klucznika, żeby zadawać mu obrażenia. Niebieska tarcza przyjmuje większość ciosów, więc celuj w złoty celownik na jego świecących miejscach – to słaby punkt, który najszybciej kruszy tarczę.',
      more: 'Zegar u góry odmierza czas walki. Pasek tur pod nim pokazuje następną sztuczkę Klucznika – zacznie ją, gdy jego życie spadnie do liczby na plakietce.',
    },
    broken: {
      title: 'Teraz bij!',
      text: 'Tarcza pękła, więc przez kilka sekund Klucznik jest odsłonięty: każde stuknięcie wchodzi w całości, wpadają krytyki, a szybka seria buduje combo. Bij, zanim tarcza wróci!',
      more: null,
    },
    lantern: {
      title: 'Moc Latarni',
      text: 'Trafienia ładują latarnię na dole ekranu. Jej moc płaci za czary: Iskra kruszy tarczę, Eliksir truje przez tarczę, a Mróz zatrzymuje zegar i Klucznika.',
      more: 'Pełna latarnia to Blask Latarni: stuknij ją, a tarcza pęknie od razu.',
    },
    turbo: {
      title: 'Turbo atak!',
      text: 'Klucznik bierze potężny zamach. Przeciągnij palcem przez świecące punkty runy, od pierwszego do ostatniego. Zdążysz – cios pęknie razem z tarczą.',
      more: 'Nie zdążysz – cios trafi i zegar straci kilka sekund.',
    },
    heal: {
      title: 'Leczenie!',
      text: 'Wokół Klucznika krążą kule życia. Zbij je stuknięciami, zanim do niego wrócą – każda kula, która ocaleje, leczy go.',
      more: null,
    },
    volley: {
      title: 'Seria i kontra!',
      text: 'Klucznik ciska odłamkami w złote kręgi na posadzce. Stuknij krąg, gdy odłamek do niego doleci, a go odbijesz. Przepuszczony odłamek zabiera z zegara 2 sekundy.',
      more: 'Trafisz idealnie w czas – odłamek wróci do Klucznika i go zrani. To kontra!',
    },
    dark: {
      title: 'Mrok!',
      text: 'Klucznik zgasił światło. Latarnia i czary milkną, a słabego punktu nie widać. Stukaj po ciemnym lochu, aż znajdziesz ukryte światło – wtedy wszystko wróci.',
      more: null,
    },
    free: {
      title: 'Teraz sam!',
      text: 'Znasz już wszystkie sztuczki strażników, a Klucznik nie ma już nic w zanadrzu. Dobij go, zanim skończy się czas!',
      more: null,
    },
  },
  won: {
    title: 'Klucznik pokonany!',
    text: 'Łańcuchy opadły. Lochy i pęk kluczy są Twoje – każdy klucz za naukę otworzy w lochach jedną komnatę.',
    back: 'Wracam do piwnicy',
  },
  lost: {
    title: 'Klucznik się obronił',
    text: 'Nic straconego – spróbuj jeszcze raz. Wszystkie sztuczki już znasz.',
    again: 'Jeszcze raz',
    back: 'Wracam do piwnicy',
  },
  paused: {
    flee: 'Uciekam do piwnicy',
  },
  /** The toast in the cellar after the fight is won. */
  freed: 'Łańcuchy opadły! Lochy i klucze są Twoje.',
};

/** The expedition prototype: test rooms opened from the developer tools. */
const lab = {
  devButton: 'Komnaty testowe',
  title: 'Komnaty testowe',
  pickRoom: 'Wybierz komnatę. To prototypy: nic stąd nie trafia do zapisu gry.',
  otherRoom: 'Inna komnata',
  close: 'Zamknij',
  enter: 'Wejdź do komnaty',
  leave: 'Wyjdź z komnaty',
  whichKey: 'Którym kluczem otwierasz?',
  agilityLabel: 'Zwinność',
  agilityWindows: (agility: number, bonus: number) =>
    `Zwinność: ${agility} – okna czasowe szersze o ${bonus}%`,
  strengthLabel: 'Siła',
  strength: (strength: number) => `Siła: ${strength} – tyle obrażeń zadaje jedno kliknięcie`,
  fromEffects: (what: string) => `(${what} z efektów)`,
  groups: { challenge: 'Wyzwania', fight: 'Walki', event: 'Wydarzenia i nagrody' },
  session: {
    label: 'Sakiewka i efekty',
    purse: (gold: number) => `💰 ${gold} złota`,
  },
  effects: {
    strength: (percent: number) => `💪 Siła +${percent}%`,
    agility: (points: number) => `🐾 Zwinność +${points}`,
    luck: (percent: number) => `🍀 Szczęście +${percent}%`,
    backpack: (places: number) => `🎒 Plecak +${places}`,
    combo: (seconds: number) => `🥁 Combo +${String(seconds).replace('.', ',')} s`,
    torch: (seconds: number) => `🔥 Pochodnia +${seconds} s`,
  },
  foundHere: 'Znalezione w komnacie',
  agility: (agility: number, bonus: number, width: number) =>
    `Zwinność: ${agility} – zielone pole zajmuje ${width}% paska${bonus > 0 ? ` (o ${bonus}% więcej)` : ''}`,
  keys: {
    common: 'Normalny',
    rare: 'Rzadki',
    epic: 'Epicki',
    legendary: 'Legendarny',
  } satisfies Readonly<Record<KeyRarity, string>>,
  rarity: {
    common: 'Zwykły',
    rare: 'Rzadki',
    epic: 'Epicki',
    legendary: 'Legendarny',
  } satisfies Readonly<Record<KeyRarity, string>>,
  rooms: {
    slimes: {
      name: 'Szlamowisko',
      short: 'Szybkie klikanie: klep szlamy przez 20 sekund.',
      flavor: 'Wilgotna komnata pełna dziur. Coś w nich bulgocze…',
      rules: [
        'Klep szlamy 🦠, zanim się schowają: 1 punkt.',
        'Złoty szlam 🌟 to 3 punkty, bomby 💣 nie dotykaj (−5).',
        'Masz 20 sekund. Więcej gwiazdek to więcej złota i lepszy łup, a od 2 gwiazdek otwiera się skrzynia.',
        'Potem przeszukaj schowki (przytrzymaj) i sam zapakuj łup do plecaka – ma 6 miejsc.',
      ],
      keyHint: 'Rzadszy klucz: szybsze szlamy, ale lepszy łup w schowkach.',
    },
    lock: {
      name: 'Zamek z zapadkami',
      short: 'Wyczucie chwili: ustaw zapadki, zanim pękną wytrychy.',
      flavor:
        'Ciężkie drzwi skarbczyka, a w nich zamek pełen zapadek. Przy progu leżą trzy wytrychy…',
      rules: [
        'Igła jeździ po pasku tam i z powrotem. Naciśnij „Teraz!” (albo spację), gdy stoi na zielonym polu – zapadka zaskoczy.',
        `Złoty środek pola to idealne ustawienie: +${PERFECT_GOLD} złota.`,
        `Pudło łamie wytrych. Masz ${LOCKPICKS}: każdy pęknięty to gwiazdka mniej, a gdy pękną wszystkie, drzwi zostają zamknięte.`,
        'Zwinność poszerza zielone pole: +2% za punkt, najwyżej o połowę. Na razie ustawiasz ją suwakiem.',
        'Za drzwiami czeka skarbczyk z trzema rzeczami. Worek i beczka stoją przy wejściu, więc coś wyniesiesz zawsze.',
      ],
      keyHint: 'Rzadszy klucz: więcej zapadek, szybsza igła i węższe pole, ale bogatszy skarbczyk.',
    },
    runes: {
      name: 'Komnata run',
      short: 'Pamięć: powtórz kolejność, w jakiej błysnęły runy.',
      flavor:
        'Na kamiennej ścianie śpią runy. Gdy podchodzisz bliżej, zaczynają się żarzyć, jedna po drugiej…',
      rules: [
        'Patrz, w jakiej kolejności błyskają runy, a potem stuknij je w tej samej kolejności. Na komputerze działają też klawisze z ich numerami.',
        `Są ${RUNE_ROUNDS} rundy, a w każdej kolejnej o jedną runę więcej. Każda powtórzona bez pomyłki to gwiazdka.`,
        'Pomyłka gasi rundę: właściwa runa mignie, a potem zaczyna się następna.',
        'Od 2 gwiazdek otwiera się skrzynia, a za 3 – nisza za runami z jedną cenną rzeczą (nigdy zwykłą).',
      ],
      keyHint:
        'Rzadszy klucz: dłuższe ciągi i szybsze błyski, a od epickiego 6 run i ostatnia runda na wspak.',
    },
    traps: {
      name: 'Korytarz pułapek',
      short: 'Wyczucie rytmu: przeskakuj ostrza, zanim opadną.',
      flavor: 'Wąski korytarz, a w suficie szczeliny. Co chwilę coś w nich świszcze…',
      rules: [
        'Ostrza opadają w poprzek drogi, każde we własnym rytmie. Skacz („Skocz!”, stuknięcie w korytarz albo spacja), gdy wisi w górze.',
        'Skok trwa chwilę. Gdy ostrze zaczyna drżeć, jest już za późno – zaraz opadnie.',
        `Masz ${HEARTS} serca. Każde trafienie zabiera jedno, a bez serc Pufek zawraca. Gwiazdki są za zachowane serca.`,
        'Zwinność (suwak) trzyma ostrza dłużej w górze. Za ostrzami, od 2 gwiazdek, leży zgubiony plecak śmiałka.',
      ],
      keyHint: 'Rzadszy klucz: więcej ostrzy (od 4 do 7), szybszy rytm i krótsze chwile w górze.',
    },
    mirrors: {
      name: 'Komnata luster',
      short: 'Logika: obracaj lustra, aż światło trafi w kryształ.',
      flavor: 'Podłoga z luster, latarnia przy ścianie i kryształ, który czeka na światło.',
      rules: [
        'Światło wpada z lewej. Stuknięcie obraca lustro (╱ albo ╲), a promień od razu pokazuje, dokąd teraz biegnie.',
        'Skieruj je w kryształ na brzegu. Im szybciej, tym więcej gwiazdek – czas zależy od klucza.',
        'Po 15 s możesz poprosić o podpowiedź: obróci jedno złe lustro, ale kosztuje gwiazdkę.',
        'Gdy światło trafi w kryształ, otwiera się kryształowa skrytka.',
      ],
      keyHint: 'Rzadszy klucz: większa podłoga (od 3×3 do 5×5) i więcej luster.',
    },
    sphinx: {
      name: 'Sfinks',
      short: 'Wiedza: odpowiedz na pytania z własnych fiszek.',
      flavor: 'Kamienny sfinks otwiera jedno oko. „Odpowiedz, a przejdziesz…”',
      rules: [
        'Sfinks pyta z Twoich fiszek z Księgi Alchemika: przód to pytanie, tył – odpowiedź. Gdy fiszek jest za mało, zadaje zagadki.',
        'Wybierz jedną z czterech odpowiedzi (na komputerze klawisze 1–4). Po każdej zobaczysz, która była dobra.',
        'Gwiazdki są za dobre odpowiedzi, a za 3 gwiazdki otwiera się sarkofag, którego sfinks pilnuje.',
        'Od epickiego klucza sfinks się niecierpliwi: brak odpowiedzi na czas liczy się jak zła.',
      ],
      keyHint: 'Rzadszy klucz: więcej pytań (od 3 do 5), a od epickiego limit czasu na odpowiedź.',
    },
    elite: {
      name: 'Elitarny strażnik',
      short: 'Szybka walka: klikaj, ale nie w tarczę.',
      flavor: 'Strażnik w zbroi zastępuje Ci drogę i unosi tarczę.',
      rules: [
        'Klikaj strażnika: równe kliknięcia budują combo, aż do ×3 obrażeń. Więcej niż 12 na sekundę się nie liczy.',
        'Co kilka sekund podnosi tarczę (najpierw ostrzega). Kliknięcie w tarczę odbija się i zrywa combo.',
        'Masz 15 sekund. Gwiazdki są za czas, który zostanie, a za wygraną otwiera się skrzynia.',
        'Siła (na razie suwak, później dadzą ją zwierzaki) to obrażenia jednego kliknięcia.',
      ],
      keyHint: 'Rzadszy klucz: więcej życia strażnika.',
    },
    guardian: {
      name: 'Strażnik lochów',
      short: 'Boss: każdy rzadszy klucz dokłada mechanikę.',
      flavor: 'Na końcu korytarza coś się budzi. Ziemia drży…',
      rules: [
        'Normalny klucz – Szlamowy Strażnik: tylko klikanie, combo do ×3.',
        'Rzadki – Kamienny Golem: świecące słabe punkty (×5) i umiejętność zwierzaka co 12 s.',
        'Epicki – Upiorny Rycerz: atakuje kółkami. Trafiaj, gdy pierścień się zamknie (idealnie ×8), a podczas ataku jego ciało jest nietykalne.',
        'Legendarny – Smok Pieczary: 3 fazy, tarcza, której nie wolno klikać (potem kontra ×2), i „Wykończ go!” na koniec.',
        'Zwinność poszerza okna trafień, siła zwiększa obrażenia. Gwiazdki są za czas, który zostanie, a za wygraną otwiera się skrzynia strażnika.',
      ],
      keyHint: 'Klucz wybiera strażnika: od szlamu do smoka.',
    },
    golem: {
      name: 'Strażnicy krain',
      short: 'Clicker: skrusz tarczę, bij i przerywaj ataki strażników.',
      flavor:
        'Z kamiennej posadzki wstaje omszały golem, a za nim czekają kolejni strażnicy krain. Każdego chroni niebieska tarcza.',
      rules: [
        'Klikaj strażnika. Dopóki trzyma tarczę, niewiele się przebija – celuj w złoty celownik na jego świecących miejscach, to słaby punkt.',
        'Gdy tarcza pęknie, strażnik jest odsłonięty przez kilka sekund: każde kliknięcie bije w pełni, wpadają krytyki ×3, a combo rośnie.',
        'Co poziom inny strażnik: Mszysty Strażnik, Grzybowy troll (odrasta, słabość: Eliksir), Kryształowy żuk (pancerz, słabość: Iskra), Kuźniany golem (tarcza wraca szybciej, słabość: Mróz) i Drzewny smok (prastary, słabość: Iskra). Potem wracają, silniejsi. Czar, na który strażnik jest słaby, działa podwójnie.',
        `Trafienia ładują Moc Latarni. Iskra (${SKILL_COST.spark}%) kruszy tarczę albo trafia krytycznie, Eliksir (${SKILL_COST.elixir}%) truje przez tarczę, a Mróz (${SKILL_COST.frost}%, raz na poziom) zatrzymuje czas na 5 s i podwaja obrażenia tarczy.`,
        'Strażnicy oddają. Turbo atak przerwiesz, rysując palcem runę po świecących punktach (albo Mrozem). Leczenie zatrzymasz, zbijając kule, zanim do niego wrócą. Kryształy z serii odbijasz, stukając w złoty krąg na posadzce, gdy kryształ do niego doleci (idealnie w czas to kontra). W mroku latarnia i czary gasną, a słaby punkt się chowa: stukaj po lochu, aż znajdziesz ukryte światło (jeśli go nie znajdziesz, wróci samo po około 10–12 sekundach). Gdy obronisz się w całości, ruch kończy się od razu i zaczyna się następna tura.',
        'Pasek tur u góry: w złotym medalionie TERAZ jest tura, która trwa, i ciemnieje jak zegar, gdy się kończy. Następne tury jadą w lewo i każda dojeżdża do medalionu wtedy, gdy się zaczyna, a plakietka mówi, za ile sekund. Miecz to Twój atak, reszta to ruchy strażnika, a znak zapytania to ruch, którego jeszcze nie znasz.',
        'Każdy poziom trwa 30 sekund. Turbo atak, który trafi, zabiera z zegara 5 sekund (w kolejnych rundach 6 i 7), a każdy przepuszczony kryształ 2 sekundy. Po wygranej idziesz dalej albo zabierasz łup. Gwiazdki są za 1, 3 i 5 poziomów.',
        'Pełna Moc Latarni (100%) to Blask Latarni: stuknij latarnię, a tarcza pęknie od razu i strażnik dostanie potężny cios. Zużywa całą moc.',
        'Siła to obrażenia kliknięcia, zwinność wydłuża słaby punkt, odsłonięcie i czas na obronę. Na komputerze spacja bije, klawisze 1–3 rzucają czary, 4 uwalnia Blask, F odbija kryształ, a Esc to pauza.',
      ],
      keyHint: 'Klucz nie zmienia walki – rzadszy daje lepszą skrzynię strażnika.',
    },
    goldRush: {
      name: 'Złota komnata',
      short: 'Nagroda: zgarnij jak najwięcej monet.',
      flavor: 'Wszędzie błyszczy. Monety same wyskakują ze szczelin w podłodze!',
      rules: [
        `Przez 15 sekund z dziur wyskakują monety 🪙 (+${GOLD_POINTS.coin} złota), czasem klejnot 💎 (+${GOLD_POINTS.gem}).`,
        `Bomby 💣 nie dotykaj: zdmuchnie ${-GOLD_POINTS.bomb} złota.`,
        'Co złapiesz, trafia do sakiewki. Tu nie ma schowków – złoto jest łupem.',
      ],
      keyHint: 'Rzadszy klucz: szybsze monety.',
    },
    vault: {
      name: 'Skarbiec',
      short: 'Wybór: trzy skrzynie, a w jednej może siedzieć mimik.',
      flavor: 'Trzy jednakowe skrzynie. Jedna jakby… oddychała?',
      rules: [
        'Otworzyć możesz tylko jedną skrzynię. Potem zobaczysz, co było w pozostałych.',
        'Czasem w jednej siedzi mimik. Pokonaj go w 9 sekund (klikaj!), a wypluje skarb lepszy niż skrzynia.',
        'Rzeczy z wybranej skrzyni pakujesz sam do plecaka.',
      ],
      keyHint: 'Rzadszy klucz: lepsze skrzynie, ale i częściej mimik.',
    },
    storeroom: {
      name: 'Zapomniany skład',
      short:
        'Przeszukiwanie: rozkop cegły, rozrzuć deski, rozbij beczkę i skrzynię, przekop rupiecie.',
      flavor:
        'Pod kamiennym sklepieniem stoją skrzynie, beczki i drabiny. Dalej na posadzce leży sterta połamanych desek, stoi stara beczka i okuta skrzynia, z przodu piętrzy się sterta cegieł z dawno zawalonej ściany, a w rogu sterta rupieci: deski, worki, sznury i potłuczone dzbany. Ktoś coś tu schował?',
      rules: [
        'Stukaj w cegły, deski, beczkę, skrzynię albo rupiecie: z każdym stuknięciem w górę bucha obłok kurzu, sypie się piasek i lecą odłamki, a co trzy stuknięcia rzecz robi się mniejsza – beczka i skrzynia pękają, sterty maleją. Drewno stuka inaczej niż kamień.',
        'Gdy rozkopiesz coś do końca, zobaczysz, co kryło. W skrzyni bywa więcej, pod cegłami i deskami rzeczy lepsze, a w beczce i rupieciach najczęściej zwykłe. Weź je do plecaka.',
      ],
      keyHint: 'Klucz nie zmienia rzeczy do rozkopania – rzadszy daje lepsze znaleziska.',
    },
    quartermaster: {
      name: 'Schowek kwatermistrza',
      short: 'Przeszukiwanie w mroku: zapal lampy, rozbij beczkę i skrzynię.',
      flavor:
        'Schowek tonie w mroku – ledwo widać zarysy regałów z beczkami, skrzyń i worków. Pod sklepieniem wiszą zgaszone latarnie, kilka czeka na ścianach, a na stoliku przy księdze zapasów stoi świeca. Kto je zapali, zobaczy, co kwatermistrz tu schował.',
      rules: [
        'Stukaj w latarnie i świecę, żeby je zapalić: każda rozświetla kawałek pokoju wokół siebie, a cały schowek robi się trochę jaśniejszy. Gdy zapalisz wszystkie, zrobi się zupełnie jasno.',
        'Rzeczy do rozbicia widać dopiero, gdy padnie na nie dość światła. Stukaj w nie: z każdym stuknięciem bucha kurz i lecą drzazgi, a co trzy stuknięcia rzecz pęka coraz bardziej.',
        'Gdy rozbijesz coś do końca, zobaczysz, co kryło. W skrzyni bywa więcej, w beczce najczęściej zwykłe rzeczy. Weź je do plecaka.',
      ],
      keyHint: 'Klucz nie zmienia rzeczy do rozbicia – rzadszy daje lepsze znaleziska.',
    },
    shrine: {
      name: 'Kapliczka',
      short: 'Błogosławieństwo: jedno z trzech na resztę drogi.',
      flavor: 'Mała kapliczka w ścianie, a przed nią trzy świeczki.',
      rules: [
        'Kapliczka ofiaruje trzy błogosławieństwa. Wybierasz jedno – działa do końca wyprawy.',
        'Tutaj działa, dopóki nie zamkniesz komnat testowych, więc możesz je sprawdzić w innych pokojach: siłę w walkach, zwinność w zamku i pułapkach, szczęście w schowkach.',
      ],
      keyHint: '',
    },
    merchant: {
      name: 'Wędrowny kupiec',
      short: 'Zakupy: towary za złoto z wyprawy.',
      flavor: '„Oliwa, mikstury, juki! Tanio, bo jeszcze nikt nie wrócił, żeby się poskarżyć…”',
      rules: [
        `Płacisz złotem z sakiewki. W komnatach testowych zaczynasz z ${TEST_PURSE} złota, a komnaty dorzucają złoto za gwiazdki.`,
        'Kupione rzeczy działają do końca wyprawy (tutaj: dopóki nie zamkniesz komnat testowych).',
      ],
      keyHint: '',
    },
    campfire: {
      name: 'Ognisko',
      short: 'Odpoczynek: pochodnia albo ostrzejsza broń.',
      flavor: 'Ktoś zostawił tu jeszcze ciepłe ognisko i worek.',
      rules: [
        'Wybierz jedno: odpocznij (pochodnia pali się dłużej) albo naostrz broń (+15% obrażeń).',
        'Potem przeszukaj worek zostawiony przy ognisku.',
      ],
      keyHint: '',
    },
  },
  traps: {
    jump: 'Skocz!',
    trap: (trap: number, traps: number) => `Ostrze ${trap} z ${traps}`,
    hearts: (hearts: number) => `Serca: ${hearts} z ${HEARTS}`,
    states: { up: 'Ostrze w górze – skacz!', shaking: 'Drży – za późno!', down: 'Ostrze w dole' },
    more: (blades: number) => `jeszcze ${countLabel(blades, BLADES)}`,
    passed: 'Przeskoczone!',
    through: 'Korytarz za Tobą!',
    hit: 'Au! Ostrze drasnęło Pufka.',
    turnBack: 'Ostatnie serce… Pufek zawraca.',
    tip: 'Skacz, zanim ostrze zadrży – skok trwa chwilę.',
    summary: (hits: number, passed: number) => `Ostrza za Tobą: ${passed} · trafienia: ${hits}`,
  },
  mirrors: {
    rule: 'Obracaj lustra, aż światło trafi w kryształ.',
    solved: 'Światło trafiło w kryształ!',
    dark: 'Kryształ pozostał ciemny.',
    lamp: 'Latarnia',
    crystal: 'Kryształ',
    turn: (row: number, column: number, mirror: string) =>
      `Lustro ${mirror} w rzędzie ${row}, kolumnie ${column} – obróć`,
    hint: 'Podpowiedź (−1 gwiazdka)',
    hintIn: (seconds: number) => `Podpowiedź za ${seconds} s`,
    giveUp: 'Poddaj się',
    starsRule: (three: number, two: number) => `3 gwiazdki do ${three} s, 2 do ${two} s, potem 1.`,
    summary: (seconds: number, hints: number) =>
      `Czas: ${seconds} s${hints > 0 ? ` · podpowiedzi: ${hints}` : ''}`,
    unsolved: 'Światło nie dotarło do kryształu.',
  },
  sphinx: {
    question: (question: number, questions: number) => `Pytanie ${question} z ${questions}`,
    fromCards: 'Z Twoich fiszek',
    fromRiddles: 'Zagadki (za mało fiszek)',
    right: 'Dobrze! Sfinks kiwa głową.',
    wrong: (answer: string) => `Nie – dobra odpowiedź to: ${answer}`,
    late: (answer: string) => `Za późno! Dobra odpowiedź to: ${answer}`,
    next: 'Następne pytanie',
    done: 'Koniec pytań',
    summary: (right: number, asked: number) => `Dobre odpowiedzi: ${right} z ${asked}`,
    riddles: [
      {
        question: 'Co rano chodzi na czterech nogach, w południe na dwóch, a wieczorem na trzech?',
        answers: ['Człowiek', 'Kot', 'Smok', 'Stół'],
      },
      {
        question: 'Co ma klucze, ale nie otwiera żadnych drzwi?',
        answers: ['Pianino', 'Strażnik', 'Zamek', 'Skrzynia'],
      },
      {
        question: 'Im więcej z niego zabierasz, tym większy się robi. Co to?',
        answers: ['Dół', 'Skarb', 'Plecak', 'Cień'],
      },
      { question: 'Co biegnie, choć nie ma nóg?', answers: ['Czas', 'Szlam', 'Pająk', 'Smok'] },
      { question: 'Ile to 7 × 8?', answers: ['56', '54', '64', '48'] },
      {
        question: 'Co ma szyjkę, ale nie ma głowy?',
        answers: ['Butelka', 'Smok', 'Kapelusz', 'Wąż'],
      },
      {
        question: 'Która planeta jest najbliżej Słońca?',
        answers: ['Merkury', 'Wenus', 'Mars', 'Ziemia'],
      },
      { question: 'Co ma zęby, ale nie gryzie?', answers: ['Grzebień', 'Smok', 'Mimik', 'Szczur'] },
      { question: 'Ile boków ma sześciokąt?', answers: ['6', '5', '8', '7'] },
      { question: 'Stolica Australii to…', answers: ['Canberra', 'Sydney', 'Melbourne', 'Perth'] },
      { question: 'Ile minut ma doba?', answers: ['1440', '1200', '1600', '1340'] },
      { question: 'Który pierwiastek ma symbol O?', answers: ['Tlen', 'Złoto', 'Osm', 'Ołów'] },
      { question: 'Ile to 15% z 200?', answers: ['30', '15', '20', '35'] },
      {
        question: 'Kto napisał „Pana Tadeusza”?',
        answers: ['Adam Mickiewicz', 'Juliusz Słowacki', 'Henryk Sienkiewicz', 'Bolesław Prus'],
      },
    ] satisfies readonly Riddle[],
  },
  fight: {
    life: (hp: number, max: number) => `Życie: ${hp} / ${max}`,
    combo: (combo: number, times: string) => `Combo ${combo} · ×${times}`,
    hit: (name: string) => `Uderz: ${name}`,
    begin: 'Walcz!',
    won: 'Pokonany!',
    lost: 'Uciekł Ci…',
    wonIn: (seconds: number) => `Pokonany w ${seconds} s`,
    guardianLeft: 'Strażnik uciekł w głąb lochów…',
    shield: 'Tarcza – nie klikaj!',
    shieldSoon: 'Podnosi tarczę!',
    reflected: 'Odbite!',
    counter: 'Kontra ×2!',
    guard: 'Atakuje! Trafiaj w kółka.',
    finish: 'Wykończ go!',
    weakPoint: 'Słaby punkt',
    critical: 'KRYTYK!',
    circle: 'Kółko: trafiaj, gdy pierścień się zamknie',
    judgements: { perfect: 'Idealnie!', good: 'Dobrze', miss: 'Pudło' },
    ability: '🔥 Ognisty podmuch zwierzaka',
    phase: (phase: number) => `faza ${phase} z 3`,
    guardians: {
      common: 'Szlamowy Strażnik',
      rare: 'Kamienny Golem',
      epic: 'Upiorny Rycerz',
      legendary: 'Smok Pieczary',
    } satisfies Readonly<Record<KeyRarity, string>>,
  },
  golem: {
    kicker: (level: number) => `Lochy · poziom ${level}`,
    guardians: {
      golem: {
        name: 'Mszysty Strażnik',
        quirk: null,
        move: 'Ładuje turbo atak: przerwij go, rysując palcem runę po świecących punktach, od pierwszego do ostatniego.',
      },
      mushroom: {
        name: 'Grzybowy troll',
        quirk: 'Odrasta, gdy przestajesz go bić – trucizna to zatrzymuje.',
        move: 'Leczy się kulami życia: zbij je, zanim do niego wrócą.',
      },
      beetle: {
        name: 'Kryształowy żuk',
        quirk:
          'Kryształowy pancerz: mocniejsza tarcza, a przez nią przebija się tylko dziesiąta część kliknięcia.',
        move: 'Strzela seriami kryształów: stuknij w złoty krąg na posadzce, gdy kryształ do niego doleci. Idealnie w czas – kontra!',
      },
      forge: {
        name: 'Kuźniany golem',
        quirk: 'Żar z paleniska: po złamaniu tarcza wraca szybciej.',
        move: 'Rozgrzewa turbo atak z kuźni: przerwij go runą albo Mrozem.',
      },
      dragon: {
        name: 'Drzewny smok',
        quirk: 'Prastary: więcej życia, a słaby punkt przeskakuje szybciej.',
        move: 'Gasi światło: latarnia i czary milkną, dopóki nie znajdziesz w ciemności ukrytego światła.',
      },
      keeper: {
        name: 'Klucznik',
        quirk:
          'Strażnik drzwi do lochów: nie da się pokonać, zanim nie pokaże wszystkich sztuczek.',
        move: 'Robi po kolei wszystko, co strażnicy: turbo atak, leczenie, serię odłamków i mrok.',
      },
    } satisfies Readonly<
      Record<
        GuardianId,
        { readonly name: string; readonly quirk: string | null; readonly move: string }
      >
    >,
    weakness: (skill: string) => `Słabość: ${skill} ×2`,
    weakBadge: '×2',
    weakHit: 'Słabość! ×2',
    unleash: 'Uwolnij Blask!',
    unleashHelp:
      'Moc Latarni pełna – stuknij, żeby uwolnić Blask Latarni: tarcza pęka, a strażnik dostaje potężny cios (klawisz 4)',
    unleashSub: 'BLASK!',
    heal: (amount: number) => `+${amount}`,
    monster: (name: string) => `${name} – klikaj, żeby go bić`,
    life: (hp: number, max: number) => `${hp} / ${max}`,
    lifeLabel: (hp: number, max: number) => `Życie strażnika: ${hp} z ${max}`,
    shieldLabel: (shield: number, max: number) =>
      shield > 0 ? `Tarcza: ${shield} z ${max}` : 'Tarcza złamana',
    timeLabel: (seconds: number) => `Zostało ${seconds} s`,
    frozenLabel: (seconds: number) => `Czas zamrożony, zostało ${seconds} s`,
    goldLabel: (gold: number) => `Złoto z tej walki: ${gold}`,
    pause: 'Pauza',
    combo: (combo: number) => `COMBO x${combo}`,
    crit: 'KRYT!',
    weakPoint: 'Słaby punkt – uderz!',
    lantern: (percent: number) => `Moc Latarni ${percent}%`,
    skills: { spark: 'Iskra', elixir: 'Eliksir', frost: 'Mróz' } satisfies Readonly<
      Record<GolemSkill, string>
    >,
    skillHelp: {
      spark: `Iskra (${SKILL_COST.spark}% mocy): kruszy tarczę, a gdy tarczy nie ma, trafia krytycznie`,
      elixir: `Eliksir (${SKILL_COST.elixir}% mocy): trucizna przez tarczę przez 6 sekund`,
      frost: `Mróz (${SKILL_COST.frost}% mocy, raz na poziom): zatrzymuje czas na 5 sekund`,
    } satisfies Readonly<Record<GolemSkill, string>>,
    cost: (cost: number) => `${cost}%`,
    used: 'zużyty',
    moves: {
      turbo: (seconds: string) => `TURBO ATAK! ${seconds} s`,
      turboHint: 'PRZERWIJ RUNĄ!',
      heal: (left: number) => `LECZENIE! ZBIJ KULE · ${left}`,
      volley: (shot: number, total: number) => `SERIA ATAKÓW ${shot}/${total}`,
      dark: 'MROK! SZUKAJ ŚWIATŁA',
    },
    fx: {
      popped: 'ZBITE!',
      guard: 'ODBIJ!',
      blocked: 'ODBITE!',
      counter: 'KONTRA!',
      early: 'Za wcześnie',
      light: 'ŚWIATŁO!',
      timeLost: (seconds: number) => `−${seconds.toLocaleString('pl-PL')} s`,
    },
    /** The turn bar over the fight. */
    turns: {
      names: {
        attack: 'Twój atak',
        turbo: 'Turbo atak',
        heal: 'Leczenie strażnika',
        volley: 'Seria ataków',
        dark: 'Mrok',
      } satisfies Readonly<Record<TurnKind, string>>,
      hidden: 'ruch strażnika, jeszcze nieznany',
      badge: (seconds: number) => `${seconds} s`,
      /** A move that comes when the guardian's life is down to this share (the keeper's). */
      lifeBadge: (percent: number) => `${percent}%`,
      label: (
        now: string,
        seconds: number | null,
        next: readonly string[],
        lifeAt: number | null = null,
      ) =>
        `Tury. Teraz: ${now}${seconds === null ? '' : `, jeszcze ${seconds} s`}` +
        `${lifeAt === null ? '' : `, aż życie strażnika spadnie do ${lifeAt}%`}.` +
        (next.length > 0 ? ` Potem: ${next.join(', ')}.` : ''),
    },
    orb: 'Kula leczenia – zbij ją',
    guardHelp: 'Złoty krąg – stuknij, gdy doleci kryształ (klawisz F)',
    lanternOut: 'Latarnia zgasła',
    announce: {
      turbo: 'Turbo atak! Narysuj runę po świecących punktach.',
      heal: 'Strażnik się leczy! Zbij kule.',
      volley: 'Seria kryształów! Odbijaj je w złotych kręgach.',
      dark: 'Zgasło światło! Szukaj go w ciemności.',
      light: 'Światło wróciło.',
      timeLost: (seconds: number) => `Trafienie: minus ${seconds.toLocaleString('pl-PL')} s`,
      shieldBroken: 'Tarcza złamana! Bij, póki jest odsłonięty!',
      shieldBack: 'Tarcza wróciła.',
      frozen: 'Mróz! Czas stanął.',
      poisoned: 'Trucizna działa.',
      unleash: 'Blask Latarni!',
    },
    intro: {
      title: (level: number) => `Poziom ${level}`,
      tips: [
        'Złoty celownik na runie to słaby punkt. Trafiaj w niego, żeby skruszyć tarczę.',
        'Kiedy tarcza pęknie, golem jest odsłonięty – klikaj szybko, wpadają krytyki.',
        'Mróz działa raz na poziom: zatrzymuje czas i podwaja obrażenia tarczy.',
        'Eliksir sączy truciznę nawet przez tarczę, a Iskra bez tarczy trafia krytycznie.',
      ],
      stats: (hp: number, seconds: number) => `${hp} życia · ${seconds} sekund`,
      go: 'Do walki!',
    },
    won: {
      title: 'Strażnik pokruszony!',
      gold: (gold: number) => `+${gold} złota`,
      next: (level: number) => `Poziom ${level} ›`,
      take: (gold: number) => `Zabierz łup (${gold} złota)`,
    },
    lost: {
      title: 'Czas minął!',
      text: 'Strażnik poskładał się z kamieni.',
      summary: (levels: number, gold: number) =>
        levels === 0 ? 'Tym razem bez łupu.' : `Pokonane poziomy: ${levels} · złoto: ${gold}`,
      end: 'Zakończ walkę',
    },
    paused: {
      title: 'Walka wstrzymana',
      resume: 'Wracam do walki',
      flee: 'Uciekam z lochu',
    },
    summary: (levels: number) =>
      levels === 0 ? 'Strażnik został w lochu…' : `Pokonane poziomy: ${levels}`,
  },
  goldRush: {
    things: { coin: 'Moneta', gem: 'Klejnot', bomb: 'Bomba' },
    caught: (gold: number) => `Złoto: ${gold}`,
    summary: (gold: number, best: number) => `Złapane złoto: ${gold} z ${best}`,
  },
  vault: {
    chest: (chest: number) => `Skrzynia ${chest}`,
    open: 'Otwórz',
    yours: 'Twoja',
    peek: 'Skrzynia otwarta!',
    opened: (chest: number) => `Otwarta skrzynia ${chest}`,
    mimic: 'To mimik! Klikaj, ile sił!',
    mimicName: 'Mimik',
    mimicWon: 'Mimik pokonany – wypluł skarb!',
    mimicLost: 'Mimik uciekł z łupem…',
    others: 'W pozostałych skrzyniach było:',
    mimicInside: 'mimik',
    take: 'Zabierz łup',
  },
  shrine: {
    take: 'Przyjmij',
    taken: (name: string) => `Błogosławieństwo: ${name}`,
  },
  blessings: {
    might: { name: 'Siła', effect: '+20% obrażeń', emoji: '💪' },
    rhythm: { name: 'Rytm', effect: 'Combo trwa o 0,2 s dłużej', emoji: '🥁' },
    packs: { name: 'Juki', effect: '+2 miejsca w plecaku', emoji: '🎒' },
    flame: { name: 'Płomień', effect: '+45 s pochodni', emoji: '🔥' },
    fortune: { name: 'Fortuna', effect: 'Szczęście +40%: lepszy łup w schowkach', emoji: '🍀' },
    nimble: { name: 'Zwinne łapki', effect: '+6 zwinności', emoji: '🐾' },
  } satisfies Readonly<Record<BlessingId, { name: string; effect: string; emoji: string }>>,
  merchant: {
    purse: (gold: number) => `W sakiewce: ${gold} złota`,
    buy: (price: number) => `Kup za ${price} złota`,
    tooDear: (price: number) => `Za drogo (${price} złota)`,
    bought: 'Kupione!',
    nothing: 'Nic nie kupujesz.',
    summary: (wares: string) => `Kupione: ${wares}`,
    leave: 'Idź dalej',
  },
  wares: {
    oil: { name: 'Oliwa do pochodni', effect: '+30 s pochodni', emoji: '🪔' },
    potion: { name: 'Mikstura siły', effect: '+25% obrażeń', emoji: '🧪' },
    packs: { name: 'Juki', effect: '+1 miejsce w plecaku', emoji: '🎒' },
  } satisfies Readonly<Record<WareId, { name: string; effect: string; emoji: string }>>,
  campfire: {
    chose: (name: string) => `Przy ognisku: ${name}`,
    rest: { name: 'Odpocznij', effect: '+30 s pochodni', emoji: '🏕️' },
    sharpen: { name: 'Naostrz broń', effect: '+15% obrażeń', emoji: '⚔️' },
  },
  runes: {
    names: ['Runa ognia', 'Runa wody', 'Runa wiatru', 'Runa ziemi', 'Runa gwiazd', 'Runa księżyca'],
    round: (round: number, of: number) => `Runda ${round} z ${of}`,
    sealsLabel: (won: number, of: number) => `Zapłonęło kręgów: ${won} z ${of}`,
    watch: 'Patrz uważnie…',
    watchBackwards: 'Patrz uważnie… ta runda na wspak!',
    repeat: 'Twoja kolej!',
    repeatBackwards: 'Twoja kolej – od ostatniej do pierwszej!',
    right: 'Dobrze! Krąg zapłonął.',
    wrong: 'Pomyłka – runy gasną. Właściwa była ta, która mruga.',
    allLit: 'Cała ściana płonie!',
    summary: (won: number) => `Powtórzone rundy: ${won} z ${RUNE_ROUNDS}`,
  },
  lock: {
    now: 'Teraz!',
    ready: 'Naciśnij, gdy igła stoi na zielonym polu.',
    pin: (pin: number, of: number) => `Zapadka ${pin} z ${of}`,
    picksLeft: (left: number) => `Wytrychy: ${left} z ${LOCKPICKS}`,
    set: 'Klik! Zapadka zaskoczyła.',
    perfect: `Idealnie! +${PERFECT_GOLD} złota`,
    miss: 'Zgrzyt! Wytrych pękł.',
    broken: 'Wszystkie wytrychy pękły. Drzwi skarbczyka zostają zamknięte.',
    opened: 'Drzwi skarbczyka otwarte!',
    summary: (misses: number, perfects: number) =>
      `Pęknięte wytrychy: ${misses} z ${LOCKPICKS} · idealne zapadki: ${perfects}`,
  },
  points: (points: number) => `Punkty: ${points}`,
  secondsLeft: (seconds: number) => `${seconds} s`,
  slimes: { slime: 'Szlam', gold: 'Złoty szlam', bomb: 'Bomba', hole: 'Pusta dziura' },
  stars: (stars: number) => `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
  starsLabel: (stars: number) => `${stars} z 3 gwiazdek`,
  score: (score: number, best: number) => `Punkty: ${score} z ${best}`,
  goldEarned: (gold: number) => `+${gold} złota`,
  searchHeading: 'Schowki w komnacie',
  /** A painted room with things on it to dig through. */
  scene: {
    /** What to tap, from the things in the room ("beczkę", "skrzynię"…). */
    hint: (things: readonly string[]) =>
      `Stukaj w ${listPl(things)}, żeby zobaczyć, co ${things.length > 1 ? 'kryją' : 'kryje'}.`,
    /** A dark room, while some of its lamps are not lit. */
    darkHint: (lit: number, lamps: number) =>
      lit === 0
        ? 'Tu panuje mrok. Stukaj w latarnie i świecę, żeby je zapalić i zobaczyć, co kryje pokój.'
        : `Zapalone: ${lit} z ${lamps}. Każda lampa rozświetla kawałek pokoju – zapal kolejne, żeby zobaczyć resztę.`,
    lamps: {
      bigHanging: 'Duża wisząca latarnia',
      smallHanging: 'Mała wisząca latarnia',
      pillarWall: 'Latarnia na filarze',
      shelfWall: 'Latarnia przy regałach',
      doorWall: 'Latarnia przy drzwiach',
      deskCandle: 'Świeca na stoliku',
    },
    lampOff: (name: string) => `${name} – stuknij, żeby zapalić`,
    lampLit: (name: string) => `${name} – pali się`,
    /** For each thing to dig through: what tapping does to it, it dug out, and what it hid. */
    /** For each look: what you tap (in the hint), what you do to it, what it is once done. */
    looks: {
      bricks: { tap: 'cegły', verb: 'rozkopać', done: 'rozkopana', found: 'Pod cegłami było:' },
      crate: { tap: 'skrzynię', verb: 'rozbić', done: 'rozbita', found: 'W skrzyni było:' },
      junk: {
        tap: 'rupiecie',
        verb: 'przekopać',
        done: 'przekopana',
        found: 'Pod rupieciami było:',
      },
      barrel: { tap: 'beczkę', verb: 'rozbić', done: 'rozbita', found: 'W beczce było:' },
      planks: { tap: 'deski', verb: 'rozrzucić', done: 'rozrzucona', found: 'Pod deskami było:' },
    },
    dig: (name: string, verb: string, left: number) =>
      `${name} – stuknij, żeby ${verb} (${
        left === 1 ? 'została 1 warstwa' : `zostały ${left} warstwy`
      })`,
    dug: (name: string, done: string) => `${name} – ${done}`,
  },
  lostOnLeave: 'Czego nie weźmiesz do plecaka, zostanie w komnacie.',
  stashes: {
    sack: 'Worek',
    barrel: 'Beczka',
    cabinet: 'Szafka',
    chest: 'Skrzynia',
    brick: 'Obluzowana cegła',
    vault: 'Skarbczyk za drzwiami',
    niche: 'Nisza za runami',
    pack: 'Zgubiony plecak śmiałka',
    crystal: 'Kryształowa skrytka',
    sarcophagus: 'Sarkofag',
    guardianChest: 'Skrzynia strażnika',
    rubble: 'Sterta cegieł',
    crate: 'Stara skrzynia',
    junk: 'Sterta rupieci',
    planks: 'Sterta desek',
  } satisfies Readonly<Record<StashKind, string>>,
  hidden: 'Coś tu błyszczy…',
  needsStars: (stars: number) =>
    stars === 1 ? 'otworzy się od 1 gwiazdki' : `otworzy się od ${stars} gwiazdek`,
  /** Why a stash of a room stays shut, where its room has a reason of its own. */
  lockedBecause: {
    vault: 'drzwi się nie otworzyły',
    crystal: 'światło nie dotarło do kryształu',
    guardianChest: 'otworzy się po zwycięstwie',
  } as Readonly<Partial<Record<StashKind, string>>>,
  hold: 'przytrzymaj, żeby przeszukać',
  searching: 'szukam…',
  searched: 'przeszukane',
  take: 'Weź',
  inBackpack: 'W plecaku',
  backpackButton: (used: number, slots: number) => `${used}/${slots}`,
  backpack: {
    title: 'Plecak',
    drop: 'Wyrzuć',
    full: (name: string) => `Plecak pełny. Wyrzuć coś, żeby zmieścić: ${name}.`,
    leave: 'Zostaw to',
    empty: 'Plecak jest pusty.',
    big: '2 miejsca',
  },
  out: {
    title: 'Wynosisz z komnaty',
    nothing: 'Wychodzisz z pustym plecakiem.',
    value: (value: number) => `Wartość łupu: ${value} złota`,
    gold: (gold: number) => `Złoto z komnaty: ${gold}`,
    effectsLast:
      'Efekty działają, dopóki nie zamkniesz komnat testowych (pochodnia liczy się dopiero w całej wyprawie).',
    again: 'Jeszcze raz',
  },
  items: {
    coins: { name: 'Garść monet', about: 'Brzęczą wesoło. Ktoś je tu zgubił.' },
    cheese: {
      name: 'Ser z historią',
      about: 'Pamięta lepsze czasy. Pachnie przygodą (i piwnicą).',
    },
    bone: { name: 'Kość do gryzienia (cudza)', about: 'Ktoś ją bardzo lubił.' },
    fork: {
      name: 'Widelec Króla Szczurów',
      about: 'Trzy zęby. Czwarty zaginął w niejasnych okolicznościach.',
    },
    plate: { name: 'Talerz z odciskiem łapki', about: 'Król Szczurów jadał z niego ser.' },
    buttons: {
      name: 'Sakiewka złotych guzików',
      about: 'Krasnoludy przyszywają je wszędzie, nawet do skarpet.',
    },
    page: { name: 'Strona dziennika śmiałka', about: '„Dzień 3. Szlamy znowu zjadły mi kanapkę…”' },
    treat: { name: 'Smakołyk dla zwierzaka', about: 'Chrupiący. Użyty w wyprawie: +3 zwinności.' },
    oil: { name: 'Oliwa do pochodni', about: 'Użyta w wyprawie: pochodnia pali się 30 s dłużej.' },
    parcel: { name: 'Zakurzony pakunek', about: 'Coś w nim grzechocze. Odkurz go w domu.' },
    chestCommon: {
      name: 'Zwykła skrzynia',
      about: 'Zabierz ją do domu: otworzy się, gdy się pouczysz.',
    },
    goblet: { name: 'Złoty puchar Króla Szczurów', about: 'Lekko obgryziony. Klejnot zastawy.' },
    candlestick: { name: 'Świecznik z woskowymi łzami', about: 'Płakał woskiem przez sto lat.' },
    fireflies: { name: 'Słoik świetlików', about: 'Mrugają do Ciebie. Chyba Cię lubią.' },
    helmet: { name: 'Hełm krasnoluda', about: 'Z dziurką na ucho.' },
    map: { name: 'Mapa z krzyżykiem', about: 'Krzyżyk oznacza miejsce. Tylko które?' },
    stashKey: {
      name: 'Klucz do skrytki nr 7',
      about: 'Gdzieś w lochach czeka skrytka z siódemką.',
    },
    strength: { name: 'Mikstura siły', about: 'Użyta w wyprawie: +25% obrażeń.' },
    shard: { name: 'Odłamek rzadkiego klucza', about: 'Pięć takich złoży się w rzadki klucz.' },
    casket: {
      name: 'Zamknięta szkatułka',
      about: 'Ktoś ją porządnie zamknął. Otwórz ją wytrychem w domu.',
    },
    scroll: { name: 'Nieznany zwój', about: 'Zapieczętowany. Rozwiń go w domu.' },
    chestRare: { name: 'Rzadka skrzynia', about: 'Okuta srebrem. Otworzy się, gdy się pouczysz.' },
    hammer: { name: 'Młotek, który nuci', about: 'Zawsze tę samą piosenkę.' },
    crystalBall: {
      name: 'Kryształowa kula',
      about: 'Widać w niej jutrzejszy sprawdzian. Wygląda na łatwy.',
    },
    catStatue: { name: 'Posąg kota bez nosa', about: 'Kot nosa nie potrzebował.' },
    scale: { name: 'Smocza łuska', about: 'Jeszcze ciepła.' },
    tooth: { name: 'Ząb smoka', about: 'Smok pewnie go szuka.' },
    petEgg: {
      name: 'Jajo w kropki',
      about: 'Coś się w nim rusza! Kiedyś wykluje się z niego zwierzak.',
    },
    chestEpic: {
      name: 'Epicka skrzynia',
      about: 'Mieni się fioletem. Otworzy się, gdy się pouczysz.',
    },
    crown: { name: 'Korona Smoczego Króla', about: 'Ciężka od klejnotów.' },
    dragonEgg: { name: 'Smocze jajo', about: 'Gorące w dotyku. Najcenniejszy skarb smoka.' },
    pufekStatue: {
      name: 'Złoty posążek Pufka',
      about: 'Skąd on się tu wziął? Wygląda zupełnie jak Pufek.',
    },
    chestLegendary: {
      name: 'Legendarna skrzynia',
      about: 'Złota, ze skrzydłami. Otworzy się, gdy się pouczysz.',
    },
  } satisfies Readonly<Record<ItemId, { readonly name: string; readonly about: string }>>,
};

const ROOMS_TO_EXPLORE: PluralForms = ['komnata', 'komnaty', 'komnat'];

interface LandCopy {
  readonly name: string;
  readonly description: string;
  /** Sleeps on the land's last floor, for now. */
  readonly guardian: string;
}

const dungeon = {
  eyebrow: (land: string) => `Lochy · ${land}`,
  /** The way down in the cellar's picture, for screen readers. */
  door: 'Wejście do lochów',
  doorName: 'Lochy',
  /** The cellar panel's button. */
  goDown: 'Zejdź do lochów',
  goDownHint: (floor: number, keys: number) => `Poziom ${floor} · ${countLabel(keys, KEYS)}`,
  back: 'Wróć do piwnicy',
  heading: (floor: number) => `Poziom ${floor}`,
  doneHeading: 'Lochy zbadane do dna!',
  /** The panel button that opens the plan of the floor Pufek is on. */
  planAction: 'Plan poziomu',
  sceneLabel: (floor: number, land: string) =>
    `Mapa lochów na starym pergaminie: od drzwi piwnicy kropkowana ścieżka schodzi przez pięć krain, poziom po poziomie. Zbadane poziomy są pokolorowane, niżej wiszą kłódki. Pufek stoi przy poziomie ${floor} (${land}).`,
  /** A floor on the map, for screen readers. */
  floorSpot: (floor: number) => `Plan poziomu ${floor}`,
  /** "PD" are experience points, as in Polish role-playing games. */
  levelInfo: (level: number, toNext: number) =>
    `Poziom odkrywcy ${level} · do następnego ${toNext}${NBSP}PD`,
  floorHint: (done: number, total: number) => `Zbadane: ${done} z ${total}${NBSP}komnat`,
  landsAction: 'Krainy',
  landsHint: 'Schemat lochów i skarby',
  lands: {
    corridors: {
      name: 'Stare korytarze',
      description: 'Kamienne korytarze tuż pod piwnicą. Pachnie kurzem i starymi świecami.',
      guardian: 'Kamienny golem',
    },
    crystals: {
      name: 'Kryształowe groty',
      description: 'Groty pełne świecących kryształów – łatwo się w nich zgubić.',
      guardian: 'Kryształowy żuk',
    },
    mushrooms: {
      name: 'Grzybowy gąszcz',
      description: 'Las wielkich grzybów, które świecą po ciemku.',
      guardian: 'Grzybowy troll',
    },
    lake: {
      name: 'Podziemne jezioro',
      description: 'Czarna woda, kamienne kładki i echo kapiących kropel.',
      guardian: 'Wodny wąż',
    },
    dragon: {
      name: 'Smocze leże',
      description: 'Gorące skały, kości i złoto. I coś, co chrapie bardzo głośno…',
      guardian: 'Smok',
    },
  } satisfies Readonly<Record<LandId, LandCopy>>,
  roomKinds: {
    entrance: 'Wejście',
    chamber: 'Komnata',
    treasure: 'Skarbiec',
    guardian: 'Komnata strażnika',
    stairs: 'Schody w dół',
    hoard: 'Smoczy skarbiec',
  } satisfies Readonly<Record<RoomKind, string>>,
  /** Where a found treasure waits: "w Garderobie". */
  treasurePlace: { cosmetic: 'Garderobie', gear: 'Zbrojowni' },
  floor: {
    title: (floor: number) => `Poziom ${floor}`,
    description: (land: string, index: number, lands: number) =>
      `${land} · kraina ${index} z ${lands}`,
    previous: (floor: number) => `Poziom ${floor} wyżej`,
    next: (floor: number) => `Poziom ${floor} niżej`,
    explored: (done: number, total: number) => `Zbadane komnaty: ${done} z ${total}`,
    roomXp: (xp: number) => `Komnata: ${xp}${NBSP}PD`,
    planLabel: (floor: number) => `Plan poziomu ${floor}`,
    pufekHere: 'Tu stoi Pufek',
    roomExplored: (number: number, kind: string) => `Komnata ${number}: ${kind}, zbadana`,
    roomUnknown: (number: number) => `Komnata ${number}: nieznana – wybierz`,
    chooseHint: 'Dotknij znaku zapytania, żeby wybrać, dokąd pójdzie Pufek.',
    explore: 'Zbadaj komnatę',
    cost: '1 klucz',
    keysLeft: (keys: number) => `Masz ${countLabel(keys, KEYS)}.`,
    noKeys: 'Nie masz kluczy – każde 30 min nauki daje jeden.',
    allExplored: 'Wszystkie komnaty tego poziomu są zbadane.',
    guardian: (name: string) =>
      `Tu mieszka strażnik krainy: ${name}. Na razie śpi – Pufek przejdzie obok na palcach, a za jego komnatę dostanie potrójne PD.`,
    treasureHidden: 'Gdzieś na tym poziomie leży skarb.',
    treasureFound: (name: string, place: string) =>
      `Skarb tego poziomu: ${name} – czeka w ${place}.`,
    hoard: 'Na samym dnie śpi smok na górze złota.',
    goDown: (floor: number) => `Zejdź na poziom ${floor}`,
  },
  result: {
    xp: (kind: string, xp: number) => `${kind}: +${xp}${NBSP}PD.`,
    levelUp: (level: number) => `Nowy poziom odkrywcy: ${level}!`,
    treasure: (name: string, place: string) => `Skarb! ${name} – czeka w ${place}.`,
    opened: (floor: number) => `Schody w dół – poziom ${floor} otwarty!`,
    guardian: 'Strażnik spał jak suseł – Pufek przemknął obok.',
    hoard: 'Smoczy skarbiec! Smok śpi na złocie…',
  },
  landsSheet: {
    title: 'Krainy lochów',
    description:
      'Pięć krain jedna pod drugą, w każdej pięć poziomów. Każdy klucz otwiera jedną komnatę, a każda komnata daje Pufkowi doświadczenie (PD) – im głębiej, tym więcej. Potwory na razie śpią.',
    explorer: 'Odkrywca',
    level: (level: number) => `Poziom ${level}`,
    xp: (into: number, need: number) => `${into} z ${need}${NBSP}PD do następnego poziomu`,
    progressLabel: 'Doświadczenie do następnego poziomu',
    rooms: (done: number, all: number) => `Zbadane komnaty: ${done} z ${all}`,
    power: (power: number) => `Siła ekwipunku: ${power}`,
    floors: (first: number, last: number) => `Poziomy ${first}–${last}`,
    difficulty: (level: number, max: number) => `Trudność ${level} z ${max}`,
    recommended: (power: number) => `Zalecana siła: ${power}`,
    treasures: 'Skarby',
    treasure: (name: string, floor: number) => `${name} · poziom ${floor}`,
    found: 'znaleziony',
    locked: (floor: number) => `Otworzy się, gdy Pufek zejdzie schodami z poziomu ${floor}.`,
    landRooms: (done: number, all: number) =>
      `Zbadane: ${done} z ${countLabel(all, ROOMS_TO_EXPLORE)}`,
    floorButton: (floor: number, status: string) => `Poziom ${floor}: ${status}`,
    floorStatus: {
      locked: 'zamknięty',
      open: 'otwarty',
      cleared: 'zbadany',
    } satisfies Readonly<Record<FloorStatus, string>>,
  },
};

const XP = 'pkt';

/** "5%" — a share as Polish percent. */
function percent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

interface XpSourceCopy {
  readonly name: string;
  /** How the points come, with the limits — the rules, in a sentence or two. */
  readonly rule: string;
}

const level = {
  title: 'Twój poziom',
  description: 'Rośnie razem z Twoją nauką.',
  /** The badge in the top bar, for screen readers. */
  badge: (level: number) => `Twój poziom: ${level}. Pokaż szczegóły`,
  plaqueTitle: (level: number) => `Poziom ${level}`,
  /** "1240 / 1500 pkt – do poziomu 8 brakuje 260" */
  plaqueText: (xp: number, to: number, next: number) =>
    `${formatNumber(xp)} / ${formatNumber(to)}${NBSP}${XP} – do poziomu ${next} brakuje ${formatNumber(to - xp)}`,
  progressLabel: 'Postęp do następnego poziomu',
  todayTitle: 'Dziś',
  todayXp: (xp: number) =>
    xp > 0 ? `+${formatNumber(xp)}${NBSP}${XP} doświadczenia` : 'Dziś jeszcze bez punktów.',
  /** How a further minute of study counts today, with the time it still counts like that. */
  rate: {
    full: (leftMs: number) =>
      `Nauka liczy się dziś w całości jeszcze przez ${formatDuration(leftMs)}.`,
    half: (leftMs: number) =>
      `Po ${formatDuration(FULL_STUDY_PER_DAY)} nauki minuta daje już pół punktu – jeszcze przez ${formatDuration(leftMs)}.`,
    none: `Ponad ${formatDuration(MAX_STUDY_PER_DAY)} nauki: na dziś czas już nie dodaje punktów. Jutro znowu w całości – odpocznij!`,
  },
  sourcesTitle: 'Skąd masz doświadczenie',
  sources: {
    study: {
      name: 'Nauka',
      rule: `${XP_PER_MINUTE}${NBSP}${XP} za każdą minutę nauki. Dziennie do ${formatDuration(FULL_STUDY_PER_DAY)} w całości, potem do ${formatDuration(MAX_STUDY_PER_DAY)} po pół punktu, a ponad to już nic.`,
    },
    streak: {
      name: 'Seria dni',
      rule: `Ogień w kominku dodaje ${percent(STREAK_BONUS_STEP)} do punktów za naukę za każdy kolejny dzień serii – najwyżej ${percent(STREAK_BONUS_MAX)}.`,
    },
    focus: {
      name: 'Skupienie',
      rule: `Za długą sesję: ${[...FOCUS_BONUSES]
        .reverse()
        .map((bonus) => `od ${formatDuration(bonus.minMs)} +${bonus.xp}`)
        .join(', ')} (najwyżej ${FOCUS_BONUSES_PER_DAY} sesji dziennie).`,
    },
    notes: {
      name: 'Opisy sesji',
      rule: `+${NOTE_XP} za opis, nad czym pracujesz, w sesji od ${formatDuration(NOTE_MIN_SESSION)} (najwyżej ${NOTES_PER_DAY} dziennie).`,
    },
    plans: {
      name: 'Plany',
      rule: `+${PLAN_XP} za odhaczone zadanie albo spotkanie z kalendarza, wpisane najpóźniej w jego dniu (najwyżej ${PLANS_PER_DAY} dziennie).`,
    },
    achievements: {
      name: 'Osiągnięcia',
      rule: `+${ACHIEVEMENT_XP} za każde zdobyte osiągnięcie.`,
    },
    dungeon: {
      name: 'Lochy',
      rule: `+${ROOM_XP} za każdą zbadaną komnatę i +${NEW_FLOOR_XP} za zejście na nowy poziom lochów.`,
    },
  } satisfies Readonly<Record<XpSource, XpSourceCopy>>,
  points: (xp: number) => `${formatNumber(xp)}${NBSP}${XP}`,
  fairPlay:
    'Poziom pokazuje prawdziwy postęp: zapomniany stoper, setki minutowych sesji czy zadania dopisane po fakcie nic tu nie dadzą.',
  reachedTitle: 'Ostatnie awanse',
  reached: (level: number) => `Poziom ${level}`,
  reachedOn: (at: number) => formatDate(at),
  firstLevelUp: (xp: number) => `Pierwszy awans, na poziom 2, po ${formatNumber(xp)}${NBSP}${XP}.`,
  /** In the session summary. */
  gained: (xp: number) => `+${formatNumber(xp)}${NBSP}${XP} doświadczenia`,
  levelUp: (level: number) => `Awans! Masz teraz poziom ${level}.`,
  toNext: (left: number, next: number) =>
    `Do poziomu ${next} brakuje ${formatNumber(left)}${NBSP}${XP}.`,
  noteHint: `Opis sesji to +${NOTE_XP}${NBSP}${XP} doświadczenia.`,
  /** In the Chronicle. */
  name: 'Twój poziom',
  hint: (level: number, left: number) =>
    `Poziom ${level} · do następnego ${formatNumber(left)}${NBSP}${XP}`,
};

const roomStatus: Readonly<Record<RoomStatus, string>> = {
  available: 'Otwarte',
  locked: 'Zamknięte',
  comingSoon: 'Wkrótce',
};

/** Every text the player sees. Keeping them here makes wording changes (and translations) easy. */

const CARDS: PluralForms = ['karta', 'karty', 'kart'];
const FLASHCARDS: PluralForms = ['fiszka', 'fiszki', 'fiszek'];
/** Days of the week as after "na": "na środę" (0 = Sunday). */
const WEEKDAYS_FOR = [
  'niedzielę',
  'poniedziałek',
  'wtorek',
  'środę',
  'czwartek',
  'piątek',
  'sobotę',
] as const;

/** "dziś", "jutro", "za 3 dni" — or, looking back, "wczoraj", "5 dni temu". */
function countdown(day: DayKey, today: DayKey): string {
  const days = daysBetween(today, day);
  if (days === 0) return 'dziś';
  if (days === 1) return 'jutro';
  if (days === 2) return 'pojutrze';
  if (days === -1) return 'wczoraj';
  return days > 0 ? `za ${countLabel(days, DAYS)}` : `${countLabel(-days, DAYS)} temu`;
}

/** By when a task is to be done: "na dziś", "na piątek", "na 18 grudnia", "2 dni po terminie". */
function taskDue(day: DayKey, today: DayKey): string {
  const days = daysBetween(today, day);
  if (days < 0) return `${countLabel(-days, DAYS)} po terminie`;
  if (days === 0) return 'na dziś';
  if (days === 1) return 'na jutro';
  if (days < 7) return `na ${WEEKDAYS_FOR[weekdayOf(day)]}`;
  return `na ${formatCalendarDate(day, today)}`;
}

/** "3 z 8 tematów" */
function topicsOf(done: number, total: number): string {
  return `${done} z ${total} ${total === 1 ? 'tematu' : 'tematów'}`;
}

/** Whole percent of a share, 0 for nothing at all. */
function percentOf(done: number, total: number): number {
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

const book = {
  title: 'Księga Alchemika',
  /** On the tag by the shelf: short, so it fits beside Pufek on a phone. */
  spot: 'Księga',
  spotLabel: (due: number) =>
    due > 0
      ? `Księga Alchemika – ${countLabel(due, CARDS)} do powtórki`
      : 'Księga Alchemika – fiszki, zadania, notatki i terminy',
  close: 'Zamknij księgę',
  dateLine: (weekday: string, date: string) => `${weekday}, ${date}`,
  searchLabel: 'Szukaj w księdze',
  searchPlaceholder: 'Szukaj w księdze…',
  clearSearch: 'Wyczyść szukanie',
  streak: (days: number) => (days === 0 ? 'Zacznij serię' : `${countLabel(days, DAYS)} z rzędu`),
  streakLabel: (days: number) =>
    days === 0
      ? 'Seria nauki: jeszcze się nie zaczęła'
      : `Seria nauki: ${countLabel(days, DAYS)} z rzędu`,
  chapters: 'Rozdziały księgi',
  tabs: {
    today: 'Dziś',
    flashcards: 'Fiszki',
    tasks: 'Zadania',
    notes: 'Notatki',
    dates: 'Terminy',
    progress: 'Postęp',
  },
  undo: 'Cofnij',
  save: 'Zapisz',
  cancel: 'Anuluj',
  edit: (what: string) => `Zmień: ${what}`,
  remove: (what: string) => `Usuń: ${what}`,
  removed: (what: string) => `Usunięto „${what}”.`,
  crossOut: (what: string) => `Wykreśl: ${what}`,
  crossedOut: (what: string) => `Wykreślono „${what}”.`,
  full: 'Tu nie ma już miejsca – usuń coś starego, by dopisać nowe.',
  optional: '(nieobowiązkowo)',
  collapse: 'Zwiń',
  countdown,
  taskDue,
  /** On the leaf of a tear-off calendar: "gru". */
  monthsShort: ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'],
  wholeDay: 'cały dzień',
  when: 'Kiedy?',
  quickDays: { today: 'Dziś', tomorrow: 'Jutro', week: 'Za tydzień' },

  today: {
    planHeading: (date: string) => `Plan dnia • ${date}`,
    knowledgeHeading: 'Nauka & baza wiedzy',
    tasks: 'Zadania na dziś',
    tasksDone: (done: number, total: number) =>
      `${done}/${total} ukończone (${percentOf(done, total)}%)`,
    tasksProgress: 'Zadania na dziś zrobione',
    noTasks: 'Na dziś nic nie zaplanowano. Dopisz zadanie albo odpocznij!',
    overdue: 'Zaległe',
    addTask: 'Dodaj zadanie',
    dates: 'Spotkania & wydarzenia',
    noDates: 'Dziś żadnych spotkań ani sprawdzianów.',
    newMeeting: 'Nowe spotkanie',
    quickNote: 'Szybka notatka',
    noQuickNote: 'Przypnij notatkę pinezką, a zawsze będzie tu pod ręką.',
    pinNote: 'Przypnij notatkę',
    /** The pile of pinned notes: which sheet is on top. */
    pileCount: (shown: number, count: number) => `${shown}/${count}`,
    nextPinned: (shown: number, count: number) =>
      `Następna przypięta notatka (teraz ${shown} z ${count})`,
    pinnedShown: (shown: number, count: number, text: string) =>
      `Przypięta notatka ${shown} z ${count}: ${text}`,
    openNote: (text: string) => `Otwórz notatkę: ${text}`,
    decks: 'Talie fiszek',
    due: (cards: number) =>
      cards === 0
        ? 'Na dziś wszystko powtórzone!'
        : `${countLabel(cards, CARDS)} do powtórki na dziś`,
    deckDue: (name: string, cards: number) => `${name} (${cards})`,
    start: 'Rozpocznij naukę',
    newDeck: 'Nowa talia',
    noDecks: 'Załóż pierwszą talię i dopisz do niej fiszki.',
    upcoming: 'Najbliższe terminy',
    noUpcoming: 'Żadnych terminów na horyzoncie.',
    projects: 'Postęp nauki',
    noProjects: 'Rozpisz naukę na tematy w projekcie i odhaczaj, co już umiesz.',
    notebook: 'Notatnik',
    noNotes: 'Pusto. Zapisz coś, o czym chcesz pamiętać.',
    newNote: 'Utwórz notatkę',
    more: (count: number) => `i jeszcze ${count}…`,
    addBlock: 'Dodaj nowy klocek',
    addBlockHint: 'Co chcesz teraz dodać do księgi?',
    blocks: {
      card: 'Fiszka',
      task: 'Zadanie',
      meeting: 'Spotkanie',
      note: 'Notatka',
    },
    newProject: 'Nowy projekt',
  },

  tasks: {
    heading: 'Zadania',
    subheading: 'Najbliższe na górze',
    priorities: {
      high: 'Bardzo ważne',
      normal: 'Ważne',
      low: 'Mało ważne',
    } satisfies Record<PlanPriority, string>,
    emptyGroup: 'Nic tu nie czeka.',
    done: (count: number) => `Zrobione (${count})`,
    form: {
      heading: 'Nowe zadanie',
      editHeading: 'Zmień zadanie',
      what: 'Co trzeba zrobić?',
      placeholder: 'Np. przeczytać rozdział 4',
      priority: 'Jak ważne?',
      add: 'Dodaj zadanie',
    },
    add: 'Dodaj zadanie',
  },

  dates: {
    heading: 'Terminy',
    subheading: 'Egzaminy, testy i spotkania',
    week: 'Najbliższe 7 dni',
    noWeek: 'Ten tydzień jest wolny od terminów.',
    later: 'Później',
    past: (count: number) => `Minione (${count})`,
    empty: 'Wpisz egzamin, test albo spotkanie, a księga policzy, ile dni zostało.',
    add: 'Dodaj termin',
    form: {
      heading: 'Nowy termin',
      editHeading: 'Zmień termin',
      kind: 'Co to za termin?',
      what: 'Co?',
      from: 'Od godziny',
      to: 'Do godziny',
      endBeforeStart: 'Koniec musi być później niż początek.',
      add: 'Dodaj termin',
    },
  },

  notes: {
    heading: 'Notatki',
    subheading: 'Krótko, żeby nie zapomnieć',
    pinned: 'Przypięte',
    others: 'Pozostałe',
    empty: 'Tu zapiszesz krótkie notatki – wszystko, o czym łatwo zapomnieć.',
    pin: 'Przypnij',
    unpin: 'Odepnij',
    pinLabel: (pinned: boolean, text: string) => `${pinned ? 'Odepnij' : 'Przypnij'}: ${text}`,
    add: 'Dodaj notatkę',
    form: {
      heading: 'Nowa notatka',
      editHeading: 'Zmień notatkę',
      text: 'Treść',
      placeholder: 'Np. oddać książkę do biblioteki w piątek',
      color: 'Kolor karteczki',
      pinned: 'Przypnij jako szybką notatkę',
      add: 'Zapisz notatkę',
    },
    colors: {
      yellow: 'Żółta',
      pink: 'Różowa',
      green: 'Zielona',
      blue: 'Niebieska',
    } satisfies Record<NoteColor, string>,
  },

  flashcards: {
    heading: 'Fiszki',
    subheading: 'Powtórki wtedy, kiedy trzeba',
    decks: 'Twoje talie',
    noDecks: 'Nie masz jeszcze talii. Załóż pierwszą – np. „Angielski: słówka”.',
    deckMeta: (cards: number, due: number) =>
      `${countLabel(cards, FLASHCARDS)} · do powtórki: ${due}`,
    known: (known: number, total: number) => `Opanowane: ${known} z ${total}`,
    openDeck: (name: string) => `Otwórz talię ${name}`,
    allDecks: 'Wszystkie talie',
    pickDeck: 'Wybierz talię z listy, żeby zobaczyć jej fiszki.',
    learn: (due: number) => (due > 0 ? `Ucz się (${due})` : 'Nic do powtórki'),
    learnAll: (due: number) => `Powtórz wszystko (${due})`,
    deckForm: {
      name: 'Nazwa talii',
      placeholder: 'Np. Angielski: słówka',
      add: 'Załóż talię',
      rename: 'Zmień nazwę talii',
    },
    removeDeck: 'Usuń talię',
    cards: (count: number) => `Fiszki w talii (${count})`,
    noCards: 'Talia jest pusta – dopisz pierwszą fiszkę.',
    cardForm: {
      heading: 'Nowa fiszka',
      editHeading: 'Zmień fiszkę',
      front: 'Pytanie (przód)',
      frontPlaceholder: 'Np. apple',
      back: 'Odpowiedź (tył)',
      backPlaceholder: 'Np. jabłko',
      add: 'Dodaj fiszkę',
    },
    stage: {
      new: 'nowa',
      learning: 'w nauce',
      known: 'opanowana',
    } satisfies Record<CardStage, string>,
    next: (when: string) => `powtórka: ${when}`,
    review: {
      title: (deck: string | null) => (deck ? `Nauka: ${deck}` : 'Nauka: wszystkie talie'),
      progress: (index: number, total: number) => `Fiszka ${index} z ${total}`,
      question: 'Pytanie',
      answer: 'Odpowiedź',
      show: 'Pokaż odpowiedź',
      howWell: 'Jak poszło?',
      recall: {
        again: 'Nie pamiętam',
        hard: 'Trudne',
        good: 'Pamiętam',
      } satisfies Record<Recall, string>,
      after: (days: number) => (days === 0 ? 'jeszcze dziś' : `za ${countLabel(days, DAYS)}`),
      finished: 'Wszystko powtórzone!',
      finishedText: (cards: number) =>
        `Dziś przerobione: ${countLabel(cards, FLASHCARDS)}. Wróć jutro – księga przypomni, co odświeżyć.`,
      nothing: 'Na dziś nic do powtórki. Brawo!',
      end: 'Zakończ naukę',
    },
  },

  progress: {
    heading: 'Postęp',
    subheading: 'Projekty rozpisane na tematy',
    projects: 'Projekty nauki',
    empty: 'Utwórz projekt, rozpisz go na tematy i odhaczaj te, które już umiesz.',
    pickProject: 'Wybierz projekt z listy, żeby zobaczyć jego tematy.',
    allProjects: 'Wszystkie projekty',
    openProject: (name: string) => `Otwórz projekt ${name}`,
    topics: topicsOf,
    percent: (done: number, total: number) => `${percentOf(done, total)}%`,
    progressLabel: (name: string) => `Postęp: ${name}`,
    deadline: (date: string, left: string) => `do ${date} · ${left}`,
    complete: 'Brawo, wszystko opanowane!',
    topicsHeading: 'Tematy',
    noTopics: 'Dopisz pierwszy temat projektu.',
    learned: 'umiem',
    addTopic: 'Dodaj temat',
    addTopicLabel: 'Nowy temat',
    addTopicPlaceholder: 'Np. Genetyka',
    renameTopic: (title: string) => `Zmień temat: ${title}`,
    form: {
      heading: 'Nowy projekt',
      editHeading: 'Zmień projekt',
      name: 'Nazwa projektu',
      placeholder: 'Np. Matura z biologii',
      color: 'Kolor',
      deadline: 'Do kiedy?',
      topics: 'Tematy – każdy w osobnej linii',
      topicsPlaceholder: 'Komórka\nGenetyka\nEwolucja',
      add: 'Utwórz projekt',
    },
    colors: {
      gold: 'Złoty',
      green: 'Zielony',
      blue: 'Niebieski',
      purple: 'Fioletowy',
      rose: 'Różany',
    } satisfies Record<ProjectColor, string>,
    removeProject: 'Usuń projekt',
    editProject: 'Zmień projekt',
  },

  search: {
    heading: 'Wyniki szukania',
    found: (count: number, query: string) =>
      count === 0 ? `Nic nie pasuje do „${query}”.` : `Pasuje do „${query}”: ${count}`,
    tooShort: 'Wpisz co najmniej 2 litery.',
    inDeck: (name: string) => `talia „${name}”`,
    inProject: (name: string) => `projekt „${name}”`,
    deck: 'talia',
    project: 'projekt',
  },
} as const;

export const pl = {
  appName: 'Skupiaki',
  houseName: 'Ostoja Pufka',
  rooms,
  roomScreens,
  achievements,
  chronicleBook,
  closet,
  rack,
  chest,
  keyring,
  keeper,
  lab,
  dungeon,
  level,
  roomStatus,
  crafting,

  unlock: {
    requirement: unlockRequirement,
    /** Text for a locked room, with the time still missing when that is useful. */
    message: (name: string, rule: UnlockRule, remainingMs: number) =>
      opensWithFirstSession(rule)
        ? `${name} otworzy się ${unlockRequirement(rule)}.`
        : `${name} otworzy się ${unlockRequirement(rule)} – zostało ${formatDuration(remainingMs)}.`,
    progressLabel: 'Postęp do otwarcia pokoju',
  },

  shop: {
    keeper: 'Sklepikarz',
    keeperLabel: 'Sklepikarz – przywitaj się',
    greeting: 'Sklepikarz: „Witaj, Pufku! Sklep otwieram już wkrótce.”',
  },

  roomInfo: {
    chronicle: (sessions: number, total: number) =>
      `${countLabel(sessions, SESSIONS)} w Kronice · razem ${formatDuration(total)}`,
    cellar: (keys: number) => `Klucze do lochów: ${keys}`,
  },

  common: {
    comingSoon: 'Wkrótce',
    soonToast: (name: string) => `${name} – wkrótce!`,
    cancel: 'Anuluj',
    close: 'Zamknij',
    done: 'Gotowe',
    ok: 'OK',
    /** For the scene descriptions of rooms with a window. */
    outside: (daylight: number) =>
      daylight >= 0.5 ? 'Za oknem zimowy dzień.' : 'Za oknem zimowa noc.',
  },

  hud: {
    house: 'Dom',
    focus: 'Tryb skupienia',
    onBreak: 'Przerwa',
    resources: 'Zasoby',
    skillPoints: 'Punkty umiejętności',
    keys: 'Klucze do lochów',
  },

  nav: {
    label: 'Pokoje',
  },

  music: {
    label: 'Muzyka',
    turnOff: 'Wyłącz muzykę',
    turnOn: 'Włącz muzykę',
  },

  salon: {
    eyebrow: 'Salon · Ostoja Pufka',
    greeting: (hour: number) => {
      if (hour >= 5 && hour < 18) return 'Dzień dobry!';
      if (hour >= 18 && hour < 23) return 'Dobry wieczór!';
      return 'Witaj, nocny marku!';
    },
    lead: 'Pufek grzeje łapki przy kominku. Uczymy się?',
    start: 'Usiądź do nauki',
    lastEntry: 'Ostatnio:',
    noDescription: 'Nauka bez opisu',
    scene: {
      resting:
        'Salon z kominkiem. Pufek – złocisty stworek z długimi uszami – odpoczywa w fotelu pod kocem, z kubkiem kakao.',
      studying:
        'Pufek siedzi tyłem przy biurku i czyta książkę, skupiony: otacza go ciepłe złote światło, a po każdej linijce mała gwiazdka leci z książki do gwiazdki na jego berecie.',
      onBreak: 'Przerwa: Pufek popija kakao, a książka czeka na podłokietniku.',
    },
  },

  fire: {
    title: (streak: number) =>
      streak === 0 ? 'Kominek ledwo się tli' : `Ogień płonie od ${countLabel(streak, DAYS_SINCE)}`,
    text: (streak: number, studiedToday: boolean) =>
      streak === 0
        ? 'Ucz się dziś 5 minut, a Pufek rozpali ogień. Każdy kolejny dzień z rzędu go podsyca.'
        : studiedToday
          ? 'Dzisiejsze polano już płonie. Wróć jutro, żeby ogień nie przygasł.'
          : 'Dorzuć dziś polano – wystarczy 5 minut nauki.',
    weekLabel: 'Ostatnie 7 dni',
    dayDone: 'nauka zaliczona',
    dayMissed: 'bez nauki',
  },

  book,

  calendar: {
    spot: 'Kalendarz',
    spotLabel: (open: number) =>
      open > 0
        ? `Kalendarz – na dziś ${countLabel(open, MATTERS)} do odhaczenia`
        : 'Kalendarz – zadania i terminy',
    chipLabel: (date: string, open: number) => {
      const todo = open > 0 ? ` (${countLabel(open, MATTERS)} do odhaczenia)` : '';
      return `Dziś ${date} – otwórz kalendarz${todo}`;
    },
    title: 'Kalendarz',
    close: 'Zamknij kalendarz',
    weekdays: ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'],
    weekdayNames: ['poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota', 'niedziela'],
    previous: 'Poprzedni miesiąc',
    next: 'Następny miesiąc',
    today: 'Dziś',
    backToToday: 'Wróć do dzisiejszego dnia',
    swipeHint: 'Kartki przewracasz strzałkami albo przesuwając palcem po kalendarzu.',
    gridLabel: (month: string, year: number) => `${month} ${year}`,
    dayLabel: (day: string, plans: DayPlans, isToday: boolean) =>
      `${isToday ? 'Dziś, ' : ''}${day}: ${planSummary(plans)}`,
    summary: planSummary,
    nothingPlanned: 'Nic nie zaplanowano',
    more: (count: number) => `i jeszcze ${count}…`,
    todayMark: 'dziś',
    kinds: {
      task: 'Zadanie',
      meeting: 'Spotkanie',
      exam: 'Egzamin',
      test: 'Test',
      event: 'Wydarzenie',
    } satisfies Record<PlanKind, string>,
    emptyDay: 'Ten dzień jest jeszcze wolny. Dopisz zadanie, spotkanie albo egzamin.',
    listLabel: (day: string) => `Plany na ${day}`,
    remove: (title: string) => `Wykreśl: ${title}`,
    removed: (title: string) => `Wykreślono „${title}”.`,
    undo: 'Cofnij',
    form: {
      heading: (day: string) => `Dopisz na ${day}`,
      kind: 'Co to będzie?',
      what: 'Co?',
      placeholder: {
        task: 'Np. powtórzyć słówka',
        meeting: 'Np. spotkanie z Olą',
        exam: 'Np. egzamin z matematyki',
        test: 'Np. sprawdzian z chemii',
        event: 'Np. urodziny Kuby',
      } satisfies Record<PlanKind, string>,
      time: 'Godzina',
      optional: '(nieobowiązkowo)',
      add: 'Dopisz',
      full: 'Kalendarz jest pełny – wykreśl coś, by dopisać nowe.',
    },
  },

  study: {
    eyebrowRunning: 'Teraz uczysz się',
    eyebrowPaused: 'Przerwa',
    nextPoint: 'Punkt za',
    nextKey: 'Klucz za',
    keyProgressLabel: 'Postęp do klucza',
    keyProgressText: (minutes: number, of: number) => `${minutes} z ${of} minut`,
    earned: 'W tej sesji:',
    pause: 'Pauza',
    resume: 'Wznów',
    finish: 'Zakończ',
    pausedHint: 'Zegar stoi. Odpocznij chwilę i wracaj!',
    titleRunning: (time: string) => `${time} · Skupiaki`,
    titlePaused: (time: string) => `Przerwa ${time} · Skupiaki`,
  },

  setup: {
    title: 'Nad czym dziś pracujesz?',
    description:
      'Jedno zdanie wystarczy – zapiszemy je w Kronice, żeby łatwo wrócić do historii nauki.',
    label: 'Opis sesji',
    placeholder: 'np. Biologia: fotosynteza, rozdział 3',
    recent: 'Ostatnio',
    rules: 'Co 5 minut nauki dostajesz punkt umiejętności, a co 30 minut klucz do lochów.',
    start: 'Zaczynamy',
  },

  summary: {
    titleSaved: 'Brawo!',
    titleShort: 'To była bardzo krótka sesja',
    duration: (text: string) => `Czas nauki: ${text}`,
    shortText: 'Sesje krótsze niż minuta nie trafiają do Kroniki. Następnym razem się uda!',
    pointsLabel: (count: number) => pluralPl(count, POINTS),
    keysLabel: (count: number) => pluralPl(count, KEYS),
    noRewards: (time: string) =>
      `Następny punkt już za ${time} – minuty się sumują, nic nie przepada.`,
    streakUp: (days: number) => `Ogień w kominku urósł! Seria: ${countLabel(days, DAYS)} z rzędu.`,
    streak: (days: number) => `Seria: ${countLabel(days, DAYS)} z rzędu.`,
    newRooms: (names: readonly string[]) =>
      names.length === 1
        ? `Nowy pokój w domu: ${names[0]}!`
        : `Nowe pokoje w domu: ${names.join(', ')}!`,
    newAchievements: (names: readonly string[]) =>
      names.length === 1 ? `Nowe osiągnięcie: ${names[0]}!` : `Nowe osiągnięcia: ${listPl(names)}!`,
    noteLabel: 'Co udało się zrobić?',
    savedHint: 'Wpis trafił do Kroniki – znajdziesz go w księdze na pulpicie.',
  },

  house: {
    sceneLabel:
      'Przekrój zaśnieżonego domu Pufka, w dzień albo w nocy – tak jak za oknem. W każdym pokoju widać jego miniaturkę: Pufka w salonie, kocioł w kuchni, medale w Kronice, szafę w Garderobie, zbroję w Zbrojowni, sklepikarza za ladą w sklepie i schody do lochów w piwnicy; zamknięte pokoje są wyszarzone.',
    building: 'Chomiki budowlańcy już nad tym pracują.',
  },

  dev: {
    toggle: 'DEV',
    title: 'Narzędzia deweloperskie',
    add5: '+5 min',
    add30: '+30 min',
    streak: 'Dodaj serię 6 dni',
    keys: '+10 kluczy do lochów',
    rareKeys: 'Rzadsze klucze: +3 rzadkie, +2 epickie, +1 legendarny',
    keeper: 'Reset piwnicy: Klucznik wraca',
    daylight: (mode: string) => `Pora dnia: ${mode}`,
    daylightModes: { clock: 'pora jak na zegarze', day: 'zawsze dzień', night: 'zawsze noc' },
    reset: 'Wyczyść postęp',
    resetConfirm: 'Na pewno? Kliknij jeszcze raz',
    note: 'Widoczne tylko w wersji deweloperskiej.',
  },
} as const;
