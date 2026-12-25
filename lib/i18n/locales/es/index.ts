import type { Dict } from '../..';
import common from './common';
import errors from './errors';
import account from './account';
import achievements from './achievements';
import blitz from './blitz';
import catalog from './catalog';
import editor from './editor';
import flashcards from './flashcards';
import home from './home';
import library from './library';
import match from './match';
import notes from './notes';
import rain from './rain';
import review from './review';
import set from './set';
import share from './share';
import shell from './shell';
import study from './study';
import test from './test';

const es: Dict = {
  ...common,
  ...errors,
  ...account,
  ...achievements,
  ...blitz,
  ...catalog,
  ...editor,
  ...flashcards,
  ...home,
  ...library,
  ...match,
  ...notes,
  ...rain,
  ...review,
  ...set,
  ...share,
  ...shell,
  ...study,
  ...test,
};

export default es;
