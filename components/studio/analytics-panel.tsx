
'use client'

import { useEffect, useState } from 'react'
import { TODAY, addDays, dayMonth, inr, weekdayShort } from '@/lib/format'
import { useAccount } from '@/components/studio-provider'

type Range = 7 | 30

export function AnalyticsPanel() {
  const account = useAccount()
  const [range, setRange] = useState<Range>(7)
  const [grown, setGrown] = useState(false)

  useEffect(() => {
    const id = requestAnimationFrame(() => setGrown(true))
    return () => cancelAnimationFrame(id)
  }, [])

  const base = account.orders

  const data =
    range === 7
      ? base.slice(-7).map((v, i) => ({
          v,
          label: weekdayShort(addDays(TODAY, i - 6)),
        }))
      : base.slice(-30).map((v, i) => ({
          v,
          label: dayMonth(addDays(TODAY, i - 29)),
        }))

  const max = Math.max(1, ...data.map((d) => d.v))
  const orders = data.reduce((a, d) => a + d.v, 0)
  const period = range === 7 ? 'last week' : 'last month'

  const kpis = [
    {
      label: 'People reached',
      value: inr(orders * 23),
      delta: `${range === 7 ? '+14%' : '+9%'} vs ${period}`,
    },
    {
      label: 'WhatsApp replies',
      value: inr(Math.round(orders * 2.4)),
      delta: `${range === 7 ? '+21%' : '+12%'} vs ${period}`,
    },
    {
      label: 'Orders from campaigns',
      value: inr(orders),
      delta: `${range === 7 ? '+8%' : '+6%'} vs ${period}`,
    },
  ]

  const business = account.profile
  const products = account.products

  const posts = [
    {
      t: `${products[0]?.name ?? business.name} morning post`,
      ch: 'WhatsApp',
      r: Math.round(orders * 0.9),
    },
    {
      t: account.plan[5]?.idea || 'Weekly campaign post',
      ch: 'Instagram',
      r: Math.round(orders * 0.6),
    },
    {
      t: `${products[2]?.name ?? products[0]?.name ?? business.name} — limited-time offer`,
      ch: 'SMS',
      r: Math.round(orders * 0.35),
    },
  ]

  return (
    <section className="page-enter flex flex-col gap-6" aria-label="Analytics">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-2xl">How your posts are doing</h2>

        <fieldset className="flex gap-2">
          <legend className="sr-only">Date range</legend>
          {([7, 30] as Range[]).map((r) => (
            <label key={r} className="pill">
              <input
                type="radio"
                name="range"
                value={r}
                className="sr-only"
                checked={range === r}
                onChange={() => setRange(r)}
              />
              <span>Last {r} days</span>
            </label>
          ))}
        </fieldset>
      </div>

      <ul className="grid gap-4 md:grid-cols-3">
        {kpis.map((k, i) => (
          <li
            key={k.label}
            className={`card flex flex-col gap-1 p-5 ${i === 2 ? 'patterned' : ''}`}
          >
            <p className="font-semibold text-muted">{k.label}</p>
            <p className="display text-4xl">{k.value}</p>
            <p className="text-sm font-semibold text-primary">{k.delta}</p>
          </li>
        ))}
      </ul>

      <div className="card flex flex-col gap-4 p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-bold">Orders from campaigns, per day</h3>
          <p className="flex items-center gap-2 text-sm text-muted">
            <span
              className="inline-block h-3 w-3 rounded-sm bg-accent"
              aria-hidden="true"
            />
            Best day
          </p>
        </div>

        <div className="flex h-60 items-end gap-1 sm:gap-2" aria-hidden="true">
          {data.map((d, i) => (
            <div
              key={i}
              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
            >
              {(range === 7 || d.v === max) && (
                <span className="text-xs font-bold sm:text-sm">{d.v}</span>
              )}
              <div
                className={`bar w-full ${d.v === max ? 'is-peak' : ''}`}
                style={{
                  height: grown ? `${(d.v / max) * 88}%` : '0%',
                }}
              />
            </div>
          ))}
        </div>

        <div className="flex gap-1 text-xs text-muted sm:gap-2" aria-hidden="true">
          {data.map((d, i) => (
            <span key={i} className="flex-1 truncate text-center">
              {range === 7 || i % 5 === 4 ? d.label : ''}
            </span>
          ))}
        </div>

        <table className="sr-only">
          <caption>Orders from campaigns per day</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              <th scope="col">Orders</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => (
              <tr key={i}>
                <td>{d.label}</td>
                <td>{d.v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="card flex flex-col gap-3 p-5 md:p-6">
        <h3 className="text-lg font-bold">Top posts</h3>
        <ol className="flex flex-col divide-y-2 divide-line">
          {posts.map((p) => (
            <li
              key={p.t}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div>
                <p className="font-semibold">{p.t}</p>
                <p className="text-sm text-muted">{p.ch}</p>
              </div>
              <p className="font-bold">{p.r} replies</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
