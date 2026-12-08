
export type ThemeKey = 'chai' | 'bakery' | 'flower' | 'grocery' | 'clothing'
export type Lang = 'en' | 'hi'
export type Tone = 'friendly' | 'festive' | 'urgent'
export type Occasion = 'none' | 'diwali' | 'weekend' | 'monsoon'
export type Platform = 'whatsapp' | 'instagram' | 'sms'

export type Product = { id: string; name: string; hi: string; price: number; tag?: string }
export type PlanDay = { idea: string; channel: string; time: string; done: boolean }
export type Offer = {
  id: string
  title: string
  type: 'percent' | 'flat'
  value: number
  segment: string
  until: string
  code: string
  active: boolean
}
export type Customer = { id: string; name: string; phone: string; segment: number; addedOn: string }

export type Profile = {
  name: string
  owner: string
  city: string
  whatsapp: string
  peak: string
  peakTime: string
  about: string
  category: string
  customType: string
  theme: ThemeKey
}

export type Account = {
  phone: string
  profile: Profile
  products: Product[]
  plan: PlanDay[]
  offers: Offer[]
  applied: boolean[]
  segments: number[]
  customers: Customer[]
  /** Orders per day for the last 30 days. Index 29 is today. */
  orders: number[]
}

export const THEMES: { key: ThemeKey; label: string; swatch: string }[] = [
  { key: 'chai', label: 'Chai', swatch: '#6B3416' },
  { key: 'bakery', label: 'Bakery', swatch: '#A8325E' },
  { key: 'flower', label: 'Flower', swatch: '#9C1457' },
  { key: 'grocery', label: 'Grocery', swatch: '#1E6B34' },
  { key: 'clothing', label: 'Clothing', swatch: '#263A8C' },
]

export const CUSTOM_CATEGORY = 'custom'

export const CATEGORIES: { id: string; label: string; theme: ThemeKey }[] = [
  { id: 'chai-stall', label: 'Chai stall', theme: 'chai' },
  { id: 'cafe', label: 'Café or snacks corner', theme: 'chai' },
  { id: 'bakery', label: 'Bakery', theme: 'bakery' },
  { id: 'sweet-shop', label: 'Sweet shop (mithai)', theme: 'bakery' },
  { id: 'flower-shop', label: 'Flower shop', theme: 'flower' },
  { id: 'puja-store', label: 'Puja and gift store', theme: 'flower' },
  { id: 'grocery', label: 'Grocery or kirana', theme: 'grocery' },
  { id: 'fruit-veg', label: 'Fruits and vegetables', theme: 'grocery' },
  { id: 'clothing', label: 'Clothing store', theme: 'clothing' },
  { id: 'tailor', label: 'Tailor or boutique', theme: 'clothing' },
]

const THEME_KEYWORDS: [ThemeKey, RegExp][] = [
  ['chai', /chai|tea|coffee|caf|snack|dhaba|juice|lassi|food|restaurant|canteen/i],
  ['bakery', /bake|cake|sweet|mithai|dessert|confection|ice ?cream|pastry/i],
  ['flower', /flower|florist|puja|pooja|gift|garland|decor|nursery|plant/i],
  ['grocery', /grocer|kirana|ration|fruit|veg|dairy|milk|organic|provision|medical|pharma/i],
  ['clothing', /cloth|textile|saree|sari|kurti|fashion|tailor|boutique|garment|shoe|jewel/i],
]

export function guessTheme(text: string): ThemeKey | null {
  const hit = THEME_KEYWORDS.find(([, re]) => re.test(text))
  return hit ? hit[0] : null
}

export function categoryTheme(category: string, customType: string, fallback: ThemeKey): ThemeKey {
  const preset = CATEGORIES.find((c) => c.id === category)
  if (preset) return preset.theme
  return guessTheme(customType) ?? fallback
}

