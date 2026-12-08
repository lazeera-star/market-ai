'use client'

import { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { PAGES, businessLabel } from '@/lib/data'
import { HeroArt } from '@/components/hero-art'
import { useStudio } from '@/components/studio-provider'

export function StudioShell({ children }: { children: React.ReactNode }) {
  const { hydrated, account } = useStudio()
  const pathname = usePathname()
  const router = useRouter()
  const titleRef = useRef<HTMLHeadingElement>(null)
  const current = PAGES.find((p) => pathname === `/studio/${p.key}`) ?? PAGES[0]

  useEffect(() => {
    if (hydrated && !account) router.replace('/')
  }, [hydrated, account, router])

  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [pathname])

  if (!account) {
    return (
      <main id="main" className="mx-auto w-full max-w-[1440px] px-4 py-12 md:px-6">
        <p className="text-lg text-muted" role="status">{hydrated ? 'Taking you to the login page…' : 'Opening your studio…'}</p>
      </main>
    )
  }

  const { profile } = account
  const title = current.key === 'profile' ? `Namaste, ${profile.owner.split(' ')[0] || 'friend'}` : current.title

  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-6 px-4 py-6 md:px-6 lg:grid-cols-[230px_minmax(0,1fr)]">
      <nav aria-label="Studio sections" className="hidden lg:sticky lg:top-28 lg:block lg:self-start">
        <ul className="flex flex-col gap-2">
          {PAGES.map((p) => (
            <li key={p.key}>
              <Link href={`/studio/${p.key}`} className="navlink" aria-current={p.key === current.key ? 'page' : undefined}>
                {p.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <main id="main" className="flex min-w-0 flex-col gap-6" tabIndex={-1}>
        <section
          className="patterned card flex flex-col gap-6 overflow-hidden p-5 md:flex-row md:items-center md:justify-between md:p-8"
          aria-labelledby="pageTitle"
        >
          <div className="flex min-w-0 max-w-2xl flex-col gap-3">
            <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="tag">{businessLabel(profile)}</span>
              <span>{profile.name}</span>
            </p>
            <h1 id="pageTitle" ref={titleRef} tabIndex={-1} className="display text-3xl leading-tight text-balance break-words md:text-5xl">
              {title}
            </h1>
            <p className="text-lg leading-relaxed text-pretty text-muted">{current.desc}</p>
          </div>
          <HeroArt className="aspect-square w-36 flex-none self-center md:w-52" label={`Illustration for ${businessLabel(profile)}`} />
        </section>
        {children}
      </main>
    </div>
  )
}
