
'use client'

import { useRef, useState } from 'react'
import { inr } from '@/lib/format'
import { useAccount, useStudio } from '@/components/studio-provider'

export function ProductsPanel() {
  const account = useAccount()
  const { update, announce, gen, setGen } = useStudio()

  const items = account.products

  const nameRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [price, setPrice] = useState('')
  const [hi, setHi] = useState('')
  const [error, setError] = useState('')

  function remove(index: number) {
    if (items.length <= 1) {
      announce('Keep at least one product.')
      return
    }

    const removed = items[index]

    update((a) => ({
      ...a,
      products: a.products.filter((_, i) => i !== index),
    }))

    if (gen.product === index) {
      setGen({ product: 0 })
    } else if (gen.product > index) {
      setGen({ product: gen.product - 1 })
    }

    announce(`${removed.name} removed`)
    nameRef.current?.focus()
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const trimmed = name.trim()
    const value = Number(price.replace(/[^\d.]/g, ''))

    const err = !trimmed
      ? 'Enter a product name.'
      : !Number.isFinite(value) || value <= 0
        ? 'Enter a price greater than ₹0.'
        : ''

    setError(err)

    if (err) return

    const newProduct = {
      id: `product-${Date.now()}`,
      name: trimmed,
      hi: hi.trim() || trimmed,
      price: Math.round(value),
      tag: 'New',
    }

    update((a) => ({
      ...a,
      products: [...a.products, newProduct],
    }))

    setName('')
    setPrice('')
    setHi('')
    setError('')

    announce(`${trimmed} added`)
    nameRef.current?.focus()
  }

  return (
    <div className="card flex flex-col gap-5 p-5 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="display text-2xl">Products</h2>

        <span className="tag tag-soft">
          {items.length} item{items.length === 1 ? '' : 's'}
        </span>
      </div>

      <ul className="flex flex-col gap-3">
        {items.map((p, i) => (
          <li
            key={p.id || `${p.name}-${i}`}
            className="flex items-center justify-between gap-3 rounded-theme bg-soft p-3"
          >
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                {p.name}
                {p.tag && <span className="tag">{p.tag}</span>}
              </p>

              <p className="text-sm text-muted" lang="hi">
                {p.hi}
              </p>
            </div>

            <div className="flex flex-none items-center gap-3">
              <span className="display text-xl">
                ₹{inr(p.price)}
              </span>

              <button
                type="button"
                className="btn btn-ghost px-3"
                onClick={() => remove(i)}
                aria-label={`Remove ${p.name}`}
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-theme border-2 border-dashed border-line p-4"
        noValidate
      >
        <h3 className="font-bold">Add a product</h3>

        <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
          <div>
            <label htmlFor="prName" className="label">
              Product name
            </label>

            <input
              ref={nameRef}
              id="prName"
              className="input"
              placeholder="e.g. Elaichi Chai"
              aria-describedby="prError"
              aria-invalid={error === 'Enter a product name.'}
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setError('')
              }}
            />
          </div>

          <div>
            <label htmlFor="prPrice" className="label">
              Price (₹)
            </label>

            <input
              id="prPrice"
              className="input"
              inputMode="decimal"
              placeholder="20"
              value={price}
              onChange={(e) => {
                setPrice(e.target.value)
                setError('')
              }}
            />
          </div>
        </div>

        <div>
          <label htmlFor="prHi" className="label">
            Name in Hindi{' '}
            <span className="font-normal text-muted">(optional)</span>
          </label>

          <input
            id="prHi"
            className="input"
            lang="hi"
            placeholder="इलायची चाय"
            value={hi}
            onChange={(e) => setHi(e.target.value)}
          />
        </div>

        <p id="prError" className="error" role="alert" hidden={!error}>
          {error}
        </p>

        <button className="btn btn-accent self-start" type="submit">
          Add product
        </button>
      </form>
    </div>
  )
}