export function businessLabel(p: Profile) {
  if (p.category === CUSTOM_CATEGORY) return p.customType.trim() || 'Local business'
  return CATEGORIES.find((c) => c.id === p.category)?.label ?? 'Local business'
}

export const SEGMENTS: { name: string; desc: string; works: string; tone: Tone; color: string }[] = [
  { name: 'Daily regulars', desc: 'Visit 4 or more times a week', works: 'Thank-you notes and loyalty stamps', tone: 'friendly', color: 'var(--primary)' },
  { name: 'Weekend visitors', desc: 'Come on Saturday or Sunday, often with family', works: 'Combos and family packs', tone: 'festive', color: 'var(--accent)' },
  { name: 'New this month', desc: 'First visit in the last 30 days', works: 'A welcome offer on their second visit', tone: 'friendly', color: 'var(--ink)' },
  { name: 'Not seen in 30 days', desc: 'Used to visit, now gone quiet', works: 'A win-back offer with a clear deadline', tone: 'urgent', color: 'var(--tint)' },
]

type Template = {
  category: string
  name: string
  owner: string
  city: string
  phone: string
  peak: string
  peakTime: string
  about: string
  products: Omit<Product, 'id'>[]
  ideas: string[]
  segments: number[]
  orders: number[]
}

export const TEMPLATES: Record<ThemeKey, Template> = {
  chai: {
    category: 'chai-stall', name: 'Sharma Chai Point', owner: 'Ramesh Sharma', city: 'Indore, MP', phone: '9826041122', peak: '7–9 AM and 4–6 PM', peakTime: '07:30',
    about: 'Kadak masala chai and fresh bun maska since 1998, opposite the bus stand.',
    products: [
      { name: 'Masala Chai', hi: 'मसाला चाय', price: 15, tag: 'Bestseller' },
      { name: 'Adrak Chai', hi: 'अदरक चाय', price: 15 },
      { name: 'Bun Maska', hi: 'बन मस्का', price: 25, tag: 'New' },
      { name: 'Samosa', hi: 'समोसा', price: 20 },
    ],
    ideas: ['Sunrise photo of the first chai of the day', 'Shout-out to our customer of the week', 'Monsoon combo: pakoda and adrak chai', 'Behind the scenes: how we brew kadak chai', 'Bulk order offer for nearby offices', 'Weekend kulhad chai for families', 'Thank-you note and next week preview'],
    segments: [312, 148, 96, 64], orders: [42, 38, 51, 47, 60, 88, 74],
  },
  bakery: {
    category: 'bakery', name: 'Rosy Bakes', owner: 'Fatima Sheikh', city: 'Pune, MH', phone: '9822055310', peak: '5–8 PM', peakTime: '17:30',
    about: 'Eggless cakes, buttery nankhatai and soft pav baked fresh every morning.',
    products: [
      { name: 'Eggless Black Forest Cake', hi: 'एगलेस ब्लैक फ़ॉरेस्ट केक', price: 450, tag: 'Bestseller' },
      { name: 'Nankhatai (250 g)', hi: 'नानखटाई (250 ग्राम)', price: 120 },
      { name: 'Ladi Pav (6 pcs)', hi: 'लादी पाव (6)', price: 40 },
      { name: 'Cream Roll', hi: 'क्रीम रोल', price: 30, tag: 'New' },
    ],
    ideas: ['Fresh-from-the-oven video at 7 AM', 'Reminder: pre-order birthday cakes', 'Tea-time nankhatai combo', "Meet the baker: Fatima's story", 'Spotlight on the eggless range', 'Weekend cake tasting at the counter', 'Repost customer cake photos'],
    segments: [186, 224, 118, 52], orders: [24, 21, 27, 30, 36, 61, 55],
  },
  flower: {
    category: 'flower-shop', name: 'Gulmohar Flowers', owner: 'Lakshmi Iyer', city: 'Chennai, TN', phone: '9444018273', peak: '6–8 AM', peakTime: '06:30',
    about: 'Fresh jasmine, marigold garlands and bouquets, delivered before the morning puja.',
    products: [
      { name: 'Marigold Garland', hi: 'गेंदे की माला', price: 60, tag: 'Bestseller' },
      { name: 'Red Rose Bouquet', hi: 'लाल गुलाब का गुलदस्ता', price: 350 },
      { name: 'Jasmine String (1 m)', hi: 'मोगरे का गजरा (1 मीटर)', price: 40 },
      { name: 'Puja Flower Basket', hi: 'पूजा फूल टोकरी', price: 150, tag: 'New' },
    ],
    ideas: ['Friday puja basket reminder', 'Morning jasmine gajra post', 'Taking wedding décor bookings', 'Tip: keep roses fresh for 5 days', 'Anniversary bouquet offer', 'Garlands for the temple festival', 'Daily flowers at home: subscription'],
    segments: [264, 132, 88, 71], orders: [33, 29, 31, 58, 40, 44, 39],
  },
  grocery: {
    category: 'grocery', name: 'Annapurna Kirana', owner: 'Suresh Patel', city: 'Ahmedabad, GJ', phone: '9825077604', peak: '9–11 AM', peakTime: '09:30',
    about: 'Monthly ration, fresh vegetables and free home delivery in Navrangpura.',
    products: [
      { name: 'Chakki Atta 5 kg', hi: 'चक्की आटा 5 किलो', price: 240, tag: 'Bestseller' },
      { name: 'Toor Dal 1 kg', hi: 'तूर दाल 1 किलो', price: 160 },
      { name: 'Fresh Veg Basket', hi: 'ताज़ी सब्ज़ी टोकरी', price: 199, tag: 'New' },
      { name: 'Mustard Oil 1 L', hi: 'सरसों का तेल 1 लीटर', price: 185 },
    ],
    ideas: ['Send your monthly ration list on WhatsApp', 'Fresh vegetables just arrived', 'Free home delivery above ₹500', 'Festival dry-fruit hampers', 'Price drop of the week', "New kids' snack corner", 'Sunday order-ahead reminder'],
    segments: [402, 120, 76, 98], orders: [56, 61, 49, 52, 58, 70, 81],
  },
  clothing: {
    category: 'clothing', name: 'Kalamkari Threads', owner: 'Meera Joshi', city: 'Jaipur, RJ', phone: '9414066218', peak: '7–10 PM', peakTime: '19:30',
    about: 'Hand block-printed kurtis, dupattas and handloom sarees from Bagru artisans.',
    products: [
      { name: 'Block-print Cotton Kurti', hi: 'ब्लॉक प्रिंट कॉटन कुर्ती', price: 899, tag: 'Bestseller' },
      { name: 'Bagru Dupatta', hi: 'बगरू दुपट्टा', price: 549 },
      { name: 'Handloom Saree', hi: 'हैंडलूम साड़ी', price: 2499, tag: 'New' },
      { name: 'Kids Kurta Set', hi: 'बच्चों का कुर्ता सेट', price: 699 },
    ],
    ideas: ['New block-print arrivals', 'Styling tip: 3 ways to drape a dupatta', 'Artisan story from Bagru', 'Wedding season saree edit', 'Customer try-on photos', 'Weekend bundle: kurti + dupatta', 'How to care for handloom'],
    segments: [94, 168, 142, 61], orders: [12, 9, 14, 16, 21, 34, 29],
  },
}

