export interface Card {
  id: string;
  term: string;
  def: string;
  starred?: boolean;
  /** Ссылка на картинку (только https). */
  image?: string;
  /** Пример употребления или пометка к слову. */
  example?: string;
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
  /** Когда слово встретилось в тренировке впервые (для дневной порции). */
  first?: number;
}

/** Карточка, подготовленная для тренировки (с языками сторон). */
export interface Item {
  id: string;
  term: string;
  def: string;
  termLang: string;
  defLang: string;
  example?: string;
}

export type Side = 'term' | 'def';

/** Языки наборов. Названия для показа даёт langName из lib/i18n — на языке интерфейса. */
export const LANGS: { code: string; bcp: string }[] = [
  { code: 'en', bcp: 'en-US' },
  { code: 'ru', bcp: 'ru-RU' },
  { code: 'uk', bcp: 'uk-UA' },
  { code: 'de', bcp: 'de-DE' },
  { code: 'es', bcp: 'es-ES' },
  { code: 'fr', bcp: 'fr-FR' },
  { code: 'it', bcp: 'it-IT' },
  { code: 'pl', bcp: 'pl-PL' },
  { code: 'pt', bcp: 'pt-PT' },
  { code: 'tr', bcp: 'tr-TR' },
  { code: 'zh', bcp: 'zh-CN' },
  { code: 'ja', bcp: 'ja-JP' },
  { code: 'ko', bcp: 'ko-KR' },
];
