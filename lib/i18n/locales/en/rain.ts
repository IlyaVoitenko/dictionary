/** Игра «Лавина». */
const rain = {
  'rain.title': 'Avalanche',
  'rain.status': 'Score: {score}, lives: {lives}',
  'rain.placeholder': 'Type the word and press Enter',
  'rain.inputLabel': 'Word for a falling translation',
  'rain.send': 'Submit',
  'rain.missed': 'Missed: {def} — <b>{term}</b>',
  'rain.hint': 'Translations fall from the top. Type the word before its translation hits the ground.',
  'rain.lastMissed': 'Last one missed: {def} — <b>{term}</b>',
  'rain.intro': 'Translations fall from the top. Type the word before its translation hits the ground. Three misses and the game is over, and the speed grows with every word you catch.',
} as const;

export default rain;
