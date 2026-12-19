import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  Layers3,
  ShieldAlert,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Link } from 'react-router-dom'
import { api, getApiError } from '../../lib/api.js'
import { fetchAllPages } from '../../lib/pagination.js'
import { EmptyState, ErrorState, LoadingState } from '../../components/ui/States.jsx'
import { PageHeader } from '../../components/ui/PageHeader.jsx'
import { SeverityBadge, StatusBadge } from '../../components/ui/IncidentBadges.jsx'
import { useAuth } from '../auth/useAuth.js'
import {
  getIncidentSummary,
  getMonthlyIncidentCounts,
  getRecentIncidents,
} from './metrics.js'

function MetricCard({ label, value, note, icon: Icon, tone }) {
  const tones = {
    teal: 'bg-teal-50 text-teal-700',
    rose: 'bg-rose-50 text-rose-700',
    amber: 'bg-amber-50 text-amber-700',
    slate: 'bg-slate-100 text-slate-700',
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}>
          <Icon size={17} />
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-1 text-[11px] text-slate-400">{note}</p>
    </article>
  )
}

export function OverviewPage() {
  const { user } = useAuth()
  const [data, setData] = useState({ incidents: [], services: [], activities: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      fetchAllPages('/incidents', 'incidents'),
      fetchAllPages('/services', 'services'),
      api.get('/activity', { params: { limit: 8 } }),
    ])
      .then(([incidents, services, activityResponse]) => {
        if (!active) return
        setData({
          incidents,
          services,
          activities: activityResponse.data.data.activities,
        })
      })
      .catch((requestError) => {
        if (active) setError(getApiError(requestError, 'Could not load overview data from the API.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  const summary = useMemo(
    () => getIncidentSummary(data.incidents, data.services),
    [data.incidents, data.services],
  )
  const monthlyIncidents = useMemo(() => getMonthlyIncidentCounts(data.incidents), [data.incidents])
  const recentIncidents = useMemo(() => getRecentIncidents(data.incidents), [data.incidents])

  const retry = useCallback(() => {
    setError('')
    setLoading(true)
    setReloadKey((current) => current + 1)
  }, [])

  if (loading) return <LoadingState label="Loading your reliability overview…" />
  if (error) return <ErrorState message={error} onRetry={retry} />

  const greetingName = user?.name?.split(' ')[0] || 'there'
  const firstName = user?.name || 'OpsBeacon user'

  return (
    <>
      <PageHeader
        eyebrow="Reliability overview"
        title={`Good to see you, ${greetingName}`}
        description="A clear view of the incidents and services in your workspace."
        action={
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-2 text-[11px] font-medium text-slate-600 shadow-sm">
            <span className="size-1.5 rounded-full bg-teal-500" />
            {firstName}’s workspace
          </span>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Unresolved incidents" value={summary.unresolvedIncidents} note="Not yet resolved" icon={ShieldAlert} tone="amber" />
        <MetricCard label="Critical unresolved" value={summary.criticalUnresolvedIncidents} note="Needs immediate attention" icon={CircleAlert} tone="rose" />
        <MetricCard label="Resolved incidents" value={summary.resolvedIncidents} note="Resolution recorded" icon={CheckCircle2} tone="teal" />
        <MetricCard label="Services tracked" value={summary.totalServices} note={`${summary.totalIncidents} incidents recorded`} icon={Layers3} tone="slate" />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(310px,0.8fr)]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Incident volume</h2>
              <p className="mt-1 text-xs text-slate-500">Incidents created over the last six months</p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold text-teal-700">
              <Activity size={12} /> API data
            </span>
          </div>
          {data.incidents.length ? (
            <div className="mt-5 h-[245px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyIncidents} margin={{ top: 8, right: 6, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incidentFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="#0d9488" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0d9488" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#eef2f6" strokeDasharray="3 5" vertical={false} />
                  <XAxis axisLine={false} tickLine={false} dataKey="label" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 12, borderColor: '#e2e8f0', fontSize: 12 }}
                    formatter={(value) => [value, 'Incidents']}
                  />
                  <Area type="monotone" dataKey="incidents" stroke="#0f766e" strokeWidth={2.5} fill="url(#incidentFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="No incident history yet" description="Incident trends will appear here after incidents are created." />
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Recent activity</h2>
              <p className="mt-1 text-xs text-slate-500">Latest recorded incident updates</p>
            </div>
            <Activity size={17} className="text-slate-400" />
          </div>
          {data.activities.length ? (
            <ol className="divide-y divide-slate-100 px-5">
              {data.activities.slice(0, 6).map((activity) => (
                <li className="flex gap-3 py-3.5" key={activity._id}>
                  <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-teal-50 text-teal-700">
                    <Activity size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link className="block truncate text-xs font-semibold text-slate-800 hover:text-teal-800" to={`/incidents/${activity.incident?._id}`}>
                      {activity.incident?.title || 'Incident activity'}
                    </Link>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {activity.actor?.name || 'A team member'} {activity.action === 'incident.created' ? 'created this incident' : 'updated this incident'}
                    </p>
                    <p className="mt-1 text-[10px] text-slate-400">
                      {activity.createdAt ? new Date(activity.createdAt).toLocaleString() : '—'}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState title="Nothing to report" description="Activity will appear when incidents are created or updated." />
          )}
        </section>
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Recent incidents</h2>
            <p className="mt-1 text-xs text-slate-500">Latest incidents reported in your workspace</p>
          </div>
          <Link className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800" to="/incidents">
            View all <ArrowRight size={14} />
          </Link>
        </div>
        {recentIncidents.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead className="bg-slate-50/80 text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3">Incident</th>
                  <th className="px-5 py-3">Severity</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Service</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentIncidents.map((incident) => (
                  <tr className="hover:bg-slate-50/70" key={incident._id}>
                    <td className="px-5 py-3.5">
                      <Link className="text-xs font-semibold text-slate-800 hover:text-teal-800" to={`/incidents/${incident._id}`}>{incident.title}</Link>
                      <p className="mt-1 max-w-sm truncate text-[11px] text-slate-500">{incident.description}</p>
                    </td>
                    <td className="px-5 py-3.5"><SeverityBadge value={incident.severity} /></td>
                    <td className="px-5 py-3.5"><StatusBadge value={incident.status} /></td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">{incident.service?.name || 'Service unavailable'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Your incident queue is clear"
            description="When an incident is reported, it will appear here with its severity and service."
            action={<Link className="text-xs font-semibold text-teal-700" to="/incidents">Open incidents</Link>}
          />
        )}
      </section>
      <p className="mt-4 flex items-center justify-end gap-1 text-[10px] text-slate-400">
        {summary.totalIncidents ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
        Metrics reflect records currently returned by the OpsBeacon API.
      </p>
    </>
  )
}
