export const HAIR_COLORS = [
  { key: 'black', label: 'Black', hex: '#191512' },
  { key: 'espresso', label: 'Espresso', hex: '#3d271b' },
  { key: 'auburn', label: 'Auburn', hex: '#653220' },
  { key: 'blonde', label: 'Blonde', hex: '#b58a52' },
  { key: 'silver', label: 'Silver', hex: '#b9b5ae' },
]

export const GARMENTS = [
  {
    id: 'tee',
    type: 'tee',
    name: 'Everyday Tee',
    category: 'Essentials',
    fabric: 'Combed cotton',
    note: 'Crew neck, short sleeve, straight hem.',
    colors: [
      { name: 'Bone', hex: '#e8e2d6' },
      { name: 'Ink', hex: '#22252b' },
      { name: 'Sage', hex: '#7c8a70' },
    ],
  },
  {
    id: 'sweater',
    type: 'sweater',
    name: 'Cable Knit',
    category: 'Knitwear',
    fabric: 'Merino blend',
    note: 'Ribbed cuffs and hem, dropped shoulder.',
    colors: [
      { name: 'Oat', hex: '#d6c5a7' },
      { name: 'Charcoal', hex: '#3b3d42' },
      { name: 'Clay', hex: '#a15f40' },
    ],
  },
  {
    id: 'hoodie',
    type: 'hoodie',
    name: 'Studio Hoodie',
    category: 'Streetwear',
    fabric: 'Brushed fleece',
    note: 'Lined hood, kangaroo pocket, drawcord.',
    colors: [
      { name: 'Ash', hex: '#b7babe' },
      { name: 'Forest', hex: '#39483b' },
      { name: 'Black', hex: '#212125' },
    ],
  },
  {
    id: 'jacket',
    type: 'jacket',
    name: 'Bomber Jacket',
    category: 'Outerwear',
    fabric: 'Matte nylon',
    note: 'Stand collar, ribbed trims, welt pockets.',
    colors: [
      { name: 'Olive', hex: '#4b5443' },
      { name: 'Navy', hex: '#2b3446' },
      { name: 'Oxblood', hex: '#5b2b31' },
    ],
  },
  {
    id: 'dress',
    type: 'dress',
    name: 'Bias Slip Dress',
    category: 'Dresses',
    fabric: 'Satin',
    note: 'Thin straps, fluid A-line silhouette.',
    colors: [
      { name: 'Champagne', hex: '#d8c2a4' },
      { name: 'Midnight', hex: '#2a2e3c' },
      { name: 'Rosewood', hex: '#7a3b44' },
    ],
  },
  {
    id: 'jeans',
    type: 'jeans',
    name: 'Straight Leg Denim',
    category: 'Denim',
    fabric: 'Rigid denim',
    note: 'High rise, straight leg, raw hem.',
    colors: [
      { name: 'Light Indigo', hex: '#8da1bb' },
      { name: 'Mid Wash', hex: '#5c7491' },
      { name: 'Washed Black', hex: '#2c2d31' },
    ],
  },
]

export const GARMENT_BY_ID = Object.fromEntries(GARMENTS.map((g) => [g.id, g]))
