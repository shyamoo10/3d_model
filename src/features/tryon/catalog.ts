import type { Garment } from './types'

const asset = (file: string): string => `${import.meta.env.BASE_URL}garments/${file}`

export const GARMENTS: readonly Garment[] = [
  {
    id: 'silk-slip-dress',
    name: 'Silk Slip Dress',
    category: 'one-pieces',
    price: '£245',
    image: asset('silk-slip-dress.jpg'),
    note: 'Bias-cut champagne silk',
  },
  {
    id: 'wool-blazer',
    name: 'Tailored Wool Blazer',
    category: 'tops',
    price: '£389',
    image: asset('wool-blazer.jpg'),
    note: 'Charcoal Italian wool',
  },
  {
    id: 'poplin-shirt',
    name: 'Cotton Poplin Shirt',
    category: 'tops',
    price: '£95',
    image: asset('poplin-shirt.jpg'),
    note: 'Crisp white, relaxed fit',
  },
  {
    id: 'knit-sweater',
    name: 'Mohair Knit Sweater',
    category: 'tops',
    price: '£175',
    image: asset('knit-sweater.jpg'),
    note: 'Oatmeal, chunky gauge',
  },
  {
    id: 'wide-leg-trousers',
    name: 'Wide-Leg Trousers',
    category: 'bottoms',
    price: '£165',
    image: asset('wide-leg-trousers.jpg'),
    note: 'Black wool crepe, high waist',
  },
  {
    id: 'leather-jacket',
    name: 'Leather Biker Jacket',
    category: 'tops',
    price: '£420',
    image: asset('leather-jacket.jpg'),
    note: 'Cropped, asymmetric zip',
  },
]

export const findGarment = (id: string | null): Garment | undefined =>
  id ? GARMENTS.find((garment) => garment.id === id) : undefined

export const SAMPLE_PHOTOS = [
  { id: 'full', label: 'Studio portrait', src: `${import.meta.env.BASE_URL}samples/demo-fullbody.jpg` },
  { id: 'selfie', label: 'Selfie', src: `${import.meta.env.BASE_URL}samples/demo-selfie.jpg` },
] as const