export type PageKey = 'profile' | 'generator' | 'planner' | 'segments' | 'offers' | 'analytics' | 'improve'

export const PAGES: { key: PageKey; label: string; title: string; desc: string }[] = [
  { key: 'profile', label: 'Profile & products', title: 'Your shop', desc: 'Tell MarketMate about your shop once. Every post, plan and offer is written from this.' },
  { key: 'generator', label: 'Write a post', title: 'AI content writer', desc: 'Pick a product, a tone and a language. Get a ready-to-send WhatsApp, Instagram or SMS message.' },
  { key: 'planner', label: '7-day planner', title: 'Plan your week', desc: 'One idea a day keeps customers remembering you. Fill gaps with AI ideas, then tick each day as ready.' },
  { key: 'segments', label: 'Customers', title: 'Your customer groups', desc: "See who comes daily, who comes on weekends, and who you haven't seen in a while." },
  { key: 'offers', label: 'Offers', title: 'Offers & coupons', desc: 'Create simple discounts for a group of customers and switch them on or off any time.' },
  { key: 'analytics', label: 'Analytics', title: 'Results', desc: 'Record your daily orders and see how reach, replies and sales are moving.' },
  { key: 'improve', label: 'Improve', title: 'Three ways to grow this week', desc: 'Suggestions worked out from your plan, offers, customers and orders. Apply one with a single tap.' },
]

