import { useEffect, useMemo, useState } from 'react'
import { Activity, CirclePlus, Pencil, Server, Trash2 } from 'lucide-react'
import { api, getApiError } from '../../lib/api.js'
import { fetchAllPages } from '../../lib/pagination.js'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { Modal } from '../../components/ui/Modal.jsx'

const initialForm = { name: '', description: '' }

function ServiceForm({ initialValue, busy, onCancel, onSubmit, error }) {
  const [values, setValues] = useState(initialValue || initialForm)

  function update(field, value) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit(values)
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Service name</span>
        <input
          autoFocus
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
          maxLength={120}
          minLength={1}
          onChange={(event) => update('name', event.target.value)}
          required
          value={values.name}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Description</span>
        <textarea
          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
          maxLength={2000}
          onChange={(event) => update('description', event.target.value)}
          rows={3}
          value={values.description || ''}
        />
      </label>
      <div className="flex justify-end gap-2 pt-2">
        <button className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50" onClick={onCancel} type="button">
          Cancel
        </button>
        <button className="rounded-lg bg-[#14223a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d304d] disabled:opacity-60" disabled={busy} type="submit">
          {busy ? 'Saving…' : initialValue ? 'Save changes' : 'Create service'}
        </button>
      </div>
    </form>
  )
}

export function ServicesPage() {
  const [services, setServices] = useState([])
  const [incidents, setIncidents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(null)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAllPages('/services', 'services'),
      fetchAllPages('/incidents', 'incidents'),
    ])
      .then(([serviceRows, incidentRows]) => {
        if (!active) return
        setServices(serviceRows)
        setIncidents(incidentRows)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load services from the API.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [refreshKey])

  function reload() {
    setError('')
    setLoading(true)
    setRefreshKey((current) => current + 1)
  }

  const activeByService = useMemo(() => {
    const counts = new Map()
    incidents.forEach((incident) => {
      const serviceId = typeof incident.service === 'string' ? incident.service : incident.service?._id
      if (serviceId && incident.status !== 'resolved') {
        counts.set(serviceId, (counts.get(serviceId) || 0) + 1)
      }
    })
    return counts
  }, [incidents])

  async function saveService(values) {
    setSaving(true)
    setFormError('')
    try {
      if (modal.service) {
        await api.patch(`/services/${modal.service._id}`, values)
      } else {
        await api.post('/services', values)
      }
      setModal(null)
      reload()
    } catch (requestError) {
      setFormError(getApiError(requestError, 'Could not save this service.'))
    } finally {
      setSaving(false)
    }
  }

  async function deleteService(service) {
    if (!window.confirm(`Delete "${service.name}"?`)) return
    try {
      await api.delete(`/services/${service._id}`)
      reload()
    } catch (requestError) {
      setError(getApiError(requestError, 'Could not delete this service.'))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Service catalog"
        title="Services"
        description="Keep ownership and incident context for the services your team operates."
        action={
          <button
            className="inline-flex items-center gap-2 rounded-xl bg-[#14223a] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1d304d]"
            onClick={() => {
              setFormError('')
              setModal({ service: null })
            }}
            type="button"
          >
            <CirclePlus size={16} />
            Add service
          </button>
        }
      />

      {error && !loading && <div className="mb-4"><ErrorState message={error} onRetry={reload} /></div>}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Your services</h2>
            <p className="mt-1 text-xs text-slate-500">{services.length} service{services.length === 1 ? '' : 's'} in your workspace</p>
          </div>
          <span className="grid size-9 place-items-center rounded-xl bg-teal-50 text-teal-700">
            <Server size={17} />
          </span>
        </div>
        {loading ? (
          <LoadingState label="Loading your services…" />
        ) : error ? null : services.length === 0 ? (
          <EmptyState
            title="No services yet"
            description="Add a service to connect ownership with the incidents affecting it."
            action={
              <button
                className="rounded-lg bg-[#14223a] px-4 py-2 text-xs font-semibold text-white"
                onClick={() => setModal({ service: null })}
                type="button"
              >
                Add your first service
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">Service</th>
                  <th className="px-5 py-3">Incident status</th>
                  <th className="px-5 py-3">Created</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((service) => {
                  const activeCount = activeByService.get(service._id) || 0
                  return (
                    <tr className="transition hover:bg-slate-50/70" key={service._id}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 place-items-center rounded-xl bg-slate-100 text-slate-600">
                            <Server size={16} />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-slate-800">{service.name}</span>
                            <span className="mt-0.5 block max-w-md truncate text-xs text-slate-500">{service.description || 'No description'}</span>
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-semibold ${activeCount ? 'bg-amber-50 text-amber-700' : 'bg-teal-50 text-teal-700'}`}>
                          <Activity size={12} />
                          {activeCount ? `${activeCount} unresolved incident${activeCount === 1 ? '' : 's'}` : 'No unresolved incidents'}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {service.createdAt ? new Date(service.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-1">
                          <button
                            aria-label={`Edit ${service.name}`}
                            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            onClick={() => {
                              setFormError('')
                              setModal({ service })
                            }}
                            type="button"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            aria-label={`Delete ${service.name}`}
                            className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            onClick={() => deleteService(service)}
                            type="button"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modal && (
        <Modal title={modal.service ? 'Edit service' : 'Add service'} onClose={() => setModal(null)}>
          <ServiceForm
            error={formError}
            initialValue={modal.service}
            busy={saving}
            onCancel={() => setModal(null)}
            onSubmit={saveService}
          />
        </Modal>
      )}
    </>
  )
}
