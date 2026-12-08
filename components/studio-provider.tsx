
'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'

import {
  THEMES,
  createAccount,
  seedAccount,
  type Account,
  type Lang,
  type SignupDetails,
  type ThemeKey,
} from '@/lib/data'

import { DEFAULT_GEN, type GenSettings } from '@/lib/compose'

const STORAGE_KEY = 'marketmate-demo-v1'
const OTP_TTL_MS = 5 * 60 * 1000
const MAX_ATTEMPTS = 5

export type OtpMode = 'login' | 'signup'

type Pending = {
  phone: string
  code: string
  mode: OtpMode
  details?: SignupDetails
  expires: number
  attempts: number
}

type VerifyResult =
  | { ok: true }
  | { ok: false; error: string }

type Studio = {
  hydrated: boolean
  theme: ThemeKey
  previewTheme: ThemeKey
  setPreviewTheme: (key: ThemeKey) => void
  account: Account | null
  update: (fn: (a: Account) => Account) => void
  hasAccount: (phone: string) => boolean
  pending: Pick<Pending, 'phone' | 'code' | 'mode' | 'expires'> | null
  startOtp: (phone: string, mode: OtpMode, details?: SignupDetails) => void
  resendOtp: () => void
  verifyOtp: (
    code: string,
    opts: { lang: Lang; keep: boolean }
  ) => VerifyResult
  cancelOtp: () => void
  logout: () => void
  resetDemo: () => void
  gen: GenSettings
  setGen: (patch: Partial<GenSettings>) => void
  announce: (message: string) => void
}

const StudioContext = createContext<Studio | null>(null)

function seedAccounts() {
  return Object.fromEntries(
    THEMES.map((t) => {
      const a = seedAccount(t.key)
      return [a.phone, a]
    })
  ) as Record<string, Account>
}

// Support accounts saved before the applied field was added.
function normalizeAccounts(
  saved: Record<string, Account>
): Record<string, Account> {
  return Object.fromEntries(
    Object.entries(saved).map(([phone, account]) => [
      phone,
      {
        ...account,
        applied: Array.isArray(account.applied)
          ? account.applied
          : [false, false, false],
      },
    ])
  ) as Record<string, Account>
}

const makeCode = () =>
  String(Math.floor(1000 + Math.random() * 9000))