export const CHANNELS = ['WhatsApp', 'Instagram', 'SMS', 'Shop board']

export const uid = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function expandOrders(week: number[]) {
  return Array.from({ length: 30 }, (_, i) => {
    if (i >= 23) return week[i - 23]
    return Math.round(week[i % 7] * (0.72 + ((i * 37) % 30) / 100))
  })
}

export function seedAccount(theme: ThemeKey): Account {
  const t = TEMPLATES[theme]
  const products = t.products.map((p, i) => ({ ...p, id: `${theme}-p${i}` }))

  return {
    phone: t.phone,
    profile: {
      name: t.name,
      owner: t.owner,
      city: t.city,
      whatsapp: t.phone,
      peak: t.peak,
      peakTime: t.peakTime,
      about: t.about,
      category: t.category,
      customType: '',
      theme,
    },
    products,
    plan: t.ideas.map((idea, i) => ({
      idea: i < 3 ? idea : '',
      channel: CHANNELS[i % 3],
      time: i === 1 ? '14:00' : t.peakTime,
      done: i < 2,
    })),
    offers: [
      {
        id: `${theme}-o1`,
        title: `${products[0].name} happy hour`,
        type: 'percent',
        value: 10,
        segment: SEGMENTS[0].name,
        until: '2026-12-20',
        code: 'HAPPY10',
        active: true,
      },
      {
        id: `${theme}-o2`,
        title: 'Weekend family pack',
        type: 'flat',
        value: 50,
        segment: SEGMENTS[1].name,
        until: '2026-12-31',
        code: 'WEEKEND50',
        active: false,
      },
    ],
    applied: [false, false, false],
    segments: [...t.segments],
    customers: [],
    orders: expandOrders(t.orders),
  }
}

export type SignupDetails = {
  owner: string
  name: string
  city: string
  category: string
  customType: string
  theme: ThemeKey
}

export function createAccount(phone: string, d: SignupDetails): Account {
  const t = TEMPLATES[d.theme]

  return {
    phone,
    profile: {
      name: d.name,
      owner: d.owner,
      city: d.city,
      whatsapp: phone,
      peak: t.peak,
      peakTime: t.peakTime,
      about: '',
      category: d.category,
      customType: d.customType,
      theme: d.theme,
    },
    products: t.products.slice(0, 2).map((p) => ({
      ...p,
      id: uid('p'),
      tag: 'Sample',
    })),
    plan: Array.from({ length: 7 }, (_, i) => ({
      idea: '',
      channel: CHANNELS[i % 3],
      time: t.peakTime,
      done: false,
    })),
    offers: [],
    applied: [false, false, false],
    segments: [0, 0, 0, 0],
    customers: [],
    orders: Array(30).fill(0),
  }
}

export const DEMO_ACCOUNTS = THEMES.map((t) => ({
  theme: t.key,
  phone: TEMPLATES[t.key].phone,
  name: TEMPLATES[t.key].name,
}))

export const formatPhone = (digits: string) =>
  digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits

export const cleanPhone = (raw: string) =>
  raw.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '')
