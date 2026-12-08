'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { PAGES, businessLabel } from '@/lib/data'
import { useStudio } from './studio-provider'
import { ThemeSwitcher } from './theme-switcher'

export function SiteHeader() {
  const { account, logout } = useStudio()
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  function handleLogout() {
    setOpen(false)
    logout()
    router.push('/')
  }

  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-surface">
      <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 md:px-6">
        <Link href={account ? '/studio/profile' : '/'} className="flex min-w-0 items-center gap-3" aria-label="MarketMate AI home">
          <span
            className="display relative flex h-14 w-14 flex-none items-center justify-center rounded-theme bg-primary text-3xl text-primary-ink shadow-[0_0_0_3px_var(--surface),0_0_0_5px_var(--accent)] md:h-16 md:w-16 md:text-4xl"
            aria-hidden="true"
          >
            M
            <span className="absolute -right-1 -bottom-1 h-4 w-4 rounded-full border-2 border-surface bg-accent" />
          </span>
          <span className="flex min-w-0 flex-col leading-tight">
            <span className="display truncate text-2xl md:text-3xl">MarketMate AI</span>
            <span className="truncate text-sm text-muted">
              {account ? `${account.profile.name} · ${businessLabel(account.profile)}` : 'Marketing studio for local shops'}
            </span>
          </span>
        </Link>

        {account ? (
          <div className="flex items-center gap-2">
            <button type="button" onClick={handleLogout} className="btn btn-ghost hidden lg:inline-flex">
              Log out
            </button>
            <button
              ref={buttonRef}
              type="button"
              className="btn btn-primary lg:hidden"
              aria-expanded={open}
              aria-controls="mobileNav"
              onClick={() => setOpen((o) => !o)}
            >
              <span aria-hidden="true" className="flex w-5 flex-col gap-1">
                <span className={`h-0.5 rounded bg-current transition-transform ${open ? 'translate-y-1.5 rotate-45' : ''}`} />
                <span className={`h-0.5 rounded bg-current ${open ? 'opacity-0' : ''}`} />
                <span className={`h-0.5 rounded bg-current transition-transform ${open ? '-translate-y-1.5 -rotate-45' : ''}`} />
              </span>
              Menu
            </button>
          </div>
        ) : (
          <ThemeSwitcher />
        )}
      </div>

      {account && open && (
        <nav id="mobileNav" aria-label="Studio" className="border-t-2 border-line bg-surface lg:hidden">
          <ul className="mx-auto grid w-full max-w-[1440px] gap-2 px-4 py-4 sm:grid-cols-2 md:px-6">
            {PAGES.map((p) => (
              <li key={p.key}>
                <Link
                  href={`/studio/${p.key}`}
                  className="navlink"
                  aria-current={pathname === `/studio/${p.key}` ? 'page' : undefined}
                >
                  {p.label}
                </Link>
              </li>
            ))}
            <li className="sm:col-span-2">
              <button type="button" onClick={handleLogout} className="btn btn-ghost w-full">
                Log out
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
  )
}
