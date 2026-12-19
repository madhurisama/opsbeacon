import { useEffect, useState } from 'react'
import { ArrowLeft, Clock3, FileText, History, UserRound } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { api, getApiError } from '../../lib/api.js'
import { fetchAllPages } from '../../lib/pagination.js'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { ErrorState, LoadingState } from '../../components/ui/States.jsx'
import { SeverityBadge, StatusBadge } from '../../components/ui/IncidentBadges.jsx'

const statusOptions = ['open', 'acknowledged', 'investigating', 'resolved']

export function IncidentDetailPage() {
  const { id } = useParams()
  const [resource, setResource] = useState({ id: null, incident: null, activities: [], loading: true, error: '' })
  const [refreshKey, setRefreshKey] = useState(0)
  const [formError, setFormError] = useState('')
  const [status, setStatus] = useState('')
  const [resolutionNotes, setResolutionNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      api.get(`/incidents/${id}`),
      fetchAllPages('/activity', 'activities', { incidentId: id }),
    ])
      .then(([incidentResponse, activityRows]) => {
        if (!active) return
        const nextIncident = incidentResponse.data.data.incident
        setResource({
          id,
          incident: nextIncident,
          activities: activityRows,
          loading: false,
          error: '',
        })
        setStatus(nextIncident.status)
        setResolutionNotes(nextIncident.resolutionNotes || '')
      })
      .catch((requestError) => {
        if (active) {
          setResource({
            id,
            incident: null,
            activities: [],
            loading: false,
            error: getApiError(requestError, 'Could not load this incident.'),
          })
        }
      })
    return () => {
      active = false
    }
  }, [id, refreshKey])

  function reload() {
    setResource((current) => ({ ...current, loading: true, error: '' }))
    setRefreshKey((current) => current + 1)
  }

  async function saveUpdates(event) {
    event.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await api.patch(`/incidents/${id}`, { status, resolutionNotes })
      reload()
    } catch (requestError) {
      setFormError(getApiError(requestError, 'Could not update this incident.'))
    } finally {
      setSaving(false)
    }
  }

  const loading = resource.id !== id || resource.loading
  const incident = resource.id === id ? resource.incident : null
  const activities = resource.id === id ? resource.activities : []
  const error = resource.id === id ? resource.error : ''

  if (loading) return <LoadingState label="Loading incident details…" />
  if (error || !incident) {
    return (
      <>
        <Link className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800" to="/incidents">
          <ArrowLeft size={14} /> Back to incidents
        </Link>
        <ErrorState message={error || 'Incident not found.'} onRetry={reload} />
      </>
    )
  }

  return (
    <>
      <Link className="mb-5 inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-800" to="/incidents">
        <ArrowLeft size={14} /> Back to incidents
      </Link>
      <PageHeader
        eyebrow={`Incident · ${incident._id.slice(-8)}`}
        title={incident.title}
        description={`Reported ${incident.createdAt ? new Date(incident.createdAt).toLocaleString() : 'date unavailable'}`}
        action={<StatusBadge value={incident.status} />}
      />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.8fr)]">
        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge value={incident.severity} />
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                {incident.service?.name || 'Service unavailable'}
              </span>
            </div>
            <h2 className="mt-5 text-sm font-semibold text-slate-900">Incident description</h2>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{incident.description}</p>
            <div className="mt-6 grid gap-4 border-t border-slate-100 pt-5 sm:grid-cols-3">
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400"><Clock3 size={12} /> Detected</p>
                <p className="mt-1.5 text-xs font-medium text-slate-700">{incident.detectedAt ? new Date(incident.detectedAt).toLocaleString() : '—'}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400"><UserRound size={12} /> Assignee</p>
                <p className="mt-1.5 text-xs font-medium text-slate-700">{incident.assignee?.name || 'Unassigned'}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-slate-400"><Clock3 size={12} /> Resolved</p>
                <p className="mt-1.5 text-xs font-medium text-slate-700">{incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : 'Not resolved'}</p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
              <span className="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-600"><History size={16} /></span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Activity timeline</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Recorded changes for this incident</p>
              </div>
            </div>
            {activities.length ? (
              <ol className="divide-y divide-slate-100 px-5">
                {activities.map((activity) => (
                  <li className="flex gap-3 py-4" key={activity._id}>
                    <span className="relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700">
                      <History size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-slate-800">
                        {activity.actor?.name || 'A team member'} {activity.action === 'incident.created' ? 'created this incident' : 'updated this incident'}
                      </p>
                      {activity.changes?.length > 0 && (
                        <p className="mt-1 text-xs text-slate-500">
                          Changed {activity.changes.map((change) => change.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)).join(', ')}
                        </p>
                      )}
                      <p className="mt-1.5 text-[10px] text-slate-400">{activity.createdAt ? new Date(activity.createdAt).toLocaleString() : '—'}</p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="px-5 py-8 text-center text-xs text-slate-500">No activity has been recorded yet.</p>
            )}
          </section>
        </div>

        <div className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-8 place-items-center rounded-lg bg-teal-50 text-teal-700"><FileText size={16} /></span>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Resolution</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">Update status and capture the outcome.</p>
              </div>
            </div>
            <form className="mt-5 space-y-4" onSubmit={saveUpdates}>
              {formError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{formError}</p>}
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">Status</span>
                <select
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
                  onChange={(event) => setStatus(event.target.value)}
                  value={status}
                >
                  {statusOptions.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-700">Resolution notes</span>
                <textarea
                  className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
                  maxLength={5000}
                  onChange={(event) => setResolutionNotes(event.target.value)}
                  rows={5}
                  value={resolutionNotes}
                />
              </label>
              <button className="w-full rounded-lg bg-[#14223a] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1d304d] disabled:opacity-60" disabled={saving} type="submit">
                {saving ? 'Saving…' : 'Save updates'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  )
}
