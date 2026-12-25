export interface Card {
  id: string;
  term: string;
  def: string;
  starred?: boolean;
  /** Ссылка на картинку (только https). */
  image?: string;
}

export interface StudySet {
  id: string;
  title: string;
  description: string;
  termLang: string;
  defLang: string;
  cards: Card[];
  folderId: string | null;
  source?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Folder {
  id: string;
  name: string;
  updatedAt: number;
}

export interface CardProgress {
  box: number;
  due: number;
  correct: number;
  wrong: number;
  last: number;
}

/** Карточка, подготовленная для тренировки (с языками сторон). */
export interface Item {
  id: string;
  term: string;
  def: string;
  termLang: string;
  defLang: string;
}

export type Side = 'term' | 'def';

export const LANGS: { code: string; name: string; bcp: string }[] = [
  { code: 'en', name: 'Английский', bcp: 'en-US' },
  { code: 'ru', name: 'Русский', bcp: 'ru-RU' },
  { code: 'uk', name: 'Украинский', bcp: 'uk-UA' },
  { code: 'de', name: 'Немецкий', bcp: 'de-DE' },
  { code: 'es', name: 'Испанский', bcp: 'es-ES' },
  { code: 'fr', name: 'Французский', bcp: 'fr-FR' },
  { code: 'it', name: 'Итальянский', bcp: 'it-IT' },
  { code: 'pl', name: 'Польский', bcp: 'pl-PL' },
  { code: 'pt', name: 'Португальский', bcp: 'pt-PT' },
  { code: 'tr', name: 'Турецкий', bcp: 'tr-TR' },
  { code: 'zh', name: 'Китайский', bcp: 'zh-CN' },
  { code: 'ja', name: 'Японский', bcp: 'ja-JP' },
  { code: 'ko', name: 'Корейский', bcp: 'ko-KR' },
];

export const langName = (code: string) =>
  LANGS.find((l) => l.code === code)?.name ?? code;
