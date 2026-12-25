'use client';

import { setLang, UI_LANGS, useI18n, type UiLang } from '@/lib/i18n';

/** Выбор языка интерфейса. Названия языков показаны на них самих, чтобы свой язык находился сразу. */
export default function LangSelect({ id }: { id?: string }) {
  const { lang, t } = useI18n();
  return (
    <select
      id={id}
      className="select lang-select"
      aria-label={t('common.languageHint')}
      value={lang}
      onChange={(e) => setLang(e.target.value as UiLang)}
    >
      {UI_LANGS.map((l) => (
        <option key={l.code} value={l.code}>
          {l.name}
        </option>
      ))}
    </select>
  );
}
