'use client';

import Link from 'next/link';
import Icon from '@/components/Icon';
import { useEffect, useMemo, useState } from 'react';
import { actions } from '@/lib/store';
import { distractors, isCorrect, shuffle, speak } from '@/lib/study';
import type { Item, Side } from '@/lib/types';

interface Props {
  items: Item[];
  /** Откуда брать неправильные варианты (по умолчанию — из тех же карточек). */
  pool?: Item[];
  /** Только письменные ответы, без этапа с выбором. */
  writeOnly?: boolean;
  /** Диктант: слово звучит, его нужно записать. */
  spell?: boolean;
  backHref: string;
}

interface Session {
  queue: string[];
  stage: Record<string, number>;
  step: number;
}

const DONE = 2;

export default function Learn({ items, pool = items, writeOnly, spell, backHref }: Props) {
  const typed = writeOnly || spell;
  const start = typed ? 1 : 0;
  const fresh = (): Session => ({
    queue: shuffle(items.map((i) => i.id)),
    stage: Object.fromEntries(items.map((i) => [i.id, start])),
    step: 0,
  });
  const [ses, setSes] = useState<Session>(fresh);
  const [answerWith, setAnswerWith] = useState<Side>('term');
  const [input, setInput] = useState('');
  const [fb, setFb] = useState<{ ok: boolean; given: string } | null>(null);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const item = ses.queue.length ? byId.get(ses.queue[0]) : undefined;

  // Этап 0 — выбор из вариантов (слово → перевод), этап 1 — ввод с клавиатуры.
  const options = useMemo(() => {
    if (!item || typed || ses.stage[item.id] !== 0) return null;
    const wrong = distractors(item, pool, 'def');
    return wrong.length ? shuffle([item.def, ...wrong]) : null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, ses.step]);

  // В диктанте каждое новое слово произносится само.
  useEffect(() => {
    if (spell && item) speak(item.term, item.termLang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spell, item?.id, ses.step]);

  const total = items.length * (DONE - start);
  const gained = items.reduce((sum, i) => sum + (ses.stage[i.id] - start), 0);

  if (!item) {
    return (
      <div className="panel center stack" style={{ padding: 40 }}>
        <h1>Готово!</h1>
        <p className="muted">Все слова пройдены: {items.length}. Они вернутся в «Повторение», когда придёт время.</p>
        <div className="row" style={{ justifyContent: 'center' }}>
          <button
            className="btn"
            onClick={() => {
              setSes(fresh());
              setFb(null);
            }}
          >
            Ещё раз
          </button>
          <Link href={backHref} className="btn primary">
            Завершить
          </Link>
        </div>
      </div>
    );
  }

  const side: Side = options ? 'def' : spell ? 'term' : writeOnly ? answerWith : 'term';
  const promptSide: Side = side === 'term' ? 'def' : 'term';
  const answer = item[side];
  const promptLang = promptSide === 'term' ? item.termLang : item.defLang;

  const submit = (given: string) => {
    if (fb) return;
    const ok = options ? given === answer : isCorrect(given, answer);
    actions.recordAnswer(item.id, ok);
    setFb({ ok, given });
    if (side === 'term' || promptSide === 'term') speak(item.term, item.termLang);
  };

  const next = (ok: boolean) => {
    setSes((s) => {
      const rest = s.queue.slice(1);
      const stage = { ...s.stage };
      if (ok) stage[item.id] = options ? 1 : DONE;
      if (stage[item.id] < DONE) rest.splice(Math.min(rest.length, ok ? 4 : 2), 0, item.id);
      return { queue: rest, stage, step: s.step + 1 };
    });
    setFb(null);
    setInput('');
  };

  return (
    <>
      <div className="bar" role="progressbar" aria-valuenow={gained} aria-valuemax={total}>
        <i style={{ width: `${(gained / total) * 100}%` }} />
      </div>

      {writeOnly && !spell && (
        <div className="row" style={{ marginBottom: 14 }}>
          <span className="muted small">Отвечать:</span>
          {(['term', 'def'] as const).map((v) => (
            <button
              key={v}
              className={`chip ${answerWith === v ? 'active' : ''}`}
              disabled={!!fb}
              onClick={() => setAnswerWith(v)}
            >
              {v === 'term' ? 'словом' : 'переводом'}
            </button>
          ))}
        </div>
      )}

      <div className="question">
        <div className="row between">
          <span className="q-label">
            {spell ? 'Напишите слово, которое слышите' : options ? 'Выберите перевод' : 'Введите ответ'}
          </span>
          {!spell && (
            <button
              className="icon-btn"
              aria-label="Произнести"
              onClick={() => speak(item[promptSide], promptLang)}
            >
              <Icon name="sound" />
            </button>
          )}
        </div>
        {spell ? (
          <div className="q-text">
            <button type="button" className="btn lg" onClick={() => speak(item.term, item.termLang)}>
              <Icon name="sound" />
              Прослушать ещё раз
            </button>
            <span className="muted small" style={{ display: 'block', marginTop: 12 }}>
              Перевод: {item.def}
            </span>
          </div>
        ) : (
          <div className="q-text">{item[promptSide]}</div>
        )}

        {options ? (
          <div className="opts">
            {options.map((o) => {
              let cls = 'opt';
              if (fb) {
                if (o === answer) cls += ' right';
                else if (o === fb.given) cls += ' wrong';
              }
              return (
                <button key={o} className={cls} disabled={!!fb} onClick={() => submit(o)}>
                  {o}
                </button>
              );
            })}
          </div>
        ) : (
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              submit(input);
            }}
          >
            <input
              key={ses.step}
              className="input grow"
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={input}
              readOnly={!!fb}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ваш ответ"
              aria-label="Ваш ответ"
            />
            {!fb && (
              <>
                <button type="submit" className="btn primary" disabled={!input.trim()}>
                  Проверить
                </button>
                <button type="button" className="btn ghost" onClick={() => submit('')}>
                  Не знаю
                </button>
              </>
            )}
          </form>
        )}

        {fb && (
          <div className={`feedback ${fb.ok ? 'ok' : 'bad'}`} role="status">
            {fb.ok ? 'Верно!' : (
              <>
                Правильный ответ: <b>{answer}</b>
              </>
            )}
          </div>
        )}

        {fb && (
          <div className="row" style={{ marginTop: 14, justifyContent: 'flex-end' }}>
            {!fb.ok && !options && fb.given.trim() && (
              <button
                className="btn ghost"
                onClick={() => {
                  actions.recordAnswer(item.id, true);
                  next(true);
                }}
              >
                Я ответил верно
              </button>
            )}
            <button className="btn primary" autoFocus onClick={() => next(fb.ok)}>
              Продолжить
            </button>
          </div>
        )}
      </div>

      <p className="muted small center" style={{ marginTop: 14 }}>
        Осталось: {ses.queue.length}
      </p>
    </>
  );
}
