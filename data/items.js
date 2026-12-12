// Wind-pack liveries. The first one is owned from the start.
// Colours are used by the code-drawn pack, sail and propellers.

export const ITEMS = [
  {
    id: 'brass',
    name: 'Workshop Brass',
    note: 'The inventor’s first pack. Dented, loud, reliable.',
    cost: 0,
    pal: { sail: '#e8d3a0', sailShade: '#c3a266', pack: '#8f6136', metal: '#e3c07a', prop: '#f2dc9f' },
  },
  {
    id: 'indigo',
    name: 'Indigo Mail',
    note: 'Night-route canvas and a quiet sail.',
    cost: 250,
    pal: { sail: '#c6d4e8', sailShade: '#8fa4c4', pack: '#2f4a6b', metal: '#d9c07a', prop: '#f2e2a8' },
  },
  {
    id: 'scarab',
    name: 'Palm Green',
    note: 'The green of date palms after rain.',
    cost: 600,
    pal: { sail: '#d9e6c2', sailShade: '#a3bc85', pack: '#3f6141', metal: '#d8b45e', prop: '#f4e0a0' },
  },
  {
    id: 'gilded',
    name: 'Postmaster Gilt',
    note: 'For the courier who has carried everything.',
    cost: 1200,
    pal: { sail: '#f6e6bd', sailShade: '#d2b273', pack: '#6b4a2a', metal: '#ffd97a', prop: '#fff0c0' },
  },
];

export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
