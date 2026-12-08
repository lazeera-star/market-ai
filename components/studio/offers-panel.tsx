
'use client'

import { useState } from 'react'
import { SEGMENTS, type Offer } from '@/lib/data'
import { TODAY_ISO, dayMonth, inr, parseISODate } from '@/lib/format'
import { useAccount, useStudio } from '@/components/studio-provider'

const EMPTY_FORM = {
  title: '',
  type: 'percent' as Offer['type'],
  value: '',
  segment: 'All customers',
  until: '2026-12-31',
  code: '',
}

export function OffersPanel() {
  const account = useAccount()
  const { update, announce } = useStudio()

  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  function toggle(id: string, active: boolean) {
    const offer = account.offers.find((o) => o.id === id)

    update((a) => ({
      ...a,
      offers: a.offers.map((o) =>
        o.id === id ? { ...o, active } : o
      ),
    }))

    if (offer) {
      announce(`${offer.title} ${active ? 'activated' : 'paused'}`)
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const title = form.title.trim()
    const value = Number(form.value)
    const code = form.code.trim().toUpperCase()

    let err = ''

    if (!title) {
      err = 'Give the offer a name.'
    } else if (!Number.isInteger(value) || value <= 0) {
      err = 'Enter a whole-number discount above 0.'
    } else if (form.type === 'percent' && value > 90) {
      err = 'Percent discounts can be at most 90%.'
    } else if (!/^[A-Z0-9]{3,12}$/.test(code)) {
      err = 'Coupon code needs 3–12 letters or numbers.'
    }

    setError(err)

    if (err) return

    const offer: Offer = {
      id: `o${Date.now()}`,
      title,
      type: form.type,
      value,
      segment: form.segment,
      until: form.until || TODAY_ISO,
      code,
      active: true,
    }

    update((a) => ({
      ...a,
      offers: [offer, ...a.offers],
    }))

    setForm(EMPTY_FORM)
    announce(`Offer ${title} created`)
  }

  const set =
    (key: keyof typeof EMPTY_FORM) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      setError('')
    }

  return (
    <section
      className="page-enter grid gap-6 xl:grid-cols-[1.4fr_1fr]"
      aria-label="Offers"
    >
      <div className="flex flex-col gap-4">
        <h2 className="display text-2xl">Your offers</h2>

        <ul className="grid gap-4 md:grid-cols-2">
          {account.offers.map((o) => (
            <li
              key={o.id}
              className={`ticket card flex flex-col gap-4 p-5 ${
                o.active ? '' : 'opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <h3 className="text-lg font-bold">{o.title}</h3>
                  <p className="text-sm text-muted">For {o.segment}</p>
                </div>

                <span className="display flex-none rounded-theme bg-primary px-3 py-1 text-2xl text-primary-ink">
                  {o.type === 'percent'
                    ? `${o.value}%`
                    : `₹${inr(o.value)}`}
                  <span className="sr-only"> off</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 border-t-2 border-dashed border-line pt-4">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-muted uppercase">
                    Code
                  </p>
                  <p className="font-mono text-lg font-bold">{o.code}</p>
                </div>

                <p className="text-sm text-muted">
                  Till {dayMonth(parseISODate(o.until))}
                </p>
              </div>

              <label className="switch">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={o.active}
                  onChange={(e) => toggle(o.id, e.target.checked)}
                />
                <span className="track" aria-hidden="true" />
                {o.active ? 'Active' : 'Paused'}
                <span className="sr-only"> — {o.title}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <form
        onSubmit={handleSubmit}
        className="card flex flex-col gap-4 self-start p-5 md:p-6"
        noValidate
      >
        <h2 className="display text-2xl">Create an offer</h2>

        <div>
          <label htmlFor="ofTitle" className="label">Offer name</label>
          <input
            id="ofTitle"
            className="input"
            placeholder="e.g. Evening combo"
            value={form.title}
            onChange={set('title')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="ofType" className="label">Discount type</label>
            <select
              id="ofType"
              className="input"
              value={form.type}
              onChange={set('type')}
            >
              <option value="percent">Percent off</option>
              <option value="flat">Flat ₹ off</option>
            </select>
          </div>

          <div>
            <label htmlFor="ofValue" className="label">Discount value</label>
            <input
              id="ofValue"
              className="input"
              inputMode="numeric"
              placeholder="10"
              value={form.value}
              onChange={set('value')}
            />
          </div>

          <div>
            <label htmlFor="ofSegment" className="label">For customers</label>
            <select
              id="ofSegment"
              className="input"
              value={form.segment}
              onChange={set('segment')}
            >
              {['All customers', ...SEGMENTS.map((s) => s.name)].map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ofUntil" className="label">Valid until</label>
            <input
              id="ofUntil"
              type="date"
              className="input"
              min={TODAY_ISO}
              value={form.until}
              onChange={set('until')}
            />
          </div>
        </div>

        <div>
          <label htmlFor="ofCode" className="label">Coupon code</label>
          <input
            id="ofCode"
            className="input uppercase"
            placeholder="CHAI10"
            maxLength={12}
            aria-describedby="ofHint ofError"
            value={form.code}
            onChange={set('code')}
          />
          <p id="ofHint" className="hint">
            Letters and numbers only, up to 12.
          </p>
        </div>

        <p id="ofError" className="error" role="alert" hidden={!error}>
          {error}
        </p>

        <button className="btn btn-primary self-start" type="submit">
          Create offer
        </button>
      </form>
    </section>
  )
}
