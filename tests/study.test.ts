import { describe, expect, it } from 'vitest';
import {
  distractors,
  isCorrect,
  isHard,
  normalize,
  parseImport,
  parseImportDetailed,
  parseTable,
  shuffle,
  statusOf,
  tidy,
  toItems,
} from '@/lib/study';
import type { Item, StudySet } from '@/lib/types';

describe('normalize', () => {
  it('ignores case, punctuation, brackets and extra spaces', () => {
    expect(normalize('  Hello,   World! ')).toBe('hello world');
    expect(normalize('stove (cooker)')).toBe('stove');
    expect(normalize('Ёлка')).toBe('елка');
  });
});

describe('isCorrect', () => {
  it('accepts the whole answer', () => {
    expect(isCorrect('плита', 'плита')).toBe(true);
    expect(isCorrect('ПЛИТА ', 'плита')).toBe(true);
  });

  it('accepts any single variant separated by a comma, semicolon or slash', () => {
    const answer = 'вважати, розглядати; рассматривать / учесть';
    for (const one of ['вважати', 'розглядати', 'рассматривать', 'учесть']) {
      expect(isCorrect(one, answer)).toBe(true);
    }
  });

  it('does not accept a part of a variant', () => {
    expect(isCorrect('дворик', 'внутренний дворик, терраса')).toBe(false);
  });

  it('ignores a leading to / a / an / the on either side', () => {
    expect(isCorrect('give up', 'to give up')).toBe(true);
    expect(isCorrect('to give up', 'give up')).toBe(true);
    expect(isCorrect('apple', 'an apple')).toBe(true);
    expect(isCorrect('the', 'the')).toBe(true);
  });

  it('ignores bracketed notes, even when they contain commas', () => {
    expect(isCorrect('выпускать', 'выходить, выпускать (films, books), получаться')).toBe(true);
  });

  it('rejects an empty or wrong answer', () => {
    expect(isCorrect('', 'x')).toBe(false);
    expect(isCorrect('   ', 'x')).toBe(false);
    expect(isCorrect('solve', 'тренироваться; решать задачу')).toBe(false);
  });
});

describe('progress helpers', () => {
  const p = (box: number, wrong: number) => ({ box, wrong, due: 0, correct: 0, last: 1 });

  it('treats a word as mastered from box 4', () => {
    expect(statusOf(undefined)).toBe('new');
    expect(statusOf(p(0, 0))).toBe('learning');
    expect(statusOf(p(3, 0))).toBe('learning');
    expect(statusOf(p(4, 0))).toBe('mastered');
  });

  it('calls a word hard after two mistakes, until it is mastered', () => {
    expect(isHard(undefined)).toBe(false);
    expect(isHard(p(1, 1))).toBe(false);
    expect(isHard(p(1, 2))).toBe(true);
    expect(isHard(p(4, 5))).toBe(false);
  });
});

describe('parseImport', () => {
  it('reads tab, dash, semicolon, comma and equals separated lines', () => {
    const text = ['cat\tкошка', 'dog — собака', 'bird - птица', 'fish;рыба', 'cow,корова', 'pig=свинья'].join('\n');
    expect(parseImport(text)).toEqual([
      ['cat', 'кошка'],
      ['dog', 'собака'],
      ['bird', 'птица'],
      ['fish', 'рыба'],
      ['cow', 'корова'],
      ['pig', 'свинья'],
    ]);
  });

  it('prefers the dash, so commas may stay inside phrases', () => {
    expect(parseImport('hello, world - привет, мир')).toEqual([['hello, world', 'привет, мир']]);
  });

  it('reads quoted CSV cells with commas and doubled quotes', () => {
    expect(parseImport('"to give up","сдаваться, бросать"')).toEqual([['to give up', 'сдаваться, бросать']]);
    expect(parseImport('say,"сказать ""вслух"""')).toEqual([['say', 'сказать "вслух"']]);
  });

  it('strips the byte order mark and handles Windows line endings', () => {
    expect(parseImport('\uFEFFcat\tкошка\r\ndog\tсобака\r\n')).toEqual([
      ['cat', 'кошка'],
      ['dog', 'собака'],
    ]);
  });

  it('counts the lines it could not split', () => {
    const { pairs, skipped } = parseImportDetailed('cat\tкошка\n\njust a word\n\tno term');
    expect(pairs).toHaveLength(1);
    expect(skipped).toBe(2);
  });
});

