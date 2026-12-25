import { describe, expect, it } from 'vitest';
import { emptyDoc, mergeDocs, sanitizeDoc, type Doc } from '@/lib/merge';
import type { StudySet } from '@/lib/types';

const set = (id: string, updatedAt: number, extra: Partial<StudySet> = {}): StudySet => ({
  id,
  title: `${id}@${updatedAt}`,
  description: '',
  termLang: 'en',
  defLang: 'ru',
  cards: [{ id: `${id}-c1`, term: 'cat', def: 'кошка' }],
  folderId: null,
  createdAt: 1,
  updatedAt,
  ...extra,
});
const doc = (d: Partial<Doc>): Doc => ({ ...emptyDoc(), ...d });
const prog = (last: number, box = 1) => ({ box, due: last + 1, correct: 1, wrong: 0, last });

describe('mergeDocs', () => {
  it('keeps the later edit of the same set', () => {
    const merged = mergeDocs(doc({ sets: [set('a', 10)] }), doc({ sets: [set('a', 20)] }));
    expect(merged.sets).toHaveLength(1);
    expect(merged.sets[0].title).toBe('a@20');
  });

  it('keeps sets that exist on one side only', () => {
    const merged = mergeDocs(doc({ sets: [set('a', 10)] }), doc({ sets: [set('b', 5)] }));
    expect(merged.sets.map((s) => s.id).sort()).toEqual(['a', 'b']);
  });

  it('does not bring a deleted set back, but a later edit survives the deletion', () => {
    const gone = mergeDocs(doc({ sets: [set('a', 10)] }), doc({ deleted: { a: 15 } }));
    expect(gone.sets).toHaveLength(0);
    const back = mergeDocs(doc({ sets: [set('a', 20)] }), doc({ deleted: { a: 15 } }));
    expect(back.sets).toHaveLength(1);
  });

  it('keeps the more recent progress of a card as a whole', () => {
    const a = doc({ sets: [set('a', 10)], progress: { 'a-c1': prog(100, 2) } });
    const b = doc({ sets: [set('a', 10)], progress: { 'a-c1': prog(200, 1) } });
    expect(mergeDocs(a, b).progress['a-c1']).toEqual(prog(200, 1));
  });

  it('drops progress of cards that no longer exist or were reset later', () => {
    const a = doc({ sets: [set('a', 10)], progress: { 'a-c1': prog(100), ghost: prog(100) } });
    expect(Object.keys(mergeDocs(a, emptyDoc()).progress)).toEqual(['a-c1']);
    expect(mergeDocs(a, doc({ deleted: { 'a-c1': 150 } })).progress).toEqual({});
  });

  it('takes the best game results: shortest time, highest score', () => {
    const a = doc({ sets: [set('a', 10)], best: { a: 9000 }, scores: { 'blitz:a': 12 } });
    const b = doc({ sets: [set('a', 10)], best: { a: 7000 }, scores: { 'blitz:a': 30, 'blitz:zzz': 5 } });
    const merged = mergeDocs(a, b);
    expect(merged.best).toEqual({ a: 7000 });
    expect(merged.scores).toEqual({ 'blitz:a': 30 });
  });

  it('takes the latest streak and the best streak ever', () => {
    const a = doc({ streak: { last: '2026-01-01', count: 9, at: 100, best: 9 } });
    const b = doc({ streak: { last: '2026-02-01', count: 2, at: 200, best: 2 } });
    expect(mergeDocs(a, b).streak).toEqual({ last: '2026-02-01', count: 2, at: 200, best: 9 });
  });

  it('moves a set out of a folder that was deleted', () => {
    const a = doc({ sets: [set('a', 10, { folderId: 'f' })], folders: [{ id: 'f', name: 'F', updatedAt: 5 }] });
    const merged = mergeDocs(a, doc({ deleted: { f: 8 } }));
    expect(merged.folders).toHaveLength(0);
    expect(merged.sets[0].folderId).toBeNull();
  });

  it('gives the same result in either order, and merging twice changes nothing', () => {
    const a = doc({
      sets: [set('a', 10), set('b', 30)],
      folders: [{ id: 'f', name: 'old', updatedAt: 1 }],
      progress: { 'a-c1': prog(100), 'b-c1': prog(50) },
      deleted: { c: 40 },
      best: { a: 5000 },
    });
    const b = doc({
      sets: [set('a', 20), set('c', 35)],
      folders: [{ id: 'f', name: 'new', updatedAt: 2 }],
      progress: { 'a-c1': prog(90), 'c-c1': prog(10) },
      deleted: { b: 31 },
      best: { a: 6000 },
    });
    const ab = mergeDocs(a, b);
    expect(mergeDocs(b, a)).toEqual(ab);
    expect(mergeDocs(ab, a)).toEqual(ab);
    expect(mergeDocs(ab, ab)).toEqual(ab);
    expect(ab.sets.map((s) => s.id)).toEqual(['a']);
    expect(ab.folders[0].name).toBe('new');
  });
});

describe('sanitizeDoc', () => {
  it('rejects anything that is not a document', () => {
    for (const bad of [null, 1, 'x', [], {}, { sets: 'no' }]) expect(sanitizeDoc(bad)).toBeNull();
  });

  it('keeps known fields and drops the rest', () => {
    const d = sanitizeDoc({
      sets: [
        {
          id: 's1',
          title: 'T',
          evil: '<script>',
          cards: [
            { id: 'c1', term: 'cat', def: 'кошка', starred: true, image: 'https://example.com/a.png', example: '  A cat.  ', x: 1 },
            { id: 'c2', term: 'dog', def: 'собака', starred: 'yes', image: 'javascript:alert(1)', example: '   ' },
            { term: 'no id' },
          ],
          createdAt: 5,
          updatedAt: -3,
        },
        { title: 'no id' },
      ],
      progress: { c1: { box: 99, due: 1, correct: 2, wrong: 3, last: 4, first: 7 }, c2: { box: 1.7, last: 'x' }, c3: 'bad' },
    })!;
    expect(d.sets).toHaveLength(1);
    expect(d.sets[0]).not.toHaveProperty('evil');
    expect(d.sets[0].updatedAt).toBe(0);
    expect(d.sets[0].termLang).toBe('en');
    expect(d.sets[0].cards).toEqual([
      { id: 'c1', term: 'cat', def: 'кошка', starred: true, image: 'https://example.com/a.png', example: 'A cat.' },
      { id: 'c2', term: 'dog', def: 'собака' },
    ]);
    expect(d.progress.c1).toEqual({ box: 5, due: 1, correct: 2, wrong: 3, last: 4, first: 7 });
    expect(d.progress.c2).toEqual({ box: 1, due: 0, correct: 0, wrong: 0, last: 0 });
    expect(d.progress).not.toHaveProperty('c3');
  });

  it('cuts oversized text', () => {
    const d = sanitizeDoc({ sets: [{ id: 's', title: 'x'.repeat(5000), cards: [{ id: 'c', term: 'y'.repeat(5000), def: 'd', example: 'e'.repeat(900) }] }] })!;
    expect(d.sets[0].title).toHaveLength(300);
    expect(d.sets[0].cards[0].term).toHaveLength(2000);
    expect(d.sets[0].cards[0].example).toHaveLength(500);
  });

  it('survives a round trip through its own output', () => {
    const once = sanitizeDoc({ sets: [{ id: 's', title: 'T', cards: [{ id: 'c', term: 'a', def: 'b' }], createdAt: 1, updatedAt: 2 }] })!;
    expect(sanitizeDoc(JSON.parse(JSON.stringify(once)))).toEqual(once);
  });
});
