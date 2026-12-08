import type { Profile, Lang, Occasion, Platform, Product, Tone } from './data'
import { inr } from './format'

export type GenSettings = {
  lang: Lang
  tone: Tone
  occasion: Occasion
  platform: Platform
  product: number
  audience: 'all' | number
  variant: number
  nonce: number
}

export const DEFAULT_GEN: GenSettings = {
  lang: 'en', tone: 'friendly', occasion: 'none', platform: 'whatsapp', product: 0, audience: 'all', variant: 0, nonce: 0,
}

export const PLATFORM_LABEL: Record<Platform, string> = { whatsapp: 'WhatsApp', instagram: 'Instagram', sms: 'SMS' }

const OCC: Record<Lang, Record<Occasion, string>> = {
  en: { none: 'the season', diwali: 'Diwali', weekend: 'the weekend', monsoon: 'the monsoon' },
  hi: { none: 'त्योहार', diwali: 'दीवाली', weekend: 'वीकेंड', monsoon: 'बारिश के मौसम' },
}

type Template = (shop: string, p: Product, price: string, occasion: string) => string

const TEMPLATES: Record<Lang, Record<Tone, Template[]>> = {
  en: {
    friendly: [
      (s, p, pr) => `Namaste from ${s}! Our ${p.name} is fresh and ready today at just ₹${pr}. Drop by, or reply to this message and we will keep one aside for you.`,
      (s, p, pr) => `Good to see you again! ${p.name} at ${s} — ₹${pr}, made just the way you like it. Reply "ORDER" and it will be ready when you arrive.`,
    ],
    festive: [
      (s, p, pr, o) => `Celebrate ${o} with ${s}! ${p.name} at only ₹${pr} — share it with family and friends. Order on WhatsApp today.`,
      (s, p, pr, o) => `Make ${o} sweeter with ${s}. Our ${p.name} at ₹${pr} is perfect for guests. Pre-order now and skip the queue.`,
    ],
    urgent: [
      (s, p, pr) => `Today only: ${p.name} at ₹${pr} while stock lasts at ${s}. Reply YES to reserve yours before we sell out.`,
      (s, p, pr) => `Last few left! ${p.name} (₹${pr}) at ${s}, only until 8 PM tonight. Reply YES and we will hold one for you.`,
    ],
  },
  hi: {
    friendly: [
      (s, p, pr) => `${s} की ओर से नमस्ते! आज हमारी ताज़ा ${p.hi} सिर्फ़ ₹${pr} में। आइए, या इस मैसेज का जवाब दीजिए — हम आपके लिए अलग रख देंगे।`,
      (s, p, pr) => `फिर से स्वागत है! ${s} की ${p.hi} — ₹${pr}, बिल्कुल आपकी पसंद जैसी। "ORDER" लिखकर भेजें, आपके आने तक तैयार मिलेगी।`,
    ],
    festive: [
      (s, p, pr, o) => `${o} की ख़ुशियाँ ${s} के साथ! ${p.hi} सिर्फ़ ₹${pr} में। परिवार और दोस्तों के साथ बाँटिए — आज ही WhatsApp पर ऑर्डर करें।`,
      (s, p, pr, o) => `इस ${o} को और ख़ास बनाइए। ${s} की ${p.hi} ₹${pr} में — मेहमानों के लिए बढ़िया। लाइन से बचने के लिए अभी प्री-ऑर्डर करें।`,
    ],
    urgent: [
      (s, p, pr) => `सिर्फ़ आज! ${s} पर ${p.hi} ₹${pr} में, स्टॉक रहने तक। अपना ऑर्डर पक्का करने के लिए YES लिखें।`,
      (s, p, pr) => `बस कुछ ही बचे हैं! ${p.hi} (₹${pr}) — ${s} पर आज रात 8 बजे तक। YES लिखिए, हम आपके लिए रख देंगे।`,
    ],
  },
}

export function composeText(biz: Pick<Profile, 'name' | 'city'>, products: Product[], gen: GenSettings) {
  const p = products[gen.product] ?? products[0]
  if (!p) return ''
  const pr = inr(p.price)
  const city = biz.city.split(',')[0] || 'Local'
  const { lang, platform } = gen

  if (platform === 'sms') {
    return lang === 'hi'
      ? `${biz.name}: ${p.hi} ₹${pr} आज। ऑर्डर के लिए YES लिखें।`
      : `${biz.name}: ${p.name} Rs ${pr} today. Reply YES to order. - ${city}`
  }

  const list = TEMPLATES[lang][gen.tone]
  let text = list[gen.variant % list.length](biz.name, p, pr, OCC[lang][gen.occasion])
  if (platform === 'instagram') {
    const tag = (s: string) => '#' + s.replace(/[^A-Za-z0-9]/g, '')
    text += `\n\n${tag(biz.name)} ${tag(p.name)} #${city.replace(/\s/g, '')} #ShopLocal${lang === 'hi' ? ' #लोकल_खरीदें' : ''}`
  }
  return text
}