describe('parseTable', () => {
  const table = [
    'Word,Translation,Note,Added,Times',
    'stove,плита,kitchen,2024-01-05,3',
    'kettle,чайник,,2024-01-06,1',
    '"to give up","сдаваться, бросать",phrasal,2024-01-07,2',
  ].join('\n');

  it('recognises a spreadsheet export and its header row', () => {
    const t = parseTable(table);
    expect(t).not.toBeNull();
    expect(t!.cols).toBe(5);
    expect(t!.header).toBe(true);
    expect(t!.rows).toHaveLength(4);
    expect(t!.rows[3].slice(0, 2)).toEqual(['to give up', 'сдаваться, бросать']);
  });

  it('sees no header when the first row is data too', () => {
    const t = parseTable(table.split('\n').slice(1).join('\n'));
    expect(t!.header).toBe(false);
  });

  it('reads tab and semicolon separated tables', () => {
    expect(parseTable('a\tb\tc\nd\te\tf')!.cols).toBe(3);
    expect(parseTable('a;b;c\nd;e;f')!.cols).toBe(3);
  });

  it('leaves two-column lists and dashed lists to the simple parser', () => {
    expect(parseTable('cat,кошка\ndog,собака')).toBeNull();
    expect(parseTable('hello, world, all - привет, мир, все\nred, green, blue - цвета, краски, тона')).toBeNull();
    expect(parseTable('only one line, with, commas')).toBeNull();
  });
});

describe('tidy', () => {
  it('removes the “=” used in notes', () => {
    expect(tidy('stove (= cooker)')).toBe('stove (cooker)');
    expect(tidy('немного (= a little, slightly)')).toBe('немного (a little, slightly)');
    expect(tidy('= cooker')).toBe('cooker');
    expect(tidy('big = large')).toBe('big, large');
  });

  it('removes list markers, doubled spaces and trailing punctuation', () => {
    expect(tidy('1. apple')).toBe('apple');
    expect(tidy('2) pear')).toBe('pear');
    expect(tidy('- plum')).toBe('plum');
    expect(tidy('• cherry')).toBe('cherry');
    expect(tidy('to   give  up ,')).toBe('to give up');
    expect(tidy('word .')).toBe('word');
    expect(tidy('a\u00a0b')).toBe('a b');
  });

  it('keeps ordinary words untouched', () => {
    for (const w of ['stove', 'to give up', 'self-made', 'плита (кухонная)', "don't", 'A1']) {
      expect(tidy(w)).toBe(w);
    }
  });
});

describe('question building', () => {
  const set: StudySet = {
    id: 's',
    title: 'T',
    description: '',
    termLang: 'en',
    defLang: 'ru',
    folderId: null,
    createdAt: 1,
    updatedAt: 1,
    cards: [
      { id: '1', term: 'cat', def: 'кошка', example: 'The cat sleeps.' },
      { id: '2', term: 'dog', def: 'собака' },
      { id: '3', term: 'Dog', def: 'пёс' },
      { id: '4', term: 'bird', def: 'птица' },
      { id: '5', term: 'fish', def: 'рыба' },
    ],
  };

  it('turns cards into items with the set languages and the example', () => {
    const items = toItems(set);
    expect(items[0]).toEqual({ id: '1', term: 'cat', def: 'кошка', termLang: 'en', defLang: 'ru', example: 'The cat sleeps.' });
    expect(items[1]).not.toHaveProperty('example');
  });

  it('offers wrong options that are unique and never equal to the right one', () => {
    const items: Item[] = toItems(set);
    for (let i = 0; i < 50; i++) {
      const wrong = distractors(items[1], items, 'term');
      expect(wrong).toHaveLength(3);
      expect(new Set(wrong).size).toBe(3);
      expect(wrong.map((w) => w.toLowerCase())).not.toContain('dog');
    }
  });

  it('shuffles without losing or changing elements', () => {
    const src = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(src);
    expect(out).not.toBe(src);
    expect([...out].sort()).toEqual(src);
    expect(src).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
