'use client'

import { THEMES, type ThemeKey } from '@/lib/data'
import { useStudio } from './studio-provider'

export function ThemeSwitcher() {
  const { previewTheme, setPreviewTheme } = useStudio()

  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-2">
      <legend className="sr-only">Preview theme by business type</legend>
      <span className="hidden text-sm font-semibold text-muted xl:inline" aria-hidden="true">
        Preview theme
      </span>
      <div className="flex flex-wrap gap-2">
        {THEMES.map((t) => (
          <label key={t.key} className="pill">
            <input
              type="radio"
              name="theme"
              value={t.key}
              className="sr-only"
              checked={previewTheme === t.key}
              onChange={(e) => setPreviewTheme(e.target.value as ThemeKey)}
            />
            <span>
              <i className="swatch" style={{ background: t.swatch }} aria-hidden="true" />
              {t.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
