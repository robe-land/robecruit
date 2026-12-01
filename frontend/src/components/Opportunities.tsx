import { useState } from 'react'
import type { FormEvent } from 'react'

export type Opportunity = {
  id: string
  title: string
  company_name: string | null
  status: string
  source: string | null
  created_at: string
  updated_at: string
}

type Props = {
  opportunities: Opportunity[] | null
  loading: boolean
  error: string | null
  onRetry: () => void
  onCreated: (opportunity: Opportunity) => void
}

export function Opportunities({ opportunities, loading, error, onRetry, onCreated }: Props) {
  const [title, setTitle] = useState('')
  const [company, setCompany] = useState('')
  const [source, setSource] = useState('')
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setFormError('Enter a title.')
      return
    }

    setSaving(true)
    setFormError(null)
    try {
      const response = await fetch('/api/opportunities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          company_name: company.trim() || null,
          source: source.trim() || null,
        }),
      })
      if (!response.ok) {
        throw new Error(`Could not create opportunity (HTTP ${response.status}).`)
      }
      const created: Opportunity = await response.json()
      onCreated(created)
      setTitle('')
      setCompany('')
      setSource('')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Could not create opportunity.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass = 'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-2 focus:outline-indigo-200'

  return (
    <section id="opportunities" aria-labelledby="opportunities-heading" className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 id="opportunities-heading" className="text-xl font-semibold tracking-tight text-slate-900">Opportunities</h2>
      <p className="mt-2 text-sm text-slate-500">Keep track of roles you discover.</p>

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm font-medium text-slate-700">
          Title <span className="text-red-700">*</span>
          <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} required />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Company
          <input className={inputClass} value={company} onChange={(event) => setCompany(event.target.value)} />
        </label>
        <label className="text-sm font-medium text-slate-700">
          Source
          <input className={inputClass} value={source} onChange={(event) => setSource(event.target.value)} />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={saving || loading || !!error} className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? 'Adding...' : 'Add opportunity'}
          </button>
        </div>
        {formError && <p role="alert" className="text-sm text-red-700 sm:col-span-2 xl:col-span-4">{formError}</p>}
      </form>

      <div className="mt-8">
        {loading && <p role="status" className="text-sm text-slate-500">Loading opportunities...</p>}
        {error && (
          <div role="alert" className="text-sm text-red-700">
            <p>{error}</p>
            <button type="button" onClick={onRetry} className="mt-2 font-semibold underline">Try again</button>
          </div>
        )}
        {!loading && !error && opportunities?.length === 0 && (
          <p className="text-sm text-slate-500">No opportunities yet. Add one above to get started.</p>
        )}
        {!loading && !error && opportunities && opportunities.length > 0 && (
          <ul className="divide-y divide-slate-200">
            {opportunities.map((opportunity) => (
              <li key={opportunity.id} className="grid gap-2 py-4 text-sm sm:grid-cols-4 sm:gap-4">
                <span className="font-semibold text-slate-900">{opportunity.title}</span>
                <span className="text-slate-600"><span className="sr-only">Company: </span>{opportunity.company_name || 'No company'}</span>
                <span className="text-slate-600"><span className="sr-only">Status: </span>{opportunity.status}</span>
                <span className="text-slate-600"><span className="sr-only">Source: </span>{opportunity.source || 'No source'}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
