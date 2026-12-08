'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useStudio, type OtpMode } from '@/components/studio-provider'
import {
  CATEGORIES,
  CUSTOM_CATEGORY,
  DEMO_ACCOUNTS,
  THEMES,
  categoryTheme,
  cleanPhone,
  formatPhone,
  type Lang,
  type ThemeKey,
} from '@/lib/data'

const RESEND_SECONDS = 20

export function LoginForm() {
  const { pending, cancelOtp } = useStudio()
  const [mode, setMode] = useState<OtpMode>('login')

  return (
    <div className="flex flex-col gap-6">
      <p className="flex flex-wrap items-center gap-2 rounded-theme border-2 border-dashed border-primary bg-soft p-3 text-sm leading-relaxed">
        <span className="tag">Demo login</span>
        No real SMS is sent. Your one-time code appears on screen.
      </p>

      {pending ? (
        <OtpStep onBack={cancelOtp} />
      ) : (
        <>
          <div role="tablist" aria-label="Log in or sign up" className="grid grid-cols-2 gap-2 rounded-theme bg-soft p-1">
            {(['login', 'signup'] as OtpMode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                id={`tab-${m}`}
                aria-selected={mode === m}
                aria-controls={`panel-${m}`}
                onClick={() => setMode(m)}
                className={`btn ${mode === m ? 'btn-primary' : 'bg-transparent text-ink'}`}
              >
                {m === 'login' ? 'Log in' : 'Sign up'}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${mode}`} aria-labelledby={`tab-${mode}`}>
            {mode === 'login' ? <LoginStep onSignup={() => setMode('signup')} /> : <SignupStep onLogin={() => setMode('login')} />}
          </div>
        </>
      )}
    </div>
  )
}

function PhoneField({ value, onChange, error, inputRef }: { value: string; onChange: (v: string) => void; error: string; inputRef: React.RefObject<HTMLInputElement | null> }) {
  return (
    <div>
      <label htmlFor="phone" className="label">Mobile number</label>
      <div className="flex gap-2">
        <span className="input flex w-16 flex-none items-center justify-center font-semibold" aria-hidden="true">+91</span>
        <input
          ref={inputRef}
          id="phone"
          name="phone"
          className="input min-w-0"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98260 41122"
          aria-describedby="phoneError"
          aria-invalid={Boolean(error)}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      <p id="phoneError" className="error" hidden={!error}>{error}</p>
    </div>
  )
}

function LoginStep({ onSignup }: { onSignup: () => void }) {
  const { startOtp, hasAccount, setPreviewTheme } = useStudio()
  const phoneRef = useRef<HTMLInputElement>(null)
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [unknown, setUnknown] = useState(false)

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const digits = cleanPhone(phone)
    setUnknown(false)
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError('Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.')
      return phoneRef.current?.focus()
    }
    if (!hasAccount(digits)) {
      setError('No shop is registered with this number yet.')
      setUnknown(true)
      return phoneRef.current?.focus()
    }
    setError('')
    startOtp(digits, 'login')
  }

  function pickDemo(p: string, theme: ThemeKey) {
    setPhone(formatPhone(p))
    setError('')
    setUnknown(false)
    setPreviewTheme(theme)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <PhoneField value={phone} onChange={setPhone} error={error} inputRef={phoneRef} />
      {unknown && (
        <button type="button" className="btn btn-ghost self-start" onClick={onSignup}>Create a shop with this number</button>
      )}
      <button type="submit" className="btn btn-primary w-full text-lg">Send OTP</button>
      <fieldset className="flex flex-col gap-2">
        <legend className="label">Or try a sample shop</legend>
        <div className="flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((d) => (
            <button key={d.phone} type="button" className="btn btn-ghost px-3 text-sm" onClick={() => pickDemo(d.phone, d.theme)}>
              <i className="swatch" style={{ background: THEMES.find((t) => t.key === d.theme)?.swatch }} aria-hidden="true" />
              {d.name}
            </button>
          ))}
        </div>
      </fieldset>
    </form>
  )
}

function SignupStep({ onLogin }: { onLogin: () => void }) {
  const { startOtp, hasAccount, previewTheme, setPreviewTheme } = useStudio()
  const phoneRef = useRef<HTMLInputElement>(null)
  const [phone, setPhone] = useState('')
  const [owner, setOwner] = useState('')
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0].id)
  const [customType, setCustomType] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [exists, setExists] = useState(false)
  const isCustom = category === CUSTOM_CATEGORY

  function changeCategory(next: string, custom = customType) {
    setCategory(next)
    setPreviewTheme(categoryTheme(next, custom, previewTheme))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const digits = cleanPhone(phone)
    const next: Record<string, string> = {}
    if (!/^[6-9]\d{9}$/.test(digits)) next.phone = 'Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.'
    else if (hasAccount(digits)) next.phone = 'This number already has a shop.'
    if (owner.trim().length < 2) next.owner = 'Enter your name.'
    if (name.trim().length < 2) next.name = 'Enter your shop name.'
    if (isCustom && customType.trim().length < 3) next.customType = 'Describe your business type in a few words.'
    setErrors(next)
    setExists(hasAccount(digits))
    const first = Object.keys(next)[0]
    if (first) return document.getElementById(`su-${first}`)?.focus() ?? phoneRef.current?.focus()
    startOtp(digits, 'signup', {
      owner: owner.trim().slice(0, 60),
      name: name.trim().slice(0, 60),
      city: city.trim().slice(0, 60),
      category,
      customType: isCustom ? customType.trim().slice(0, 40) : '',
      theme: previewTheme,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <PhoneField value={phone} onChange={setPhone} error={errors.phone ?? ''} inputRef={phoneRef} />
      {exists && <button type="button" className="btn btn-ghost self-start" onClick={onLogin}>Log in instead</button>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField id="su-owner" label="Your name" value={owner} onChange={setOwner} error={errors.owner} autoComplete="name" />
        <TextField id="su-name" label="Shop name" value={name} onChange={setName} error={errors.name} autoComplete="organization" />
      </div>
      <div>
        <label htmlFor="su-category" className="label">Business type</label>
        <select id="su-category" className="input" value={category} onChange={(e) => changeCategory(e.target.value)} aria-describedby="su-category-hint">
          {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          <option value={CUSTOM_CATEGORY}>Other (type your own)</option>
        </select>
        <p id="su-category-hint" className="hint">The studio colours change to match your business.</p>
      </div>
      {isCustom && (
        <TextField
          id="su-customType"
          label="Your business type"
          placeholder="e.g. Juice centre, Mobile repair"
          value={customType}
          onChange={(v) => {
            setCustomType(v)
            changeCategory(CUSTOM_CATEGORY, v)
          }}
          error={errors.customType}
        />
      )}
      <TextField id="su-city" label="City (optional)" value={city} onChange={setCity} autoComplete="address-level2" />
      <button type="submit" className="btn btn-primary w-full text-lg">Send OTP</button>
    </form>
  )
}

function TextField({ id, label, value, onChange, error, placeholder, autoComplete }: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; placeholder?: string; autoComplete?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        className="input"
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={60}
        aria-invalid={Boolean(error)}
        aria-describedby={`${id}-error`}
        onChange={(e) => onChange(e.target.value)}
      />
      <p id={`${id}-error`} className="error" hidden={!error}>{error}</p>
    </div>
  )
}

function OtpStep({ onBack }: { onBack: () => void }) {
  const { pending, verifyOtp, resendOtp } = useStudio()
  const router = useRouter()
  const otpRef = useRef<HTMLInputElement>(null)
  const [otp, setOtp] = useState('')
  const [lang, setLang] = useState<Lang>('en')
  const [keep, setKeep] = useState(true)
  const [error, setError] = useState('')
  const [wait, setWait] = useState(RESEND_SECONDS)

  useEffect(() => {
    otpRef.current?.focus()
  }, [pending?.code])

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((w) => w - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  if (!pending) return null

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const res = verifyOtp(otp, { lang, keep })
    if (!res.ok) {
      setError(res.error)
      return otpRef.current?.focus()
    }
    router.push('/studio/profile')
  }

  function resend() {
    resendOtp()
    setOtp('')
    setError('')
    setWait(RESEND_SECONDS)
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-bold">Enter the code sent to +91 {formatPhone(pending.phone)}</h3>
        <button type="button" onClick={onBack} className="self-start text-sm font-semibold text-primary underline underline-offset-4">
          Change number
        </button>
      </div>
      <div className="flex flex-col gap-1 rounded-theme bg-primary p-4 text-primary-ink" role="status">
        <span className="text-sm font-semibold">Demo SMS · not actually sent</span>
        <span className="text-base">
          Your MarketMate code is <strong className="display text-2xl tracking-[0.3em]">{pending.code}</strong>
        </span>
      </div>
      <div>
        <label htmlFor="otp" className="label">One-time password (OTP)</label>
        <input
          ref={otpRef}
          id="otp"
          name="otp"
          className="input tracking-[0.5em]"
          inputMode="numeric"
          maxLength={4}
          autoComplete="one-time-code"
          placeholder="••••"
          aria-describedby="otpError"
          aria-invalid={Boolean(error)}
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
        />
        <p id="otpError" className="error" hidden={!error}>{error}</p>
      </div>
      <div>
        <label htmlFor="loginLang" className="label">Preferred language for posts</label>
        <select id="loginLang" className="input" value={lang} onChange={(e) => setLang(e.target.value as Lang)}>
          <option value="en">English</option>
          <option value="hi">हिंदी (Hindi)</option>
        </select>
      </div>
      <label className="switch">
        <input type="checkbox" className="sr-only" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
        <span className="track" aria-hidden="true" />
        Keep me logged in on this phone
      </label>
      <button type="submit" className="btn btn-primary w-full text-lg">
        {pending.mode === 'signup' ? 'Verify and create my shop' : 'Verify and open my studio'}
      </button>
      <button type="button" className="btn btn-ghost" onClick={resend} disabled={wait > 0}>
        {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
      </button>
    </form>
  )
}
