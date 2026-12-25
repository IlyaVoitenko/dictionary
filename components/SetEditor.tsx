'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/Icon';
import { useI18n, type Key } from '@/lib/i18n';
import { actions, uid, useStore } from '@/lib/store';
import { parseImport } from '@/lib/study';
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
  const [cards, setCards] = useState<Card[]>(
    initial?.cards.length ? initial.cards : [blank(), blank(), blank()],
  );
  const [importing, setImporting] = useState(false);
  const [raw, setRaw] = useState('');
  // Храним ключ словаря, чтобы сообщение переводилось при смене языка.
  const [error, setError] = useState<Key | ''>('');
  const [withImage, setWithImage] = useState<string[]>(
    () => initial?.cards.filter((c) => c.image).map((c) => c.id) ?? [],
  );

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

  const parsed = parseImport(raw);

  const doImport = () => {
    const added = parsed.map(([term, def]) => ({ id: uid(), term, def }));
    setCards((cs) => [...cs.filter((c) => c.term.trim() || c.def.trim()), ...added]);
    setRaw('');
    setImporting(false);
  };

  const save = () => {
    const clean = cards
      .map((c) => {
        const image = c.image?.trim();
        return { ...c, term: c.term.trim(), def: c.def.trim(), image: image || undefined };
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
        <div className="row">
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
              className={`icon-btn ${c.image ? 'on' : ''}`}
              aria-label={t('editor.image')}
              title={t('editor.imageTitle')}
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
        <div className="modal-back" onClick={() => setImporting(false)}>
          <div className="panel modal stack" onClick={(e) => e.stopPropagation()}>
            <h2>{t('editor.import')}</h2>
            <p className="muted small">
              {t('editor.importHint')}
            </p>
            <textarea
              className="textarea"
              autoFocus
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={t('editor.importPlaceholder')}
            />
            <div className="row between">
              <span className="muted small">{t('editor.pairs', { n: parsed.length })}</span>
              <span className="row">
                <button className="btn ghost" onClick={() => setImporting(false)}>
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
