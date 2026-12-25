'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/Icon';
import ShareDialog from '@/components/ShareDialog';
import WithSet from '@/components/WithSet';
import { actions, useStore } from '@/lib/store';
import { formatTime, speak, statusOf, STATUS_LABEL } from '@/lib/study';
import { langName, type StudySet } from '@/lib/types';

const MODES = [
  { slug: 'flashcards', icon: 'cards', color: 'c-indigo', name: 'Карточки' },
  { slug: 'learn', icon: 'learn', color: 'c-sky', name: 'Заучивание' },
  { slug: 'write', icon: 'write', color: 'c-violet', name: 'Письмо' },
  { slug: 'spell', icon: 'ear', color: 'c-pink', name: 'Диктант' },
  { slug: 'test', icon: 'test', color: 'c-teal', name: 'Тест' },
] as const;

const GAMES = [
  { slug: 'match', icon: 'match', color: 'c-orange', name: 'Подбор' },
  { slug: 'blitz', icon: 'bolt', color: 'c-sun', name: 'Блиц' },
  { slug: 'rain', icon: 'rain', color: 'c-sky', name: 'Лавина' },
] as const;

function SetView({ set }: { set: StudySet }) {
  const router = useRouter();
  const s = useStore();
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [filter, setFilter] = useState<'all' | 'starred'>('all');
  const [sort, setSort] = useState<'orig' | 'abc'>('orig');
  const [exporting, setExporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);

  const total = set.cards.length;
  const n = total || 1;
  const counts = { new: 0, learning: 0, mastered: 0 };
  set.cards.forEach((c) => counts[statusOf(s.progress[c.id])]++);
  const starred = set.cards.filter((c) => c.starred).length;

  let cards = filter === 'starred' ? set.cards.filter((c) => c.starred) : set.cards;
  if (sort === 'abc') cards = [...cards].sort((a, b) => a.term.localeCompare(b.term));

  const text = set.cards.map((c) => `${c.term}\t${c.def}`).join('\n');
  const best = s.best[set.id];
  const current = set.cards[Math.min(idx, total - 1)];

  const go = (d: number) => {
    setFlipped(false);
    setIdx((i) => Math.max(0, Math.min(total - 1, i + d)));
  };

  return (
    <div className="container stack" style={{ maxWidth: 880 }}>
      <div>
        <h1>{set.title}</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          {set.description && <>{set.description} </>}
          {langName(set.termLang)} → {langName(set.defLang)}
        </p>
      </div>

      <div className="modes">
        {MODES.map((m) => (
          <Link key={m.slug} href={`/sets/${set.id}/${m.slug}`} className="mode">
            <span className={`ico ${m.color}`}>
              <Icon name={m.icon} />
            </span>
            <span>{m.name}</span>
          </Link>
        ))}
      </div>

      <div className="stack" style={{ gap: 10 }}>
        <h2 className="sub">Игры</h2>
        <div className="modes">
          {GAMES.map((m) => {
            const record =
              m.slug === 'match'
                ? best && formatTime(best)
                : s.scores[`${m.slug}:${set.id}`] || null;
            return (
              <Link key={m.slug} href={`/sets/${set.id}/${m.slug}`} className="mode">
                <span className={`ico ${m.color}`}>
                  <Icon name={m.icon} />
                </span>
                <span>
                  {m.name}
                  {record && <small>Рекорд {record}</small>}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {current && (
        <div>
          <button
            className={`flash compact ${flipped ? 'flipped' : ''}`}
            onClick={() => setFlipped((f) => !f)}
            aria-label="Перевернуть карточку"
          >
            <div className="flash-in" key={current.id}>
              <div className="face">
                <small>Слово</small>
                {current.term}
              </div>
              <div className="face back">
                <small>Перевод</small>
                {current.image && <img src={current.image} alt="" referrerPolicy="no-referrer" />}
                {current.def}
              </div>
            </div>
          </button>
          <div className="preview-bar">
            <span className="row" style={{ gap: 0 }}>
              <button
                className="icon-btn"
                aria-label={`Произнести ${current.term}`}
                onClick={() => speak(current.term, set.termLang)}
              >
                <Icon name="sound" />
              </button>
              <button
                className={`icon-btn ${current.starred ? 'on' : ''}`}
                aria-label={current.starred ? 'Снять отметку' : 'Отметить'}
                aria-pressed={!!current.starred}
                onClick={() => actions.toggleStar(set.id, current.id)}
              >
                <Icon name="star" filled={!!current.starred} />
              </button>
            </span>
            <span className="pager">
              <button
                className="icon-btn bordered"
                aria-label="Предыдущая карточка"
                disabled={idx === 0}
                onClick={() => go(-1)}
              >
                <Icon name="left" />
              </button>
              {Math.min(idx, total - 1) + 1} / {total}
              <button
                className="icon-btn bordered"
                aria-label="Следующая карточка"
                disabled={idx >= total - 1}
                onClick={() => go(1)}
              >
                <Icon name="right" />
              </button>
            </span>
            <Link
              href={`/sets/${set.id}/flashcards`}
              className="icon-btn"
              aria-label="Открыть карточки на весь экран"
              title="На весь экран"
            >
              <Icon name="expand" />
            </Link>
          </div>
        </div>
      )}

      <div className="row between">
        <div className="row small" style={{ gap: 16 }}>
          {(['mastered', 'learning', 'new'] as const).map((k) => (
            <span key={k}>
              <span className={`dot ${k}`} />
              {STATUS_LABEL[k]}: <b>{counts[k]}</b>
            </span>
          ))}
        </div>
        <div className="row" style={{ gap: 4 }}>
          <select
            className="select"
            style={{ background: 'var(--surface)' }}
            value={set.folderId ?? ''}
            onChange={(e) => actions.moveSet(set.id, e.target.value || null)}
            aria-label="Папка набора"
          >
            <option value="">Без папки</option>
            {s.folders.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
          <Link href={`/sets/${set.id}/edit`} className="icon-btn" aria-label="Изменить набор" title="Изменить">
            <Icon name="edit" />
          </Link>
          <button
            className="icon-btn"
            aria-label="Сделать копию набора"
            title="Сделать копию"
            onClick={() => {
              const id = actions.duplicateSet(set.id);
              if (id) router.push(`/sets/${id}`);
            }}
          >
            <Icon name="copy" />
          </button>
          <button
            className="icon-btn"
            aria-label="Поделиться набором"
            title="Поделиться ссылкой"
            onClick={() => setSharing(true)}
          >
            <Icon name="link" />
          </button>
          <button className="icon-btn" aria-label="Экспорт набора" title="Экспорт" onClick={() => setExporting(true)}>
            <Icon name="share" />
          </button>
          <button
            className="icon-btn"
            aria-label="Сбросить прогресс"
            title="Сбросить прогресс"
            onClick={() => {
              if (confirm('Сбросить прогресс по этому набору?')) actions.resetProgress(set.id);
            }}
          >
            <Icon name="repeat" />
          </button>
          <button
            className="icon-btn danger"
            aria-label="Удалить набор"
            title="Удалить"
            onClick={() => {
              if (confirm(`Удалить набор «${set.title}» вместе с прогрессом? Это нельзя отменить.`)) {
                actions.deleteSet(set.id);
                router.push('/');
              }
            }}
          >
            <Icon name="trash" />
          </button>
        </div>
      </div>
      <div className="meter big">
        <i className="m-mastered" style={{ width: `${(counts.mastered / n) * 100}%` }} />
        <i className="m-learning" style={{ width: `${(counts.learning / n) * 100}%` }} />
      </div>

      <div className="row between section">
        <h2>Слова в наборе ({total})</h2>
        <div className="row">
          <button
            className={`chip ${filter === 'all' ? 'active' : ''}`}
            aria-pressed={filter === 'all'}
            onClick={() => setFilter('all')}
          >
            Все
          </button>
          <button
            className={`chip ${filter === 'starred' ? 'active' : ''}`}
            aria-pressed={filter === 'starred'}
            onClick={() => setFilter('starred')}
          >
            Отмеченные ({starred})
          </button>
          <select
            className="select"
            style={{ background: 'var(--surface)' }}
            value={sort}
            onChange={(e) => setSort(e.target.value as 'orig' | 'abc')}
            aria-label="Сортировка"
          >
            <option value="orig">Как в наборе</option>
            <option value="abc">По алфавиту</option>
          </select>
        </div>
      </div>

      {cards.length === 0 && (
        <p className="muted">Отмеченных слов пока нет. Нажмите на звёздочку у нужного слова.</p>
      )}

      {cards.map((c) => (
        <div key={c.id} className="term-row">
          <span className="t">
            <span className={`dot ${statusOf(s.progress[c.id])}`} title={STATUS_LABEL[statusOf(s.progress[c.id])]} />
            {c.term}
          </span>
          <span className="d">{c.def}</span>
          <span className="acts row" style={{ gap: 0, flexWrap: 'nowrap' }}>
            <button
              className={`icon-btn ${c.starred ? 'on' : ''}`}
              aria-label={c.starred ? `Снять отметку: ${c.term}` : `Отметить: ${c.term}`}
              aria-pressed={!!c.starred}
              onClick={() => actions.toggleStar(set.id, c.id)}
            >
              <Icon name="star" filled={!!c.starred} />
            </button>
            <button
              className="icon-btn"
              aria-label={`Произнести ${c.term}`}
              onClick={() => speak(c.term, set.termLang)}
            >
              <Icon name="sound" />
            </button>
          </span>
        </div>
      ))}

      {sharing && <ShareDialog set={set} onClose={() => setSharing(false)} />}

      {exporting && (
        <div className="modal-back" onClick={() => setExporting(false)}>
          <div className="panel modal stack" onClick={(e) => e.stopPropagation()}>
            <h2>Экспорт набора</h2>
            <p className="muted small">
              Слово и перевод разделены табуляцией: такой список вставляется в таблицу или обратно в
              «Импорт списком».
            </p>
            <textarea className="textarea" readOnly value={text} />
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button className="btn ghost" onClick={() => setExporting(false)}>
                Закрыть
              </button>
              <button
                className="btn primary"
                onClick={async () => {
                  await navigator.clipboard.writeText(text);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                {copied ? 'Скопировано' : 'Скопировать'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function SetPage() {
  return <WithSet>{(set) => <SetView key={set.id} set={set} />}</WithSet>;
}
