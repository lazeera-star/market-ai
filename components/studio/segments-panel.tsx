'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { SEGMENTS } from '@/lib/data'
import { inr } from '@/lib/format'
import { useStudio } from '@/components/studio-provider'

export function SegmentsPanel() {
  const { shop, setGen } = useStudio()
  const router = useRouter()
  const [selected, setSelected] = useState(0)
  const segs = shop.biz.segments
  const total = segs.reduce((a, b) => a + b, 0)

  let acc = 0
  const stops = segs.map((v, i) => {
    const from = acc
    acc += (v / total) * 100
    return `${SEGMENTS[i].color} ${from}% ${acc}%`
  })

  const s = SEGMENTS[selected]
  const details = [
    { label: 'Who they are', value: s.desc },
    { label: 'What works best', value: s.works },
    { label: 'Best time to message', value: shop.biz.peak },
    { label: 'Favourite product', value: shop.biz.products[selected % shop.biz.products.length].name },
  ]

  function writeForGroup() {
    setGen({ audience: selected, tone: s.tone, variant: 0 })
    router.push('/studio/generator')
  }

  return (
    <section className="page-enter grid gap-6 xl:grid-cols-2" aria-label="Customer segments">
      <div className="card flex flex-col gap-6 p-5 md:p-6">
        <h2 className="display text-2xl">Who buys from you</h2>
        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div
            className="relative aspect-square w-56 flex-none rounded-full"
            style={{ background: `conic-gradient(${stops.join(', ')})` }}
            role="img"
            aria-label={'Customer groups: ' + SEGMENTS.map((g, i) => `${g.name} ${segs[i]}`).join(', ')}
          >
            <div className="absolute inset-[22%] flex flex-col items-center justify-center rounded-full bg-surface text-center">
              <span className="display text-3xl">{inr(total)}</span>
              <span className="text-sm text-muted">customers</span>
            </div>
          </div>
          <ul className="flex w-full flex-col gap-2">
            {SEGMENTS.map((g, i) => (
              <li key={g.name}>
                <button
                  type="button"
                  onClick={() => setSelected(i)}
                  aria-pressed={i === selected}
                  className={`flex w-full items-center justify-between gap-3 rounded-theme border-2 p-3 text-left ${
                    i === selected ? 'border-ink bg-soft' : 'border-line bg-surface'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="h-4 w-4 flex-none rounded-full border-2 border-line" style={{ background: g.color }} aria-hidden="true" />
                    <span className="font-semibold">{g.name}</span>
                  </span>
                  <span className="font-bold">
                    {segs[i]} <span className="font-normal text-muted">· {Math.round((segs[i] / total) * 100)}%</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card flex flex-col gap-4 p-5 md:p-6" aria-live="polite">
        <span className="tag self-start">{segs[selected]} customers</span>
        <h2 className="display text-3xl">{s.name}</h2>
        <dl className="grid gap-4 sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label} className="rounded-theme bg-soft p-4">
              <dt className="text-sm font-semibold text-muted">{d.label}</dt>
              <dd className="mt-1 text-lg font-semibold">{d.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={writeForGroup}>Write a message for this group</button>
          <Link className="btn btn-ghost" href="/studio/offers">Give them an offer</Link>
        </div>
      </div>
    </section>
  )
}
