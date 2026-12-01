import { useCallback, useEffect, useState } from 'react'
import { Opportunities } from './components/Opportunities'
import type { Opportunity } from './components/Opportunities'
import { Sidebar } from './components/Sidebar'
import { StatCard } from './components/StatCard'

const stats = [
  {
    label: 'Active Opportunities',
    value: '',
    description: 'Roles you are keeping an eye on',
    accent: 'bg-indigo-50 text-indigo-700',
    icon: 'opportunities',
  },
  {
    label: 'Applications Submitted',
    value: '8',
    description: 'Applications sent so far',
    accent: 'bg-sky-50 text-sky-700',
    icon: 'applications',
  },
  {
    label: 'Upcoming Interviews',
    value: '2',
    description: 'Conversations on the horizon',
    accent: 'bg-violet-50 text-violet-700',
    icon: 'interviews',
  },
  {
    label: 'Follow-ups Needed',
    value: '3',
    description: 'Opportunities to reconnect',
    accent: 'bg-amber-50 text-amber-700',
    icon: 'followups',
  },
] as const

function App() {
  const [opportunities, setOpportunities] = useState<Opportunity[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    async function loadOpportunities() {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch('/api/opportunities', { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`Could not load opportunities (HTTP ${response.status}).`)
        }
        const data: Opportunity[] = await response.json()
        if (!controller.signal.aborted) setOpportunities(data)
      } catch (error) {
        if (!controller.signal.aborted) {
          setOpportunities(null)
          setError(error instanceof Error ? error.message : 'Could not load opportunities.')
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void loadOpportunities()
    return () => controller.abort()
  }, [attempt])

  const handleCreated = useCallback((opportunity: Opportunity) => {
    setOpportunities((current) => [...(current ?? []), opportunity])
  }, [])

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      <Sidebar />

      <main id="dashboard" className="min-w-0 flex-1">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div>
              <p className="text-xs font-semibold tracking-[0.18em] text-indigo-600 uppercase">
                Your job search, organized
              </p>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                Dashboard
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                A clear view of your search, all in one place.
              </p>
            </div>
            <span className="rounded-full border border-indigo-100 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700">
              Preview mode
            </span>
          </div>

          <section aria-labelledby="overview-heading" className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 id="overview-heading" className="text-lg font-semibold text-slate-900">
                  Your overview
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  A snapshot of your progress.
                </p>
              </div>
              <p className="text-xs font-medium text-slate-500">Other metrics show example data</p>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => (
                <StatCard
                  key={stat.label}
                  {...stat}
                  value={stat.icon === 'opportunities' ? (loading ? '...' : error ? '—' : String(opportunities?.length ?? 0)) : stat.value}
                  description={stat.icon === 'opportunities' && error ? 'Unable to load opportunities' : stat.description}
                />
              ))}
            </div>
          </section>

          <Opportunities
            opportunities={opportunities}
            loading={loading}
            error={error}
            onRetry={() => {
              setLoading(true)
              setError(null)
              setAttempt((current) => current + 1)
            }}
            onCreated={handleCreated}
          />
        </div>
      </main>
    </div>
  )
}

export default App
