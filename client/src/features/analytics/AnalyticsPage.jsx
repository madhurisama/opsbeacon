import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChartNoAxesCombined } from 'lucide-react'
import { fetchAllPages } from '../../lib/pagination.js'
import { getApiError } from '../../lib/api.js'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import {
  getMonthlyIncidentCounts,
  getServiceImpact,
  getSeverityCounts,
  getStatusCounts,
} from '../dashboard/metrics.js'

const statusColors = ['#d97706', '#0284c7', '#6366f1', '#0f766e']
const severityColors = ['#e11d48', '#ea580c', '#d97706', '#64748b']

function ChartCard({ title, description, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
      {children}
    </section>
  )
}

function ChartEmpty({ incidents }) {
  return incidents.length ? (
    <div className="grid h-[250px] place-items-center text-center text-xs text-slate-500">
      No matching records for this breakdown.
    </div>
  ) : (
    <EmptyState title="No incident data yet" description="Charts will populate from incidents as your workspace records response activity." />
  )
}

export function AnalyticsPage() {
  const [incidents, setIncidents] = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAllPages('/incidents', 'incidents'),
      fetchAllPages('/services', 'services'),
    ])
      .then(([incidentRows, serviceRows]) => {
        if (!active) return
        setIncidents(incidentRows)
        setServices(serviceRows)
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load analytics from the API.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  const trend = useMemo(() => getMonthlyIncidentCounts(incidents), [incidents])
  const severities = useMemo(() => getSeverityCounts(incidents), [incidents])
  const statuses = useMemo(() => getStatusCounts(incidents), [incidents])
  const serviceImpact = useMemo(() => getServiceImpact(incidents, services), [incidents, services])
  const retry = useCallback(() => {
    setError('')
    setLoading(true)
    setReloadKey((current) => current + 1)
  }, [])

  if (loading) return <LoadingState label="Calculating analytics from API records…" />
  if (error) return <ErrorState message={error} onRetry={retry} />

  return (
    <>
      <PageHeader
        eyebrow="Reliability insights"
        title="Analytics"
        description="Explore incident volume, severity, status, and service impact from your records."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-600 shadow-sm">
            <ChartNoAxesCombined size={14} className="text-teal-700" />
            {incidents.length} incident records
          </span>
        }
      />

      {incidents.length === 0 && (
        <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-600">
          No incident records are available yet. The charts below remain empty until incidents are created through the API.
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard title="Incident volume" description="Reported incidents by creation month">
          {incidents.length ? (
            <div className="mt-5 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" strokeDasharray="3 5" vertical={false} />
                  <XAxis axisLine={false} tickLine={false} dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                  <Line type="monotone" dataKey="incidents" stroke="#0f766e" strokeWidth={2.5} dot={{ r: 3, fill: '#0f766e' }} activeDot={{ r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty incidents={incidents} />}
        </ChartCard>

        <ChartCard title="Severity distribution" description="Incident count across the recorded severity levels">
          {incidents.length ? (
            <div className="mt-5 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={severities} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" strokeDasharray="3 5" horizontal={false} />
                  <XAxis allowDecimals={false} axisLine={false} tickLine={false} type="number" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} type="category" dataKey="name" width={72} tick={{ fill: '#64748b', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="count" name="Incidents" radius={[0, 5, 5, 0]} barSize={18}>
                    {severities.map((entry, index) => <Cell key={entry.name} fill={severityColors[index]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <ChartEmpty incidents={incidents} />}
        </ChartCard>

        <ChartCard title="Status breakdown" description="Current incident state from the API">
          {incidents.length ? (
            <div className="mt-5 flex min-h-[260px] flex-col items-center justify-center gap-4 sm:flex-row">
              <div className="h-[240px] w-full max-w-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statuses} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} stroke="none">
                      {statuses.map((entry, index) => <Cell key={entry.name} fill={statusColors[index]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid w-full max-w-[180px] grid-cols-2 gap-3 sm:grid-cols-1">
                {statuses.map((entry, index) => (
                  <div className="flex items-center justify-between gap-3 text-xs" key={entry.name}>
                    <span className="flex items-center gap-2 text-slate-500">
                      <span className="size-2 rounded-full" style={{ backgroundColor: statusColors[index] }} />
                      {entry.name}
                    </span>
                    <span className="font-semibold text-slate-800">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : <ChartEmpty incidents={incidents} />}
        </ChartCard>

        <ChartCard title="Unresolved incidents by service" description="Services ranked by their current count of unresolved incidents">
          {incidents.length ? serviceImpact.length ? (
            <div className="mt-5 h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={serviceImpact} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" strokeDasharray="3 5" vertical={false} />
                  <XAxis axisLine={false} tickLine={false} dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="unresolvedIncidents" name="Unresolved incidents" fill="#0f766e" radius={[5, 5, 0, 0]} barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="grid h-[250px] place-items-center text-center text-xs text-slate-500">No unresolved incidents are linked to services.</div> : <ChartEmpty incidents={incidents} />}
        </ChartCard>
      </div>
      <p className="mt-4 text-right text-[10px] text-slate-400">
        Analytics are calculated from the incident and service records returned by your API.
      </p>
    </>
  )
}
