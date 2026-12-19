import { useState } from 'react'

export function IncidentForm({ services, busy, error, onCancel, onSubmit }) {
  const [values, setValues] = useState({
    title: '',
    description: '',
    severity: 'medium',
    serviceId: services[0]?._id || '',
  })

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
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Incident title</span>
        <input
          autoFocus
          className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
          maxLength={200}
          minLength={1}
          onChange={(event) => update('title', event.target.value)}
          required
          value={values.title}
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-xs font-semibold text-slate-700">Description</span>
        <textarea
          className="w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
          maxLength={10000}
          minLength={1}
          onChange={(event) => update('description', event.target.value)}
          required
          rows={4}
          value={values.description}
        />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Severity</span>
          <select
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            onChange={(event) => update('severity', event.target.value)}
            value={values.severity}
          >
            {['low', 'medium', 'high', 'critical'].map((severity) => (
              <option key={severity} value={severity}>{severity[0].toUpperCase() + severity.slice(1)}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-slate-700">Affected service</span>
          <select
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-500/10"
            onChange={(event) => update('serviceId', event.target.value)}
            required
            value={values.serviceId}
          >
            {services.map((service) => <option key={service._id} value={service._id}>{service.name}</option>)}
          </select>
        </label>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <button className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50" onClick={onCancel} type="button">
          Cancel
        </button>
        <button className="rounded-lg bg-[#14223a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1d304d] disabled:opacity-60" disabled={busy} type="submit">
          {busy ? 'Creating…' : 'Create incident'}
        </button>
      </div>
    </form>
  )
}
