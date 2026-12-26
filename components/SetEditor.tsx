'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import { useI18n, type Key } from '@/lib/i18n';
import { actions, uid, useStore } from '@/lib/store';
import { useDialog } from '@/lib/useDialog';
import { normalize, parseImportDetailed, parseTable, tidy } from '@/lib/study';
import { LANGS, type Card, type StudySet } from '@/lib/types';

const blank = (): Card => ({ id: uid(), term: '', def: '' });

export default function SetEditor({ initial }: { initial?: StudySet }) {
  const router = useRouter();
  const { folders } = useStore();
  const { t, langName } = useI18n();
  const [title, setTitle] = useState(initial?.title ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [termLang, setTermLang] = useState(initial?.termLang ?? 'en');
  const [defLang, setDefLang] = useState(initial?.defLang ?? 'ru');
  const [folderId, setFolderId] = useState<string | null>(initial?.folderId ?? null);
  // Новый набор, открытый из папки (?folder=…), сразу попадает в неё.
  const wanted = useRef<string | null>(null);
  useEffect(() => {
    if (initial) return;
    wanted.current ??= new URLSearchParams(window.location.search).get('folder');
    const id = wanted.current;
    if (id && folders.some((f) => f.id === id)) {
      setFolderId(id);
      wanted.current = '';
    }
  }, [initial, folders]);
  const [cards, setCards] = useState<Card[]>(
    initial?.cards.length ? initial.cards : [blank(), blank(), blank()],
  );
  const [importing, setImporting] = useState(false);
  const [raw, setRaw] = useState('');
  // Храним ключ словаря, чтобы сообщение переводилось при смене языка.
  const [error, setError] = useState<Key | ''>('');
  // Карточки с раскрытой строкой «картинка и пример».
  const [withImage, setWithImage] = useState<string[]>([]);

  const patch = (id: string, p: Partial<Card>) =>
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)));

  const move = (i: number, d: number) =>
    setCards((cs) => {
      const j = i + d;
      if (j < 0 || j >= cs.length) return cs;
      const next = [...cs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  // Таблица с лишними колонками (даты, пометки): берём только слово и перевод.
  const table = useMemo(() => parseTable(raw), [raw]);
  const [termCol, setTermCol] = useState(0);
  const [defCol, setDefCol] = useState(1);
  /** Колонка с примером или пометкой; -1 — не брать. */
  const [noteCol, setNoteCol] = useState(-1);
  const [headerChoice, setHeaderChoice] = useState<boolean | null>(null);
  const hasHeader = headerChoice ?? table?.header ?? false;
  const [cleanUp, setCleanUp] = useState(true);
  const { pairs: found, skipped } = useMemo(() => {
    if (!table) return parseImportDetailed(raw);
    const pairs: [string, string, string?][] = [];
    let skipped = 0;
    for (const row of table.rows.slice(hasHeader ? 1 : 0)) {
      const term = row[termCol] ?? '';
      const def = row[defCol] ?? '';
      if (term && def) pairs.push([term, def, noteCol >= 0 ? row[noteCol] : undefined]);
      else skipped++;
    }
    return { pairs, skipped };
  }, [raw, table, termCol, defCol, noteCol, hasHeader]);
  // Чистка мусора и отсев слов, которые в наборе уже есть: так набор можно
  // пополнять из того же файла, когда в нём появились новые строки.
  const { parsed, dupes } = useMemo(() => {
    const have = new Set(cards.map((c) => normalize(c.term)).filter(Boolean));
    const out: [string, string, string?][] = [];
    let dupes = 0;
    for (const [a, b, note] of found as [string, string, string?][]) {
      const term = cleanUp ? tidy(a) : a;
      const def = cleanUp ? tidy(b) : b;
      const key = normalize(term);
      if (!term || !def) continue;
      if (have.has(key)) {
        dupes++;
        continue;
      }
      have.add(key);
      out.push([term, def, note?.trim() || undefined]);
    }
    return { parsed: out, dupes };
  }, [found, cleanUp, cards]);
  const colName = (i: number) =>
    (hasHeader && table?.rows[0][i]) || t('editor.colN', { n: i + 1 });
  // Ссылка «Добавить слова» со страницы набора: #add — новая карточка, #import — окно импорта.
  useEffect(() => {
    if (window.location.hash === '#import') setImporting(true);
    if (window.location.hash === '#add') {
      setCards((cs) => [...cs, blank()]);
      // Ждём, пока страница дорисуется, и ставим курсор в новую карточку.
      setTimeout(() => {
        const rows = document.querySelectorAll<HTMLElement>('.edit-row');
        const input = rows[rows.length - 1]?.querySelector('input');
        input?.scrollIntoView({ block: 'center' });
        input?.focus({ preventScroll: true });
      }, 300);
    }
  }, []);
  const [fileName, setFileName] = useState('');
  const [fileError, setFileError] = useState<Key | ''>('');
  const [over, setOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  /** Файл читается в браузере и никуда не отправляется: текст попадает в поле ниже. */
  const readFile = async (file: File | undefined) => {
    if (!file) return;
    setFileError('');
    if (file.size > 2_000_000) return setFileError('editor.fileTooBig');
    if (!/\.(txt|csv|tsv)$/i.test(file.name) && !file.type.startsWith('text/')) {
      return setFileError('editor.fileType');
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let text: string;
      if (bytes[0] === 0xff && bytes[1] === 0xfe) text = new TextDecoder('utf-16le').decode(bytes);
      else {
        try {
          text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
        } catch {
          // Старые файлы из Windows с кириллицей.
          text = new TextDecoder('windows-1251').decode(bytes);
        }
      }
      setRaw(text);
      setFileName(file.name);
    } catch {
      setFileError('editor.fileRead');
    }
  };

  const closeImport = () => {
    setImporting(false);
    setFileName('');
    setFileError('');
    setTermCol(0);
    setDefCol(1);
    setNoteCol(-1);
    setHeaderChoice(null);
  };
  const importBox = useDialog<HTMLDivElement>(importing, closeImport);

  const doImport = () => {
    const added = parsed.map(([term, def, example]) => ({ id: uid(), term, def, ...(example ? { example } : {}) }));
    setCards((cs) => [...cs.filter((c) => c.term.trim() || c.def.trim()), ...added]);
    setRaw('');
    closeImport();
  };

  const save = () => {
    const clean = cards
      .map((c) => {
        const image = c.image?.trim();
        return {
          ...c,
          term: c.term.trim(),
          def: c.def.trim(),
          image: image || undefined,
          example: c.example?.trim() || undefined,
        };
      })
      .filter((c) => c.term && c.def);
    if (clean.some((c) => c.image && !/^https:\/\/\S+$/.test(c.image))) {
      return setError('editor.error.image');
    }
    if (!title.trim()) return setError('editor.error.title');
    if (clean.length < 2) return setError('editor.error.cards');
    const now = Date.now();
    const set: StudySet = {
      id: initial?.id ?? uid(),
      title: title.trim(),
      description: description.trim(),
      termLang,
      defLang,
      cards: clean,
      folderId,
      source: initial?.source,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    };
    actions.saveSet(set);
    router.push(`/sets/${set.id}`);
  };

  return (
    <div className="container narrow stack">
      <h1>{initial ? t('editor.titleEdit') : t('editor.titleNew')}</h1>

      <div className="panel stack">
        <label className="field">
          {t('editor.name')}
          <input
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('editor.namePlaceholder')}
          />
        </label>
        <label className="field">
          {t('editor.description')}
          <input
            className="input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('editor.optional')}
          />
        </label>
        <div className="row editor-opts">
          <label className="field grow">
            {t('editor.termLang')}
            <select className="select" style={{ width: '100%' }} value={termLang} onChange={(e) => setTermLang(e.target.value)}>
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {langName(l.code)}
                </option>
              ))}
            </select>
          </label>
          <label className="field grow">
            {t('editor.defLang')}
            <select className="select" style={{ width: '100%' }} value={defLang} onChange={(e) => setDefLang(e.target.value)}>
              {LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {langName(l.code)}
                </option>
              ))}
            </select>
          </label>
          <label className="field grow">
            {t('editor.folder')}
            <select
              className="select"
              style={{ width: '100%' }}
              value={folderId ?? ''}
              onChange={(e) => setFolderId(e.target.value || null)}
            >
              <option value="">{t('set.noFolder')}</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="row between">
        <h2>{t('editor.cards')}</h2>
        <button className="btn sm" onClick={() => setImporting(true)}>
          {t('editor.import')}
        </button>
      </div>

      {cards.map((c, i) => (
        <div key={c.id} className="edit-row">
          <span className="n">{i + 1}</span>
          <input
            className="input"
            value={c.term}
            placeholder={t('common.term')}
            aria-label={t('editor.termN', { n: i + 1 })}
            onChange={(e) => patch(c.id, { term: e.target.value })}
          />
          <input
            className="input def-in"
            value={c.def}
            placeholder={t('common.definition')}
            aria-label={t('editor.defN', { n: i + 1 })}
            onChange={(e) => patch(c.id, { def: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === 'Tab' && !e.shiftKey && i === cards.length - 1) {
                setCards((cs) => [...cs, blank()]);
              }
            }}
          />
          <span className="row" style={{ gap: 0, flexWrap: 'nowrap' }}>
            <button
              className={`icon-btn ${c.image || c.example ? 'on' : ''}`}
              aria-label={t('editor.extra')}
              title={t('editor.extra')}
              aria-expanded={withImage.includes(c.id)}
              onClick={() =>
                setWithImage((w) => (w.includes(c.id) ? w.filter((x) => x !== c.id) : [...w, c.id]))
              }
            >
              <Icon name="image" size={18} />
            </button>
            <button className="icon-btn" aria-label={t('editor.moveUp')} onClick={() => move(i, -1)} disabled={i === 0}>
              ↑
            </button>
            <button
              className="icon-btn"
              aria-label={t('editor.moveDown')}
              onClick={() => move(i, 1)}
              disabled={i === cards.length - 1}
            >
              ↓
            </button>
            <button
              className="icon-btn"
              aria-label={t('editor.deleteCard')}
              onClick={() => setCards((cs) => cs.filter((x) => x.id !== c.id))}
            >
              <Icon name="close" size={18} />
            </button>
          </span>
          {withImage.includes(c.id) && (
            <input
              className="input img-in"
              type="url"
              value={c.image ?? ''}
              placeholder={t('editor.imagePlaceholder')}
              aria-label={t('editor.imageN', { n: i + 1 })}
              onChange={(e) => patch(c.id, { image: e.target.value })}
            />
          )}
          {withImage.includes(c.id) && (
            <input
              className="input img-in"
              value={c.example ?? ''}
              maxLength={500}
              placeholder={t('editor.examplePlaceholder')}
              aria-label={t('editor.exampleN', { n: i + 1 })}
              onChange={(e) => patch(c.id, { example: e.target.value })}
            />
          )}
        </div>
      ))}

      <button className="btn" onClick={() => setCards((cs) => [...cs, blank()])}>
        {t('editor.addCard')}
      </button>

      <div className="sticky-bar row between">
        <span className="small" style={{ color: 'var(--bad)' }} role="alert">
          {error && t(error)}
        </span>
        <span className="row">
          <button className="btn ghost" onClick={() => router.back()}>
            {t('common.cancel')}
          </button>
          <button className="btn primary" onClick={save}>
            {t('common.save')}
          </button>
        </span>
      </div>

      {importing && (
        <div className="modal-back" onClick={closeImport}>
          <div
            ref={importBox}
            tabIndex={-1}
            className="panel modal stack"
            role="dialog"
            aria-modal="true"
            aria-label={t('editor.import')}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{t('editor.import')}</h2>
            <p className="muted small">
              {t('editor.importHint')}
            </p>
            <div
              className={`drop ${over ? 'over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => setOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                readFile(e.dataTransfer.files[0]);
              }}
            >
              <input
                ref={fileInput}
                type="file"
                accept=".txt,.csv,.tsv,text/plain,text/csv"
                tabIndex={-1}
                onChange={(e) => {
                  readFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <button type="button" className="btn sm" onClick={() => fileInput.current?.click()}>
                {t('editor.chooseFile')}
              </button>
              <span className="muted small">{fileName || t('editor.fileHint')}</span>
            </div>
            {fileError && <p className="feedback bad">{t(fileError)}</p>}
            <textarea
              className="textarea"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={t('editor.importPlaceholder')}
            />
            {table && (
              <div className="stack" style={{ gap: 10 }}>
                <p className="small">{t('editor.table')}</p>
                <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
                  {(
                    [
                      ['editor.termCol', termCol, setTermCol],
                      ['editor.defCol', defCol, setDefCol],
                    ] as const
                  ).map(([label, value, set]) => (
                    <label key={label} className="field" style={{ flex: 1, minWidth: 150 }}>
                      {t(label)}
                      <select
                        className="select"
                        style={{ width: '100%' }}
                        value={value}
                        onChange={(e) => set(Number(e.target.value))}
                      >
                        {Array.from({ length: table.cols }, (_, i) => (
                          <option key={i} value={i}>
                            {colName(i)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <label className="field" style={{ flex: 1, minWidth: 150 }}>
                    {t('editor.noteCol')}
                    <select
                      className="select"
                      style={{ width: '100%' }}
                      value={noteCol}
                      onChange={(e) => setNoteCol(Number(e.target.value))}
                    >
                      <option value={-1}>{t('editor.noteNone')}</option>
                      {Array.from({ length: table.cols }, (_, i) => (
                        <option key={i} value={i}>
                          {colName(i)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="row small" style={{ gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={hasHeader}
                    onChange={(e) => setHeaderChoice(e.target.checked)}
                  />
                  {t('editor.headerRow')}
                </label>
                {parsed.length > 0 && (
                  <p className="muted small">
                    {parsed
                      .slice(0, 3)
                      .map(([a, b]) => `${a} — ${b}`)
                      .join(' · ')}
                    …
                  </p>
                )}
              </div>
            )}
            <label className="row small" style={{ gap: 8 }}>
              <input type="checkbox" checked={cleanUp} onChange={(e) => setCleanUp(e.target.checked)} />
              {t('editor.clean')}
            </label>
            <div className="row between">
              <span className="muted small">
                {t('editor.pairs', { n: parsed.length })}
                {dupes > 0 && ` · ${t('editor.dupes', { n: dupes })}`}
                {skipped > 0 && ` · ${t('editor.skipped', { n: skipped })}`}
              </span>
              <span className="row">
                <button className="btn ghost" onClick={closeImport}>
                  {t('common.cancel')}
                </button>
                <button className="btn primary" disabled={!parsed.length} onClick={doImport}>
                  {t('editor.add')}
                </button>
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
