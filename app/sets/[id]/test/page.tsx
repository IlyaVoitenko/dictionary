'use client';

import Link from 'next/link';
import { useState } from 'react';
import WithSet, { StudyHead } from '@/components/WithSet';
import { useI18n } from '@/lib/i18n';
import { actions } from '@/lib/store';
import { distractors, isCorrect, shuffle, toItems } from '@/lib/study';
import type { Item, Side, StudySet } from '@/lib/types';

type Kind = 'tf' | 'mc' | 'wr' | 'match';

type Question =
  | { kind: 'tf'; item: Item; shown: string; truth: boolean }
  | { kind: 'mc'; item: Item; options: string[] }
  | { kind: 'wr'; item: Item }
  | { kind: 'match'; items: Item[]; options: string[] };

const KIND_LABEL = {
  tf: 'test.kind.tf',
  mc: 'test.kind.mc',
  wr: 'test.kind.wr',
  match: 'test.kind.match',
} as const satisfies Record<Kind, string>;

interface Row {
  prompt: string;
  correct: string;
  given: string;
  ok: boolean;
}

function build(items: Item[], count: number, kinds: Kind[], side: Side): Question[] {
  const chosen = shuffle(items).slice(0, count);
  const simple = kinds.filter((k) => k !== 'match') as Exclude<Kind, 'match'>[];
  const out: Question[] = [];

  const matchBlock = (group: Item[]) =>
    out.push({ kind: 'match', items: group, options: shuffle(group.map((i) => i[side])) });

  if (kinds.includes('match')) {
    if (simple.length === 0) {
      for (let i = 0; i < chosen.length; i += 5) matchBlock(chosen.slice(i, i + 5));
      return out;
    }
    if (chosen.length >= 6) matchBlock(chosen.splice(0, 4));
  }

  const per: Record<string, Question[]> = { tf: [], mc: [], wr: [] };
  chosen.forEach((item, i) => {
    let kind = simple[i % simple.length];
    const wrong = distractors(item, items, side);
    if (wrong.length === 0 && kind !== 'wr') kind = 'wr';
    if (kind === 'tf') {
      const truth = Math.random() < 0.5;
      per.tf.push({ kind, item, shown: truth ? item[side] : wrong[0], truth });
    } else if (kind === 'mc') {
      per.mc.push({ kind, item, options: shuffle([item[side], ...wrong]) });
    } else {
      per.wr.push({ kind: 'wr', item });
    }
  });
  return [...per.tf, ...per.mc, ...out, ...per.wr];
}

