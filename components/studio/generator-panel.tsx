
'use client'

import { useEffect, useRef, useState } from 'react'
import { SEGMENTS, type Lang, type Occasion, type Platform, type Tone } from '@/lib/data'
import { PLATFORM_LABEL, composeText } from '@/lib/compose'
import { TODAY, addDays, inr, weekdayLong } from '@/lib/format'
import { useAccount, useStudio } from '@/components/studio-provider'

export function GeneratorPanel() {
  const account = useAccount()
  const { gen, setGen, update } = useStudio()

  const biz = account.profile
  const products = account.products
  const text = composeText(biz, products, gen)

  const outputRef = useRef<HTMLParagraphElement>(null)
  const [writing, setWriting] = useState(true)
  const [status, setStatus] = useState('')

  useEffect(() => {
    setWriting(true)
    const t = setTimeout(() => setWriting(false), 550)
    return () => clearTimeout(t)
  }, [gen.nonce, text])

  const total = account.segments.reduce((a, b) => a + b, 0)

  const audienceLabel =
    gen.audience === 'all'
      ? `All customers (${total})`
      : `${SEGMENTS[gen.audience].name} (${account.segments[gen.audience] ?? 0})`

  const len = [...text].length

  function change(patch: Parameters<typeof setGen>[0]) {
    setGen(patch)
    setStatus('')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied. Paste it into WhatsApp or Instagram.')
    } catch {
      if (outputRef.current) {
        const range = document.createRange()
        range.selectNodeContents(outputRef.current)
        const sel = getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
      }
      setStatus('Text selected — press Ctrl+C to copy.')
    }
  }

  function addToPlan() {
    const i = account.plan.findIndex((d) => !d.idea)

    if (i === -1) {
      setStatus('Every day this week already has a post.')
      return
    }

    const idea = text.split('\n')[0].slice(0, 90) + '…'

    update((a) => ({
      ...a,
      plan: a.plan.map((d, j) =>
        j === i
          ? { ...d, idea, channel: PLATFORM_LABEL[gen.platform] }
          : d
      ),
    }))

    setStatus(`Added to ${weekdayLong(addDays(TODAY, i + 1))}.`)
  }

  return (
    <section
      className="page-enter grid gap-6 xl:grid-cols-[1fr_1.1fr]"
      aria-label="AI content generator"
    >
      <form
        className="card flex flex-col gap-5 p-5 md:p-6"
        onSubmit={(e) => {
          e.preventDefault()
          change({ variant: 0 })
        }}
      >
        <h2 className="display text-2xl">What should we write?</h2>

        <fieldset>
          <legend className="label">Language</legend>
          <div className="flex gap-2">
            {(['en', 'hi'] as Lang[]).map((l) => (
              <label key={l} className="pill">
                <input
                  type="radio"
                  name="lang"
                  value={l}
                  className="sr-only"
                  checked={gen.lang === l}
                  onChange={() => change({ lang: l })}
                />
                <span lang={l}>{l === 'en' ? 'English' : 'हिंदी'}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="genProduct" className="label">Product</label>
            <select
              id="genProduct"
              className="input"
              value={products.length ? Math.min(gen.product, products.length - 1) : 0}
              onChange={(e) => change({ product: Number(e.target.value) })}
              disabled={products.length === 0}
            >
              {products.map((p, i) => (
                <option key={`${p.name}-${i}`} value={i}>
                  {p.name} — ₹{inr(p.price)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="genAudience" className="label">Send to</label>
            <select
              id="genAudience"
              className="input"
              value={String(gen.audience)}
              onChange={(e) =>
                change({
                  audience: e.target.value === 'all' ? 'all' : Number(e.target.value),
                })
              }
            >
              <option value="all">All customers ({total})</option>
              {SEGMENTS.map((s, i) => (
                <option key={s.name} value={i}>
                  {s.name} ({account.segments[i] ?? 0})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="genTone" className="label">Tone</label>
            <select
              id="genTone"
              className="input"
              value={gen.tone}
              onChange={(e) => change({ tone: e.target.value as Tone })}
            >
              <option value="friendly">Friendly</option>
              <option value="festive">Festive</option>
              <option value="urgent">Limited-time</option>
            </select>
          </div>

          <div>
            <label htmlFor="genOccasion" className="label">Occasion</label>
            <select
              id="genOccasion"
              className="input"
              value={gen.occasion}
              onChange={(e) => change({ occasion: e.target.value as Occasion })}
            >
              <option value="none">No special occasion</option>
              <option value="diwali">Diwali</option>
              <option value="weekend">Weekend</option>
              <option value="monsoon">Monsoon</option>
            </select>
          </div>
        </div>

        <fieldset>
          <legend className="label">Where will you post it?</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(PLATFORM_LABEL) as Platform[]).map((p) => (
              <label key={p} className="pill">
                <input
                  type="radio"
                  name="platform"
                  value={p}
                  className="sr-only"
                  checked={gen.platform === p}
                  onChange={() => change({ platform: p })}
                />
                <span>{PLATFORM_LABEL[p]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <button className="btn btn-primary self-start text-lg" type="submit">
          Write my post
        </button>
      </form>

      <div className="card flex flex-col gap-4 p-5 md:p-6" aria-labelledby="previewTitle">
        <div className="flex items-center justify-between gap-3">
          <h2 id="previewTitle" className="display text-2xl">Preview</h2>
          <span className="tag tag-soft">{PLATFORM_LABEL[gen.platform]}</span>
        </div>

        <div className="flex items-center gap-3 border-b-2 border-line pb-4">
          <span
            className="display flex h-11 w-11 items-center justify-center rounded-full bg-accent text-lg text-accent-ink"
            aria-hidden="true"
          >
            {biz.name.charAt(0)}
          </span>
          <div className="leading-tight">
            <p className="font-bold">{biz.name}</p>
            <p className="text-sm text-muted">To: {audienceLabel}</p>
          </div>
        </div>

        <div className="bubble p-4 md:p-5" aria-live="polite" aria-busy={writing}>
          <p
            ref={outputRef}
            lang={gen.lang}
            className={`text-lg leading-relaxed whitespace-pre-line ${writing ? 'writing' : ''}`}
          >
            {writing
              ? gen.lang === 'hi'
                ? 'लिख रहे हैं…'
                : 'Writing…'
              : text}
          </p>
        </div>

        <p className="text-sm text-muted">
          {gen.platform === 'sms'
            ? `${len} of 160 characters`
            : `${len} characters · ${gen.lang === 'hi' ? 'Hindi' : 'English'}`}
        </p>

        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost" onClick={copy}>
            Copy text
          </button>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => change({ variant: gen.variant + 1 })}
          >
            Try another version
          </button>

          <button type="button" className="btn btn-accent" onClick={addToPlan}>
            Add to campaign plan
          </button>
        </div>

        <p className="text-sm font-semibold" aria-live="polite">{status}</p>
      </div>
    </section>
  )
}
