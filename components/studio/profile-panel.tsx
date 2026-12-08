
'use client'

import { useEffect, useState } from 'react'
import { THEMES, type ThemeKey } from '@/lib/data'
import { useAccount, useStudio } from '@/components/studio-provider'
import { ProductsPanel } from './products-panel'

export function ProfilePanel() {
  const account = useAccount()
  const { update, theme, setPreviewTheme, announce } = useStudio()

  const [name, setName] = useState(account.profile.name)
  const [owner, setOwner] = useState(account.profile.owner)
  const [city, setCity] = useState(account.profile.city)
  const [whatsapp, setWhatsapp] = useState(account.profile.whatsapp)
  const [peak, setPeak] = useState(account.profile.peak)
  const [about, setAbout] = useState(account.profile.about)

  useEffect(() => {
    setName(account.profile.name)
    setOwner(account.profile.owner)
    setCity(account.profile.city)
    setWhatsapp(account.profile.whatsapp)
    setPeak(account.profile.peak)
    setAbout(account.profile.about)
  }, [account])

  function saveProfile() {
    update((a) => ({
      ...a,
      profile: {
        ...a.profile,
        name: name.trim(),
        owner: owner.trim(),
        city: city.trim(),
        whatsapp: whatsapp.trim(),
        peak,
        about: about.trim(),
      },
    }))

    announce('Business profile saved.')
  }

  function changeTheme(nextTheme: ThemeKey) {
    setPreviewTheme(nextTheme)

    update((a) => ({
      ...a,
      profile: {
        ...a.profile,
        theme: nextTheme,
      },
    }))

    announce('Theme updated.')
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border p-5">
        <div className="mb-5">
          <h2 className="text-xl font-semibold">Business profile</h2>
          <p className="text-sm text-muted-foreground">
            Manage your shop details and business information.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1">
            <span className="text-sm font-medium">Business name</span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm font-medium">Owner name</span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              value={owner}
              onChange={(e) => setOwner(e.target.value)}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm font-medium">City</span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
          </label>

          <label className="space-y-1">
            <span className="text-sm font-medium">WhatsApp number</span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
            />
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="text-sm font-medium">Peak business time</span>
            <input
              className="w-full rounded-lg border bg-background px-3 py-2"
              value={peak}
              onChange={(e) => setPeak(e.target.value)}
            />
          </label>

          <label className="space-y-1 sm:col-span-2">
            <span className="text-sm font-medium">About your business</span>
            <textarea
              className="w-full rounded-lg border bg-background px-3 py-2"
              rows={3}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
            />
          </label>
        </div>

        <button
          type="button"
          onClick={saveProfile}
          className="mt-5 rounded-lg bg-primary px-5 py-2.5 font-medium text-primary-foreground"
        >
          Save changes
        </button>
      </section>

      <section className="rounded-2xl border p-5">
        <h2 className="text-xl font-semibold">Choose your theme</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Select a look that matches your business.
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {THEMES.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => changeTheme(item.key)}
              className={`rounded-xl border p-3 text-left transition ${
                theme === item.key
                  ? 'border-primary ring-2 ring-primary'
                  : 'hover:border-primary/50'
              }`}
            >
              <div
                className="mb-2 h-10 rounded-lg"
                style={{ background: item.swatch }}
              />
              <span className="text-sm font-medium">{item.label}</span>
              {theme === item.key && (
                <span className="ml-2 text-xs text-primary">Selected</span>
              )}
            </button>
          ))}
        </div>
      </section>

      <ProductsPanel />
    </div>
  )
}