function Test({ set }: { set: StudySet }) {
  const { t, tn } = useI18n();
  const items = toItems(set);
  const [count, setCount] = useState(Math.min(20, items.length));
  const [kinds, setKinds] = useState<Kind[]>(['tf', 'mc', 'wr']);
  const [side, setSide] = useState<Side>('def');
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [ans, setAns] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<Row[] | null>(null);

  const promptSide: Side = side === 'term' ? 'def' : 'term';
  const put = (k: string, v: string) => setAns((a) => ({ ...a, [k]: v }));

  const startTest = () => {
    setQuestions(build(items, count, kinds, side));
    setAns({});
    setRows(null);
    window.scrollTo(0, 0);
  };

  const finish = () => {
    if (!questions) return;
    const res: Row[] = [];
    questions.forEach((q, qi) => {
      if (q.kind === 'match') {
        q.items.forEach((item) => {
          const given = ans[`${qi}:${item.id}`] ?? '';
          const ok = given === item[side];
          actions.recordAnswer(item.id, ok);
          res.push({ prompt: item[promptSide], correct: item[side], given, ok });
        });
        return;
      }
      const given = ans[qi] ?? '';
      let ok: boolean;
      let correct = q.item[side];
      let shownGiven = given;
      let prompt = q.item[promptSide];
      if (q.kind === 'tf') {
        ok = given !== '' && (given === 'true') === q.truth;
        prompt = `${q.item[promptSide]} = ${q.shown}?`;
        correct = q.truth ? t('test.true') : t('test.falseCorrect', { answer: q.item[side] });
        shownGiven = given === 'true' ? t('test.true') : given === 'false' ? t('test.false') : '';
      } else if (q.kind === 'mc') {
        ok = given === correct;
      } else {
        ok = isCorrect(given, correct);
      }
      actions.recordAnswer(q.item.id, ok);
      res.push({ prompt, correct, given: shownGiven, ok });
    });
    setRows(res);
    window.scrollTo(0, 0);
  };

  // ---------- настройка ----------
  if (!questions) {
    return (
      <div className="container narrow">
        <StudyHead set={set} mode={t('test.title')} />
        <div className="panel stack">
          <h2>{t('test.setup.title')}</h2>
          <label className="field">
            {t('test.setup.count', { max: items.length })}
            <input
              className="input"
              type="number"
              min={1}
              max={items.length}
              value={count}
              onChange={(e) =>
                setCount(Math.max(1, Math.min(items.length, Number(e.target.value) || 1)))
              }
            />
          </label>
          <div className="stack" style={{ gap: 8 }}>
            <span className="q-label">{t('test.setup.kinds')}</span>
            <div className="row">
              {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                <button
                  key={k}
                  className={`chip ${kinds.includes(k) ? 'active' : ''}`}
                  aria-pressed={kinds.includes(k)}
                  onClick={() =>
                    setKinds((ks) => (ks.includes(k) ? ks.filter((x) => x !== k) : [...ks, k]))
                  }
                >
                  {t(KIND_LABEL[k])}
                </button>
              ))}
            </div>
          </div>
          <div className="stack" style={{ gap: 8 }}>
            <span className="q-label">{t('test.setup.answerWith')}</span>
            <div className="row">
              <button className={`chip ${side === 'def' ? 'active' : ''}`} onClick={() => setSide('def')}>
                {t('study.answerWith.def')}
              </button>
              <button className={`chip ${side === 'term' ? 'active' : ''}`} onClick={() => setSide('term')}>
                {t('study.answerWith.term')}
              </button>
            </div>
          </div>
          <button className="btn primary lg" disabled={kinds.length === 0} onClick={startTest}>
            {t('test.setup.start')}
          </button>
        </div>
      </div>
    );
  }

  // ---------- результат ----------
  if (rows) {
    const right = rows.filter((r) => r.ok).length;
    const pct = Math.round((right / rows.length) * 100);
    return (
      <div className="container narrow stack">
        <StudyHead set={set} mode={t('test.resultTitle')} />
        <div className="panel center stack" style={{ padding: 32 }}>
          <div className="score" style={{ color: pct >= 80 ? 'var(--ok)' : pct >= 50 ? 'var(--gold)' : 'var(--bad)' }}>
            {pct}%
          </div>
          <p className="muted">{tn('test.score', right, { total: rows.length })}</p>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" onClick={startTest}>
              {t('test.newTest')}
            </button>
            <button className="btn" onClick={() => setQuestions(null)}>
              {t('test.settings')}
            </button>
            <Link href={`/sets/${set.id}`} className="btn primary">
              {t('common.toSet')}
            </Link>
          </div>
        </div>
        {rows.map((r, i) => (
          <div key={i} className={`review-row ${r.ok ? '' : 'bad'}`}>
            <b>{r.prompt}</b>
            <div className="small">
              {t('test.yourAnswer')}{' '}
              <span style={{ color: r.ok ? 'var(--ok)' : 'var(--bad)' }}>{r.given || t('test.noAnswer')}</span>
            </div>
            {!r.ok && <div className="small">{t('test.correctIs', { answer: r.correct })}</div>}
          </div>
        ))}
      </div>
    );
  }

  // ---------- прохождение ----------
  const totalParts = questions.reduce((n, q) => n + (q.kind === 'match' ? q.items.length : 1), 0);
  const answered = Object.values(ans).filter((v) => v.trim()).length;
  let num = 0;

  return (
    <div className="container narrow stack">
      <StudyHead
        set={set}
        mode={t('test.title')}
        right={
          <span className="muted small">
            {answered} / {totalParts}
          </span>
        }
      />
      {questions.map((q, qi) => {
        if (q.kind === 'match') {
          return (
            <div key={qi} className="question stack">
              <span className="q-label">{t('test.match.title')}</span>
              {q.items.map((item) => {
                num++;
                return (
                  <div key={item.id} className="row between">
                    <b>
                      {num}. {item[promptSide]}
                    </b>
                    <select
                      className="select"
                      value={ans[`${qi}:${item.id}`] ?? ''}
                      onChange={(e) => put(`${qi}:${item.id}`, e.target.value)}
                      aria-label={t('test.match.aria', { text: item[promptSide] })}
                    >
                      <option value="">{t('test.match.choose')}</option>
                      {q.options.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })}
            </div>
          );
        }
        num++;
        return (
          <div key={qi} className="question">
            <span className="q-label">
              {num}. {t(KIND_LABEL[q.kind])}
            </span>
            <div className="q-text">
              {q.item[promptSide]}
              {q.kind === 'tf' && <span className="muted"> = {q.shown}</span>}
            </div>
            {q.kind === 'tf' && (
              <div className="opts">
                {(['true', 'false'] as const).map((v) => (
                  <button
                    key={v}
                    className={`opt ${ans[qi] === v ? 'picked' : ''}`}
                    aria-pressed={ans[qi] === v}
                    onClick={() => put(String(qi), v)}
                  >
                    {t(v === 'true' ? 'test.true' : 'test.false')}
                  </button>
                ))}
              </div>
            )}
            {q.kind === 'mc' && (
              <div className="opts">
                {q.options.map((o) => (
                  <button
                    key={o}
                    className={`opt ${ans[qi] === o ? 'picked' : ''}`}
                    aria-pressed={ans[qi] === o}
                    onClick={() => put(String(qi), o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
            {q.kind === 'wr' && (
              <input
                className="input"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={t('study.yourAnswer')}
                aria-label={t('study.yourAnswer')}
                value={ans[qi] ?? ''}
                onChange={(e) => put(String(qi), e.target.value)}
              />
            )}
          </div>
        );
      })}
      <div className="sticky-bar row between">
        <span className="muted small">
          {answered < totalParts ? tn('test.unanswered', totalParts - answered) : t('test.allAnswered')}
        </span>
        <button className="btn primary lg" onClick={finish}>
          {t('test.finish')}
        </button>
      </div>
    </div>
  );
}

export default function TestPage() {
  return <WithSet>{(set) => <Test key={set.id} set={set} />}</WithSet>;
}
