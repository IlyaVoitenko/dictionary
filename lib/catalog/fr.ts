import type { CatalogText } from '.';

const fr: Record<string, CatalogText> = {
  'en-basics': {
    title: 'Anglais : premiers mots',
    description: 'Les mots les plus courants pour bien commencer.',
    defs: [
      'bonjour', 'au revoir', 's’il vous plaît', 'merci',
      'oui', 'non', 'ami', 'maison',
      'eau', 'temps', 'jour', 'nuit',
      'travail', 'argent', 'ville', 'nom',
    ],
  },
  'en-food': {
    title: 'Anglais : nourriture et boissons',
    description: 'Les courses, les plats et tout ce qu’il faut au café.',
    defs: [
      'pain', 'lait', 'fromage', 'œuf',
      'pomme', 'viande', 'poisson', 'poulet',
      'riz', 'soupe', 'sel', 'sucre',
      'thé', 'café', 'jus', 'petit-déjeuner',
    ],
  },
  'en-verbs': {
    title: 'Anglais : verbes essentiels',
    description: 'Les verbes indispensables pour construire une phrase.',
    defs: [
      'être', 'avoir', 'faire', 'aller',
      'voir', 'savoir', 'penser', 'vouloir',
      'donner', 'prendre', 'parler', 'lire',
      'écrire', 'acheter', 'dormir', 'comprendre',
    ],
  },
  'en-family': {
    title: 'Anglais : famille et entourage',
    description: 'La famille et les gens qui vous entourent.',
    defs: [
      'mère', 'père', 'frère', 'sœur',
      'fils', 'fille', 'mari', 'femme',
      'grand-mère', 'grand-père', 'enfant', 'parents',
      'oncle', 'tante', 'voisin', 'invité',
    ],
  },
  'en-travel': {
    title: 'Anglais : voyages',
    description: 'L’aéroport, l’hôtel et la route.',
    defs: [
      'billet', 'bagages', 'aéroport', 'vol',
      'train', 'gare', 'passeport', 'douane',
      'hôtel', 'chambre', 'carte', 'rue',
      'pont', 'voyage', 'retard', 'départ',
    ],
  },
  'en-adjectives': {
    title: 'Anglais : adjectifs',
    description: 'Pour décrire les gens, les objets et la météo.',
    defs: [
      'grand', 'petit', 'rapide', 'lent',
      'bon marché', 'cher', 'facile', 'difficile',
      'heureux', 'fatigué', 'propre', 'sale',
      'chaud', 'froid', 'occupé', 'calme',
    ],
  },
  'en-work': {
    title: 'Anglais : travail et bureau',
    description: 'Les mots de la vie professionnelle au quotidien.',
    defs: [
      'réunion', 'date limite', 'salaire', 'employé',
      'employeur', 'emploi du temps', 'expérience', 'compétence',
      'accord', 'facture', 'client', 'embaucher',
      'démissionner', 'négocier', 'promotion', 'service',
    ],
  },
  'en-phrasal': {
    title: 'Anglais : verbes à particule',
    description: 'Les verbes à particule fréquents de la langue parlée.',
    defs: [
      'abandonner', 'découvrir', 'chercher', 'reporter',
      'allumer', 'éteindre', 'se réveiller', 'continuer',
      'manquer de', 's’entendre', 's’occuper de', 'revenir',
      'ramasser', 'fonder', 'tomber en panne', 'comprendre',
    ],
  },
};

export default fr;
