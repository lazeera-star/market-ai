'use client'

import { HeroArt } from '@/components/hero-art'
import { useStudio } from '@/components/studio-provider'
import { THEMES } from '@/lib/data'

export function LoginHero() {
  const { previewTheme } = useStudio()
  const label = THEMES.find((t) => t.key === previewTheme)?.label
  return (
    <section className="patterned card flex min-w-0 flex-col justify-between gap-8 p-5 md:p-10" aria-labelledby="loginHeroTitle">
      <div className="flex flex-col gap-4">
        <span className="tag self-start">Previewing: {label} theme</span>
        <h1 id="loginHeroTitle" className="display text-4xl leading-tight text-balance md:text-6xl">
          {"Your shop's own marketing team. In English and "}
          <span lang="hi">हिंदी</span>.
        </h1>
        <p className="max-w-xl text-lg leading-relaxed text-pretty text-muted">
          Write WhatsApp and Instagram posts, plan a week of campaigns, and see which customers keep coming back — all from your phone.
        </p>
      </div>
      <HeroArt className="aspect-[4/3] w-full max-w-lg self-center" label="Illustration of your shop counter" />
    </section>
  )
}
