
'use client'

import { useEffect, useState } from 'react'
import { THEMES, type ThemeKey } from '@/lib/data'
import { useStudio, useAccount } from '@/components/studio-provider'
import { ProductsPanel } from './products-panel'

export function ProfilePanel() {
  const { theme } = useStudio()

  return (
    <section
      className="page-enter grid gap-6 xl:grid-cols-[1.1fr_1fr]"
      aria-label="Business profile and products"
    >
      <ProfileForm key={theme} />
      <ProductsPanel />
    </section>
  )
}

function ProfileForm() {
  const account = useAccount()
  const { update, theme, setPreviewTheme } = useStudio()

  const [form, setForm] = useState(() => ({
    name: account.profile.name,
    owner: account.profile.owner,
    city: account.profile.city,
    phone: account.profile.whatsapp,
    peak: account.profile.peak,
    about: account.profile.about,
  }))

  const [status, setStatus] = useState('')

  useEffect(() => {
    setForm({
      name: account.profile.name,
      owner: account.profile.owner,
      city: account.profile.city,
      phone: account.profile.whatsapp,
      peak: account.profile.peak,
      about: account.profile.about,
    })
  }, [account])

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (
      e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => {
      setForm((f) => ({ ...f, [key]: e.target.value }))
      setStatus('')
    },
  })

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    update((a) => ({
      ...a,
      profile: {
        ...a.profile,
        name: form.name.trim() || a.profile.name,
        owner: form.owner.trim(),
        city: form.city.trim(),
        whatsapp: form.phone.trim(),
        peak: form.peak.trim(),
        about: form.about.trim(),
      },
    }))

    setStatus('Profile saved.')
  }

  function handleThemeChange(value: string) {
    const nextTheme = value as ThemeKey

    setPreviewTheme(nextTheme)

    update((a) => ({
      ...a,
      profile: {
        ...a.profile,
        theme: nextTheme,
      },
    }))
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="card flex flex-col gap-5 p-5 md:p-6"
    >
      <h2 className="display text-2xl">About your shop</h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="pfName" className="label">Shop name</label>
          <input
            id="pfName"
            className="input"
            required
            {...field('name')}
          />
        </div>

        <div>
          <label htmlFor="pfOwner" className="label">Owner name</label>
          <input
            id="pfOwner"
            className="input"
            {...field('owner')}
          />
        </div>

        <div>
          <label htmlFor="pfType" className="label">Business type</label>
          <select
            id="pfType"
            className="input"
            aria-describedby="pfTypeHint"
            value={theme}
            onChange={(e) => handleThemeChange(e.target.value)}
          >
            {THEMES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
          <p id="pfTypeHint" className="hint">
            Changes your studio colours and sample content.
          </p>
        </div>

        <div>
          <label htmlFor="pfCity" className="label">City</label>
          <input id="pfCity" className="input" {...field('city')} />
        </div>

        <div>
          <label htmlFor="pfPhone" className="label">WhatsApp number</label>
          <input
            id="pfPhone"
            className="input"
            inputMode="tel"
            {...field('phone')}
          />
        </div>

        <div>
          <label htmlFor="pfPeak" className="label">Busiest hours</label>
          <input id="pfPeak" className="input" {...field('peak')} />
        </div>
      </div>

      <div>
        <label htmlFor="pfAbout" className="label">
          Describe your shop in one line
        </label>
        <textarea
          id="pfAbout"
          rows={3}
          className="input leading-relaxed"
          {...field('about')}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button className="btn btn-primary" type="submit">
          Save profile
        </button>
        <p className="text-sm font-semibold" aria-live="polite">
          {status}
        </p>
      </div>
    </form>
  )
}
