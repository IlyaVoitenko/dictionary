export interface CatalogSet {
  slug: string;
  title: string;
  description: string;
  termLang: string;
  defLang: string;
  level: string;
  pairs: [string, string][];
}

export const CATALOG: CatalogSet[] = [
  {
    slug: 'en-basics',
    title: 'Английский: первые слова',
    description: 'Самые частые слова для старта.',
    termLang: 'en',
    defLang: 'ru',
    level: 'A1',
    pairs: [
      ['hello', 'привет'], ['goodbye', 'до свидания'], ['please', 'пожалуйста'],
      ['thank you', 'спасибо'], ['yes', 'да'], ['no', 'нет'], ['friend', 'друг'],
      ['house', 'дом'], ['water', 'вода'], ['time', 'время'], ['day', 'день'],
      ['night', 'ночь'], ['work', 'работа'], ['money', 'деньги'], ['city', 'город'],
      ['name', 'имя'],
    ],
  },
  {
    slug: 'en-food',
    title: 'Английский: еда и напитки',
    description: 'Продукты, блюда и всё для кафе.',
    termLang: 'en',
    defLang: 'ru',
    level: 'A1',
    pairs: [
      ['bread', 'хлеб'], ['milk', 'молоко'], ['cheese', 'сыр'], ['egg', 'яйцо'],
      ['apple', 'яблоко'], ['meat', 'мясо'], ['fish', 'рыба'], ['chicken', 'курица'],
      ['rice', 'рис'], ['soup', 'суп'], ['salt', 'соль'], ['sugar', 'сахар'],
      ['tea', 'чай'], ['coffee', 'кофе'], ['juice', 'сок'], ['breakfast', 'завтрак'],
    ],
  },
  {
    slug: 'en-verbs',
    title: 'Английский: главные глаголы',
    description: 'Глаголы, без которых не построить фразу.',
    termLang: 'en',
    defLang: 'ru',
    level: 'A1–A2',
    pairs: [
      ['to be', 'быть'], ['to have', 'иметь'], ['to do', 'делать'], ['to go', 'идти'],
      ['to see', 'видеть'], ['to know', 'знать'], ['to think', 'думать'],
      ['to want', 'хотеть'], ['to give', 'давать'], ['to take', 'брать'],
      ['to speak', 'говорить'], ['to read', 'читать'], ['to write', 'писать'],
      ['to buy', 'покупать'], ['to sleep', 'спать'], ['to understand', 'понимать'],
    ],
  },
  {
    slug: 'en-family',
    title: 'Английский: семья и люди',
    description: 'Родственники и люди вокруг.',
    termLang: 'en',
    defLang: 'ru',
    level: 'A1',
    pairs: [
      ['mother', 'мать'], ['father', 'отец'], ['brother', 'брат'], ['sister', 'сестра'],
      ['son', 'сын'], ['daughter', 'дочь'], ['husband', 'муж'], ['wife', 'жена'],
      ['grandmother', 'бабушка'], ['grandfather', 'дедушка'], ['child', 'ребёнок'],
      ['parents', 'родители'], ['uncle', 'дядя'], ['aunt', 'тётя'],
      ['neighbour', 'сосед'], ['guest', 'гость'],
    ],
  },
  {
    slug: 'en-travel',
    title: 'Английский: путешествия',
    description: 'Аэропорт, отель, дорога.',
    termLang: 'en',
    defLang: 'ru',
    level: 'A2',
    pairs: [
      ['ticket', 'билет'], ['luggage', 'багаж'], ['airport', 'аэропорт'],
      ['flight', 'рейс'], ['train', 'поезд'], ['station', 'вокзал'],
      ['passport', 'паспорт'], ['customs', 'таможня'], ['hotel', 'отель'],
      ['room', 'номер'], ['map', 'карта'], ['street', 'улица'], ['bridge', 'мост'],
      ['journey', 'поездка'], ['delay', 'задержка'], ['departure', 'отправление'],
    ],
  },
  {
    slug: 'en-adjectives',
    title: 'Английский: прилагательные',
    description: 'Описываем людей, вещи и погоду.',
    termLang: 'en',
    defLang: 'ru',
    level: 'A2',
    pairs: [
      ['big', 'большой'], ['small', 'маленький'], ['fast', 'быстрый'],
      ['slow', 'медленный'], ['cheap', 'дешёвый'], ['expensive', 'дорогой'],
      ['easy', 'лёгкий'], ['difficult', 'трудный'], ['happy', 'счастливый'],
      ['tired', 'уставший'], ['clean', 'чистый'], ['dirty', 'грязный'],
      ['warm', 'тёплый'], ['cold', 'холодный'], ['busy', 'занятой'],
      ['quiet', 'тихий'],
    ],
  },
  {
    slug: 'en-work',
    title: 'Английский: работа и офис',
    description: 'Слова для рабочих будней.',
    termLang: 'en',
    defLang: 'ru',
    level: 'B1',
    pairs: [
      ['meeting', 'совещание'], ['deadline', 'крайний срок'], ['salary', 'зарплата'],
      ['employee', 'сотрудник'], ['employer', 'работодатель'], ['schedule', 'расписание'],
      ['experience', 'опыт'], ['skill', 'навык'], ['agreement', 'соглашение'],
      ['invoice', 'счёт'], ['customer', 'клиент'], ['to hire', 'нанимать'],
      ['to quit', 'увольняться'], ['to negotiate', 'вести переговоры'],
      ['promotion', 'повышение'], ['department', 'отдел'],
    ],
  },
  {
    slug: 'en-phrasal',
    title: 'Английский: фразовые глаголы',
    description: 'Частые фразовые глаголы из живой речи.',
    termLang: 'en',
    defLang: 'ru',
    level: 'B1–B2',
    pairs: [
      ['to give up', 'сдаваться'], ['to find out', 'выяснять'],
      ['to look for', 'искать'], ['to put off', 'откладывать'],
      ['to turn on', 'включать'], ['to turn off', 'выключать'],
      ['to wake up', 'просыпаться'], ['to carry on', 'продолжать'],
      ['to run out of', 'заканчиваться (о запасе)'], ['to get along', 'ладить'],
      ['to look after', 'присматривать'], ['to come back', 'возвращаться'],
      ['to pick up', 'подбирать'], ['to set up', 'основывать'],
      ['to break down', 'ломаться'], ['to figure out', 'разобраться'],
    ],
  },
];

/** Наборы, которые попадают в библиотеку при первом запуске. */
export const STARTER_SLUGS = ['en-basics', 'en-food', 'en-verbs'];
