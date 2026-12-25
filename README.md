# End Words

A web app for learning foreign vocabulary: flashcards, typed practice, games and spaced repetition. It runs in the browser on desktop and phone, can be added to the Home Screen, and keeps sets and progress in sync between devices through an account.

The interface is available in nine languages and defaults to English. The starter sets teach English, but your own sets can pair any of 13 languages.

Live site: https://end-words.vercel.app

## Features

**Sets**
- Create and edit sets, with an optional picture and an example or note on each card.
- Import words by pasting a list or dropping a `.txt`, `.csv` or `.tsv` file. Spreadsheet exports with several columns let you choose which column is the word, the translation and the note.
- Import cleans up numbering, stray symbols and extra spaces, and skips words the set already has.
- Folders, search, and a library sorted by when you last studied.
- A catalog of ready-made English sets with translations into eight languages.
- Share a set by link: the recipient opens it without signing in and saves a copy.
- Export a set, back everything up to a file, and restore from it.

**Practice**
- Flashcards with flip, shuffle, autoplay and a choice of which side is shown first. The order, side and position are remembered per set.
- Learn: multiple choice first, then typing.
- Write, Dictation (the word is spoken and you type it) and a Test built from four question types.
- Spaced repetition: a word comes back after 1, 2, 4, 8 and 16 days.
- Daily portions: large sets are studied in sessions of due words plus a daily quota of new ones.
- Hard words: anything missed twice or more gets its own filter and practice.
- Forgiving answer check: any one of several listed translations is accepted, and case, punctuation, bracketed notes and a leading *to / a / an / the* are ignored.

**Games**
- Match: pair words and translations against the clock.
- Blitz: 60 seconds to judge whether each translation is right.
- Avalanche: type the word before its translation reaches the bottom.

**Everything else**
- Day streak, achievements, and in-app notices about words due for review.
- Words are read aloud by the browser's speech synthesis.
- Works without an account: data stays in the browser. With an account it syncs between devices.
- Dark theme.

## Interface languages

English, Spanish, German, French, Italian, Portuguese, Polish, Ukrainian and Russian. The choice is stored on the device. Translations were written without review by native speakers.

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router), React 19, TypeScript
- SQLite through `@libsql/client`: a local file in development, [Turso](https://turso.tech) in the cloud
- No UI library: all styles live in `app/globals.css`
- [Vitest](https://vitest.dev) for tests

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The local database is created automatically at `data/endwords.db`; nothing needs configuring.

Build and run the production version:

```bash
npm run build
npm start
```

## Tests

```bash
npm test
```

The suite covers the logic that is easy to break without noticing:

| File | What it checks |
|---|---|
| `tests/study.test.ts` | Answer checking, list and spreadsheet import, clean-up of imported words, word status, wrong options for multiple choice |
| `tests/merge.test.ts` | Sync merging (later edit wins, deletions stay deleted, order of merging does not matter) and validation of incoming data |
| `tests/device.test.ts` | Remembered flashcard position, daily portion size, reminder time |
| `tests/content.test.ts` | Every interface language has the same keys, placeholders and plural forms as English; every catalog word has a translation |
| `tests/auth.test.ts` | Password hashing, sign-up input validation, same-origin check |

Pages and API routes are not covered by automated tests.

Other scripts: `npm run test:watch` reruns tests on change, `npm run typecheck` runs the TypeScript compiler without emitting files.

## Environment variables

See `.env.example`. All of them are optional for local development.

| Variable | Purpose |
|---|---|
| `TURSO_DATABASE_URL` | URL of the Turso database. When unset, the local file is used. |
| `TURSO_AUTH_TOKEN` | Access token for the Turso database. |
| `SIGNUP_MODE` | Who may register: `open` for anyone, `first` for the first account only, `closed` for nobody. |

## Deployment

The project is set up for [Vercel](https://vercel.com) with a Turso database: connect the database in the project's Storage tab (the variables are added for you) and set `SIGNUP_MODE`. On Vercel the app will not start without `TURSO_DATABASE_URL`, because there is no writable file system for the local database.

Pushes to `main` deploy automatically.

## Mobile app

A separate repository wraps the live site in a [Capacitor](https://capacitorjs.com) shell for iOS and Android. The shell loads the site, so interface updates arrive without rebuilding the app. Inside the shell the account page offers a daily reminder as a local notification.

## How it works

```
app/            pages and API routes (app/api)
components/     shared components: shell, set editor, practice engine
lib/            store, sync, practice logic
lib/i18n/       interface dictionaries, one folder per language
lib/catalog/    catalog titles and word translations per language
lib/server/     database and authentication
public/         icons and the service worker
tests/          Vitest suites
```

- **Local first.** All state lives in `localStorage` and works offline. On sign-in it is merged with the server copy: for each set the later edit wins, for each word the more recent progress wins, and deleted items do not come back.
- **Accounts.** Email and password. Passwords are stored as scrypt hashes, the session is an HttpOnly cookie, and the database holds only a hash of its token. Sign-in attempts are rate limited.
- **Shared links.** A link exposes only the content of a set, without the owner's progress, stars or folders.
- **Translations.** English is the source dictionary. A new interface string needs a key in every language folder; `npm test` fails if one is missing.
- **Device-only settings.** Interface language, daily portion size, flashcard position and the reminder time are kept per device and are not synced.
