/** Основа каталога: английские слова наборов. Названия, описания и переводы — в lib/catalog. */
export interface CatalogBase {
  slug: string;
  level: string;
  termLang: string;
  terms: string[];
}

/** Набор каталога, собранный под язык интерфейса и язык перевода. */
export interface CatalogSet {
  slug: string;
  title: string;
  description: string;
  termLang: string;
  defLang: string;
  level: string;
  pairs: [string, string][];
}

export const CATALOG_BASE: CatalogBase[] = [
  {
    slug: 'en-basics',
    level: 'A1',
    termLang: 'en',
    terms: [
      'hello', 'goodbye', 'please', 'thank you',
      'yes', 'no', 'friend', 'house',
      'water', 'time', 'day', 'night',
      'work', 'money', 'city', 'name',
    ],
  },
  {
    slug: 'en-food',
    level: 'A1',
    termLang: 'en',
    terms: [
      'bread', 'milk', 'cheese', 'egg',
      'apple', 'meat', 'fish', 'chicken',
      'rice', 'soup', 'salt', 'sugar',
      'tea', 'coffee', 'juice', 'breakfast',
    ],
  },
  {
    slug: 'en-verbs',
    level: 'A1–A2',
    termLang: 'en',
    terms: [
      'to be', 'to have', 'to do', 'to go',
      'to see', 'to know', 'to think', 'to want',
      'to give', 'to take', 'to speak', 'to read',
      'to write', 'to buy', 'to sleep', 'to understand',
    ],
  },
  {
    slug: 'en-family',
    level: 'A1',
    termLang: 'en',
    terms: [
      'mother', 'father', 'brother', 'sister',
      'son', 'daughter', 'husband', 'wife',
      'grandmother', 'grandfather', 'child', 'parents',
      'uncle', 'aunt', 'neighbour', 'guest',
    ],
  },
  {
    slug: 'en-travel',
    level: 'A2',
    termLang: 'en',
    terms: [
      'ticket', 'luggage', 'airport', 'flight',
      'train', 'station', 'passport', 'customs',
      'hotel', 'room', 'map', 'street',
      'bridge', 'journey', 'delay', 'departure',
    ],
  },
  {
    slug: 'en-adjectives',
    level: 'A2',
    termLang: 'en',
    terms: [
      'big', 'small', 'fast', 'slow',
      'cheap', 'expensive', 'easy', 'difficult',
      'happy', 'tired', 'clean', 'dirty',
      'warm', 'cold', 'busy', 'quiet',
    ],
  },
  {
    slug: 'en-work',
    level: 'B1',
    termLang: 'en',
    terms: [
      'meeting', 'deadline', 'salary', 'employee',
      'employer', 'schedule', 'experience', 'skill',
      'agreement', 'invoice', 'customer', 'to hire',
      'to quit', 'to negotiate', 'promotion', 'department',
    ],
  },
  {
    slug: 'en-phrasal',
    level: 'B1–B2',
    termLang: 'en',
    terms: [
      'to give up', 'to find out', 'to look for', 'to put off',
      'to turn on', 'to turn off', 'to wake up', 'to carry on',
      'to run out of', 'to get along', 'to look after', 'to come back',
      'to pick up', 'to set up', 'to break down', 'to figure out',
    ],
  },
];

/** Наборы, которые попадают в библиотеку при первом запуске. */
export const STARTER_SLUGS = ['en-basics', 'en-food', 'en-verbs'];
