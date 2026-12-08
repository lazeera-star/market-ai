
'use client'

import { CHANNELS, type PlanDay } from '@/lib/data'
import { TODAY, addDays, dayMonth, weekdayShort } from '@/lib/format'
import { useAccount, useStudio } from '@/components/studio-provider'

export function PlannerPanel() {
  const account = useAccount()
  const { update, announce } = useStudio()

  const plan = account.plan
  const filled = plan.filter((d) => d.idea.trim()).length
  const ready = plan.filter((d) => d.done).length

  function setDay(i: number, patch: Partial<PlanDay>) {
    update((a) => ({
      ...a,
      plan: a.plan.map((d, j) =>
        j === i ? { ...d, ...patch } : d
      ),
    }))
  }

  function fillEmpty() {
    const empty = plan.filter((d) => !d.idea.trim()).length

    update((a) => ({
      ...a,
      plan: a.plan.map((d, i) =>
        d.idea.trim()
          ? d
          : {
              ...d,
              idea: a.plan[i]?.idea || a.products[i % Math.max(a.products.length, 1)]?.name
                ? `Promote ${a.products[i % a.products.length]?.name ?? a.profile.name}`
                : `Share something special from ${a.profile.name}`,
            }
      ),
    }))

    announce(
      empty
        ? `Added ${empty} idea${empty > 1 ? 's' : ''} to your week.`
        : 'Every day already has an idea.'
    )
  }

  return (
    <section
      className="page-enter flex flex-col gap-4"
      aria-label="7-day campaign planner"
    >
      <div className="card flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
        <div className="flex flex-col gap-2">
          <h2 className="display text-2xl">{"This week's plan"}</h2>

          <p id="planProgressText" className="text-muted">
            {filled} of 7 days have an idea · {ready} ready to post
          </p>

          <div
            className="h-3 w-full max-w-sm overflow-hidden rounded-full bg-soft"
            role="progressbar"
            aria-labelledby="planProgressText"
            aria-valuemin={0}
            aria-valuemax={7}
            aria-valuenow={ready}
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${(ready / 7) * 100}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={fillEmpty}
        >
          Fill empty days with AI ideas
        </button>
      </div>

      <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7">
        {plan.map((d, i) => {
          const date = addDays(TODAY, i + 1)
          const id = `day${i}`

          return (
            <li
              key={id}
              className={`card flex flex-col gap-3 p-4 ${
                d.done ? 'patterned' : ''
              }`}
            >
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="display text-xl">{weekdayShort(date)}</h3>
                <span className="text-sm font-semibold text-muted">
                  {dayMonth(date)}
                </span>
              </div>

              <div>
                <label htmlFor={`${id}-idea`} className="label">
                  Post idea
                </label>
                <textarea
                  id={`${id}-idea`}
                  rows={3}
                  className="input text-sm leading-relaxed"
                  placeholder="Empty — add an idea"
                  value={d.idea}
                  onChange={(e) => setDay(i, { idea: e.target.value })}
                />
              </div>

              <div>
                <label htmlFor={`${id}-ch`} className="label">
                  Channel
                </label>
                <select
                  id={`${id}-ch`}
                  className="input"
                  value={d.channel}
                  onChange={(e) => setDay(i, { channel: e.target.value })}
                >
                  {CHANNELS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor={`${id}-time`} className="label">
                  Time
                </label>
                <input
                  id={`${id}-time`}
                  type="time"
                  className="input"
                  value={d.time}
                  onChange={(e) => setDay(i, { time: e.target.value })}
                />
              </div>

              <label className="switch mt-auto">
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={d.done}
                  onChange={(e) => setDay(i, { done: e.target.checked })}
                />
                <span className="track" aria-hidden="true" />
                Ready to post
              </label>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
