
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { SEGMENTS } from '@/lib/data'
import { inr } from '@/lib/format'
import { useAccount, useStudio } from '@/components/studio-provider'

export function SegmentsPanel() {
  const account = useAccount()
  const { setGen } = useStudio()
  const router = useRouter()

  const [selected, setSelected] = useState(0)

  const segs = account.segments
  const total = segs.reduce((a, b) => a + b, 0)
  const profile = account.profile
  const products = account.products

  let acc = 0

  const stops = segs.map((v, i) => {
    const from = acc
    acc += total > 0 ? (v / total) * 100 : 0
    return `${SEGMENTS[i].color} ${from}% ${acc}%`
  })

  const s = SEGMENTS[selected]

  const favouriteProduct =
    products.length > 0
      ? products[selected % products.length].name
      : 'No products added yet'

  const details = [
    { label: 'Who they are', value: s.desc },
    { label: 'What works best', value: s.works },
    { label: 'Best time to message', value: profile.peak },
    { label: 'Favourite product', value: favouriteProduct },
  ]

  function writeForGroup() {
    setGen({
      audience: selected,
      tone: s.tone,
      variant: 0,
    })

    router.push('/studio/generator')
  }

  return (
    <section
      className="page-enter grid gap-6 xl:grid-cols-2"
      aria-label="Customer segments"
    >
      <div className="card flex flex-col gap-6 p-5 md:p-6">
        <h2 className="display text-2xl">Who buys from you</h2>

        <div className="flex flex-col items-center gap-6 sm:flex-row">
          <div
            className="relative aspect-square w-56 flex-none rounded-full"
            style={{
              background:
                total > 0
                  ? `conic-gradient(${stops.join(', ')})`
                  : 'var(--color-soft)',
            }}
            role="img"
            aria-label={
              'Customer groups: ' +
              SEGMENTS.map((g, i) => `${g.name} ${segs[i] ?? 0}`).join(', ')
            }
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
                    i === selected
                      ? 'border-ink bg-soft'
                      : 'border-line bg-surface'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="h-4 w-4 flex-none rounded-full border-2 border-line"
                      style={{ background: g.color }}
                      aria-hidden="true"
                    />
                    <span className="font-semibold">{g.name}</span>
                  </span>

                  <span className="font-bold">
                    {segs[i] ?? 0}{' '}
                    <span className="font-normal text-muted">
                      · {total > 0
                        ? Math.round(((segs[i] ?? 0) / total) * 100)
                        : 0}%
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card flex flex-col gap-4 p-5 md:p-6" aria-live="polite">
        <span className="tag self-start">
          {segs[selected] ?? 0} customers
        </span>

        <h2 className="display text-3xl">{s.name}</h2>

        <dl className="grid gap-4 sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label} className="rounded-theme bg-soft p-4">
              <dt className="text-sm font-semibold text-muted">
                {d.label}
              </dt>
              <dd className="mt-1 text-lg font-semibold">{d.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={writeForGroup}
          >
            Write a message for this group
          </button>

          <Link className="btn btn-ghost" href="/studio/offers">
            Give them an offer
          </Link>
        </div>
      </div>
    </section>
  )
}
