import { useEffect, useMemo, useState } from 'react'
import { CirclePlus, Search, ShieldAlert } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, getApiError } from '../../lib/api.js'
import { fetchAllPages } from '../../lib/pagination.js'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Modal } from '../../components/ui/Modal.jsx'
import { SeverityBadge, StatusBadge } from '../../components/ui/IncidentBadges.jsx'
import { IncidentForm } from './IncidentForm.jsx'

const severityOptions = ['critical', 'high', 'medium', 'low']
const statusOptions = ['open', 'acknowledged', 'investigating', 'resolved']

export function IncidentsPage() {
  const [incidents, setIncidents] = useState([])
  const [services, setServices] = useState([])
  const [filters, setFilters] = useState({ severity: '', status: '', service: '' })
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    const params = Object.fromEntries(
      Object.entries(filters).filter(([, value]) => Boolean(value)),
    )
    Promise.all([
        fetchAllPages('/incidents', 'incidents', params),
        fetchAllPages('/services', 'services'),
      ])
      .then(([incidentRows, serviceRows]) => {
        if (!active) return
        setIncidents(incidentRows)
        setServices(serviceRows)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load incidents from the API.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters, refreshKey])

  function reload() {
    setError('')
    setLoading(true)
    setRefreshKey((current) => current + 1)
  }

  function updateFilter(key, value) {
    if (filters[key] === value) return
    setError('')
    setLoading(true)
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const visibleIncidents = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return incidents
    return incidents.filter((incident) => {
      const serviceName = typeof incident.service === 'string' ? '' : incident.service?.name
      return [incident.title, incident.description, serviceName]
        .some((value) => value?.toLowerCase().includes(query))
    })
  }, [incidents, search])

  async function createIncident(values) {
    setSaving(true)
    setFormError('')
    try {
      await api.post('/incidents', values)
      setModalOpen(false)
      reload()
    } catch (requestError) {
      setFormError(getApiError(requestError, 'Could not create this incident.'))
    } finally {
      setSaving(false)
    }
  }

  const selectClass = 'rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10'

  return (
    <>
      <PageHeader
        eyebrow="Incident response"
        title="Incidents"
        description="Review, filter, and resolve incidents from your services."
        action={
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-[#14223a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1d304d] disabled:opacity-50"
            disabled={!services.length}
            onClick={() => {
              setFormError('')
              setModalOpen(true)
            }}
            type="button"
          >
            <CirclePlus size={16} />
            New incident
          </button>
        }
      />

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by severity"
              className={selectClass}
              onChange={(event) => updateFilter('severity', event.target.value)}
              value={filters.severity}
            >
              <option value="">All severities</option>
              {severityOptions.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
            </select>
            <select
              aria-label="Filter by status"
              className={selectClass}
              onChange={(event) => updateFilter('status', event.target.value)}
              value={filters.status}
            >
              <option value="">All statuses</option>
              {statusOptions.map((value) => <option key={value} value={value}>{value[0].toUpperCase() + value.slice(1)}</option>)}
            </select>
            <select
              aria-label="Filter by service"
              className={selectClass}
              onChange={(event) => updateFilter('service', event.target.value)}
              value={filters.service}
            >
              <option value="">All services</option>
              {services.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}
            </select>
          </div>
          <label className="relative block sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              aria-label="Search incidents"
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-xs outline-none placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search title or description"
              value={search}
            />
          </label>
        </div>

        {error && !loading && <div className="p-4"><ErrorState message={error} onRetry={reload} /></div>}
        {loading ? (
          <LoadingState label="Loading incidents…" />
        ) : error ? null : visibleIncidents.length === 0 ? (
          <EmptyState
            title={incidents.length ? 'No incidents match these filters' : 'No incidents yet'}
            description={incidents.length ? 'Try adjusting your filters or search terms.' : 'Create an incident to start tracking response and resolution.'}
            action={incidents.length === 0 && services.length === 0 ? (
              <Link className="text-xs font-semibold text-teal-700 hover:text-teal-800" to="/services">Create a service first</Link>
            ) : null}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Reported</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleIncidents.map((incident) => (
                  <tr className="transition hover:bg-slate-50/70" key={incident._id}>
                    <td className="px-5 py-4">
                      <Link className="group flex items-start gap-3" to={`/incidents/${incident._id}`}>
                        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500 group-hover:bg-teal-50 group-hover:text-teal-700">
                          <ShieldAlert size={15} />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-slate-800 group-hover:text-teal-800">{incident.title}</span>
                          <span className="mt-1 block max-w-sm truncate text-xs text-slate-500">{incident.description}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-5 py-4"><SeverityBadge value={incident.severity} /></td>
                    <td className="px-5 py-4"><StatusBadge value={incident.status} /></td>
                    <td className="px-5 py-4 text-xs font-medium text-slate-600">{incident.service?.name || 'Service unavailable'}</td>
                    <td className="px-5 py-4 text-xs text-slate-500">{incident.createdAt ? new Date(incident.createdAt).toLocaleString() : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && !error && visibleIncidents.length > 0 && (
          <div className="border-t border-slate-100 px-5 py-3 text-[11px] text-slate-400">
            Showing {visibleIncidents.length} incident{visibleIncidents.length === 1 ? '' : 's'}
          </div>
        )}
      </section>

      {modalOpen && (
        <Modal title="Create incident" onClose={() => setModalOpen(false)} size="max-w-2xl">
          <IncidentForm
            busy={saving}
            error={formError}
            onCancel={() => setModalOpen(false)}
            onSubmit={createIncident}
            services={services}
          />
        </Modal>
      )}
    </>
  )
}
