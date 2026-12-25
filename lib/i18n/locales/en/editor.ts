/** Создание и редактирование набора. */
const editor = {
  'editor.titleEdit': 'Edit set',
  'editor.titleNew': 'New set',
  'editor.name': 'Title',
  'editor.namePlaceholder': 'For example: Spanish — weather',
  'editor.description': 'Description',
  'editor.optional': 'Optional',
  'editor.termLang': 'Word language',
  'editor.defLang': 'Translation language',
  'editor.folder': 'Folder',
  'editor.cards': 'Cards',
  'editor.import': 'Import list',
  'editor.importHint':
    'One pair per line. Separate the word and its translation with a tab, dash, comma or semicolon — for example, copy two columns from a spreadsheet.',
  'editor.importPlaceholder': 'gato - cat\nperro - dog',
  'editor.pairs': 'Pairs found: {n}',
  'editor.add': 'Add',
  'editor.termN': 'Word {n}',
  'editor.defN': 'Translation {n}',
  'editor.image': 'Image',
  'editor.imageTitle': 'Image from a link',
  'editor.imagePlaceholder': 'Image link, https://…',
  'editor.imageN': 'Image link {n}',
  'editor.moveUp': 'Move up',
  'editor.moveDown': 'Move down',
  'editor.deleteCard': 'Delete card',
  'editor.addCard': '+ Add card',
  'editor.error.image': 'The image link must start with https://',
  'editor.error.title': 'Give the set a title.',
  'editor.error.cards': 'You need at least two filled-in cards.',
} as const;

export default editor;
