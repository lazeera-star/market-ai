'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Offer, ShopState } from '@/lib/data'
import { useStudio } from '@/components/studio-provider'

function suggestions(shop: ShopState) {
  const b = shop.biz
  const p0 = b.products[0]
  const p1 = b.products[Math.min(2, b.products.length - 1)]
  return [
    {
      impact: 'High impact',
      title: `Post during your rush hours: ${b.peak}`,
      why: 'Most of your recent posts went out between 1 and 3 PM, when replies were about 3 times lower.',
      action: 'Move all posts to rush hour',
      done: 'Planner times updated',
      link: { href: '/studio/planner', label: 'View planner' },
    },
    {
      impact: 'Medium impact',
      title: `Sell ${p0.name} and ${p1.name} as a combo`,
      why: 'About 4 in 10 customers who buy one also ask for the other. A small combo discount nudges the rest.',
      action: 'Create combo offer',
      done: 'Combo offer created',
      link: { href: '/studio/offers', label: 'View offers' },
    },
    {
      impact: 'High impact',
      title: `Win back ${b.segments[3]} customers you haven't seen in 30 days`,
      why: 'A personal WhatsApp message with a deadline usually brings back about 1 in 5 quiet customers.',
      action: 'Write win-back message',
      done: 'Message drafted',
      link: { href: '/studio/generator', label: 'Open message' },
    },
  ]
}

export function ImprovePanel() {
  const { shop, updateShop, setGen, announce } = useStudio()
  const router = useRouter()
  const items = suggestions(shop)

  function apply(i: number) {
    updateShop((s) => {
      const applied = s.applied.map((a, j) => (j === i ? true : a))
      if (i === 0) return { ...s, applied, plan: s.plan.map((d) => ({ ...d, time: s.biz.peakTime })) }
      if (i === 1) {
        const p0 = s.biz.products[0]
        const p1 = s.biz.products[Math.min(2, s.biz.products.length - 1)]
        const combo: Offer = {
          id: `combo${Date.now()}`,
          title: `${p0.name} + ${p1.name} combo`,
          type: 'flat',
          value: Math.max(5, Math.round((p0.price + p1.price) * 0.1)),
          segment: 'All customers',
          until: '2026-12-31',
          code: 'COMBO',
          active: true,
        }
        return { ...s, applied, offers: [combo, ...s.offers] }
      }
      return { ...s, applied }
    })
    if (i === 2) {
      setGen({ audience: 3, tone: 'urgent', variant: 0 })
      router.push('/studio/generator')
      return
    }
    announce(items[i].done)
  }

  return (
    <section className="page-enter flex flex-col gap-4" aria-label="Improve suggestions">
      <ol className="grid gap-4 lg:grid-cols-3">
        {items.map((s, i) => {
          const applied = shop.applied[i]
          return (
            <li key={s.action} className={`card flex flex-col gap-4 p-5 md:p-6 ${applied ? 'patterned' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={`tag ${s.impact.startsWith('High') ? '' : 'tag-soft'}`}>{s.impact}</span>
                <span className="text-sm font-semibold text-muted">Suggestion {i + 1} of 3</span>
              </div>
              <h2 className="display text-2xl leading-snug text-balance">{s.title}</h2>
              <p className="leading-relaxed text-muted">{s.why}</p>
              <div className="mt-auto flex flex-wrap items-center gap-2">
                {applied ? (
                  <>
                    <p className="font-bold text-primary" role="status">{s.done}</p>
                    <Link href={s.link.href} className="btn btn-ghost">{s.link.label}</Link>
                  </>
                ) : (
                  <button type="button" className="btn btn-primary" onClick={() => apply(i)}>{s.action}</button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