export function StudioProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [hydrated, setHydrated] = useState(false)
  const [accounts, setAccounts] =
    useState<Record<string, Account>>(seedAccounts)
  const [session, setSession] = useState<string | null>(null)
  const [keep, setKeep] = useState(true)
  const [previewTheme, setPreviewThemeState] =
    useState<ThemeKey>('chai')
  const [pending, setPending] = useState<Pending | null>(null)
  const [gen, setGenState] = useState<GenSettings>(DEFAULT_GEN)
  const [message, setMessage] = useState('')

  const announceTimer =
    useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Load saved demo accounts from this browser.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)

      if (raw) {
        const saved = JSON.parse(raw) as {
          accounts?: Record<string, Account>
          session?: string | null
        }

        if (saved.accounts && typeof saved.accounts === 'object') {
          const restoredAccounts = normalizeAccounts(saved.accounts)

          setAccounts((current) => ({
            ...current,
            ...restoredAccounts,
          }))

          if (
            saved.session &&
            restoredAccounts[saved.session]
          ) {
            setSession(saved.session)
          }
        }
      }
    } catch {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // Storage may be blocked by the browser.
      }
    }

    setHydrated(true)
  }, [])

  // Save demo data after hydration.
  useEffect(() => {
    if (!hydrated) return

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          accounts,
          session: keep ? session : null,
        })
      )
    } catch {
      // State still works for the current visit if storage is unavailable.
    }
  }, [accounts, session, keep, hydrated])

  // Current logged-in account.
  const account = session ? accounts[session] ?? null : null

  const theme = account?.profile.theme ?? previewTheme

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Announce messages for screen readers.
  const announce = useCallback((msg: string) => {
    setMessage('')

    if (announceTimer.current !== undefined) {
      clearTimeout(announceTimer.current)
    }

    announceTimer.current = setTimeout(() => {
      setMessage(msg)
    }, 30)
  }, [])

  useEffect(() => {
    return () => {
      if (announceTimer.current !== undefined) {
        clearTimeout(announceTimer.current)
      }
    }
  }, [])

  const setPreviewTheme = useCallback((key: ThemeKey) => {
    setPreviewThemeState(key)
  }, [])

  // Update the currently logged-in account.
  const update = useCallback(
    (fn: (a: Account) => Account) => {
      if (!session) return

      setAccounts((all) =>
        all[session]
          ? {
              ...all,
              [session]: fn(all[session]),
            }
          : all
      )
    },
    [session]
  )

  const hasAccount = useCallback(
    (phone: string) => Boolean(accounts[phone]),
    [accounts]
  )

  // Start demo OTP flow.
  const startOtp = useCallback(
    (phone: string, mode: OtpMode, details?: SignupDetails) => {
      setPending({
        phone,
        mode,
        details,
        code: makeCode(),
        expires: Date.now() + OTP_TTL_MS,
        attempts: 0,
      })
    },
    []
  )

  const resendOtp = useCallback(() => {
    setPending((p) =>
      p
        ? {
            ...p,
            code: makeCode(),
            expires: Date.now() + OTP_TTL_MS,
            attempts: 0,
          }
        : p
    )
  }, [])

  const cancelOtp = useCallback(() => {
    setPending(null)
  }, [])

  const verifyOtp = useCallback(
    (
      code: string,
      opts: { lang: Lang; keep: boolean }
    ): VerifyResult => {
      if (!pending) {
        return {
          ok: false,
          error: 'Request a new code first.',
        }
      }

      if (Date.now() > pending.expires) {
        return {
          ok: false,
          error: 'This code has expired. Tap "Send a new code".',
        }
      }

      if (pending.attempts >= MAX_ATTEMPTS) {
        return {
          ok: false,
          error: 'Too many tries. Tap "Send a new code".',
        }
      }

      if (code.trim() !== pending.code) {
        setPending({
          ...pending,
          attempts: pending.attempts + 1,
        })

        const left = MAX_ATTEMPTS - pending.attempts - 1

        return {
          ok: false,
          error: `That code doesn't match. ${left} ${
            left === 1 ? 'try' : 'tries'
          } left.`,
        }
      }

      if (pending.mode === 'signup') {
        if (!pending.details) {
          return {
            ok: false,
            error: 'Signup details are missing. Start again.',
          }
        }

        if (accounts[pending.phone]) {
          return {
            ok: false,
            error: 'This number already has a shop. Log in instead.',
          }
        }

        const created = createAccount(
          pending.phone,
          pending.details
        )

        setAccounts((all) => ({
          ...all,
          [created.phone]: created,
        }))
      } else if (!accounts[pending.phone]) {
        return {
          ok: false,
          error: 'No shop found for this number.',
        }
      }

      setSession(pending.phone)
      setKeep(opts.keep)
      setGenState({
        ...DEFAULT_GEN,
        lang: opts.lang,
      })
      setPending(null)

      return { ok: true }
    },
    [pending, accounts]
  )

  const logout = useCallback(() => {
    if (account) {
      setPreviewThemeState(account.profile.theme)
    }

    setSession(null)
    setGenState(DEFAULT_GEN)
  }, [account])

  const resetDemo = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Continue resetting in-memory demo data.
    }

    setAccounts(seedAccounts())
    setSession(null)
    setPending(null)
    setGenState(DEFAULT_GEN)
    setPreviewThemeState('chai')
    setKeep(true)
  }, [])

  const setGen = useCallback(
    (patch: Partial<GenSettings>) => {
      setGenState((g) => ({
        ...g,
        ...patch,
        nonce: g.nonce + 1,
      }))
    },
    []
  )

  const publicPending = useMemo(
    () =>
      pending
        ? {
            phone: pending.phone,
            code: pending.code,
            mode: pending.mode,
            expires: pending.expires,
          }
        : null,
    [pending]
  )

  const value = useMemo<Studio>(
    () => ({
      hydrated,
      theme,
      previewTheme,
      setPreviewTheme,
      account,
      update,
      hasAccount,
      pending: publicPending,
      startOtp,
      resendOtp,
      verifyOtp,
      cancelOtp,
      logout,
      resetDemo,
      gen,
      setGen,
      announce,
    }),
    [
      hydrated,
      theme,
      previewTheme,
      setPreviewTheme,
      account,
      update,
      hasAccount,
      publicPending,
      startOtp,
      resendOtp,
      verifyOtp,
      cancelOtp,
      logout,
      resetDemo,
      gen,
      setGen,
      announce,
    ]
  )

  return (
    <StudioContext.Provider value={value}>
      {children}

      <div className="sr-only" aria-live="polite">
        {message}
      </div>
    </StudioContext.Provider>
  )
}

export function useStudio() {
  const ctx = useContext(StudioContext)

  if (!ctx) {
    throw new Error('useStudio must be used inside StudioProvider')
  }

  return ctx
}

export function useAccount() {
  const { account } = useStudio()

  if (!account) {
    throw new Error('useAccount needs a logged-in account')
  }

  return account
}
