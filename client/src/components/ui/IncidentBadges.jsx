const severityStyles = {
  critical: 'bg-rose-50 text-rose-700 ring-rose-600/10',
  high: 'bg-orange-50 text-orange-700 ring-orange-600/10',
  medium: 'bg-amber-50 text-amber-700 ring-amber-600/10',
  low: 'bg-slate-100 text-slate-600 ring-slate-500/10',
}

const statusStyles = {
  open: 'bg-rose-50 text-rose-700',
  acknowledged: 'bg-amber-50 text-amber-700',
  investigating: 'bg-sky-50 text-sky-700',
  resolved: 'bg-teal-50 text-teal-700',
}

export function SeverityBadge({ value }) {
  const label = value ? `${value[0].toUpperCase()}${value.slice(1)}` : 'Unknown'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ring-1 ring-inset ${severityStyles[value] || severityStyles.low}`}>
      {label}
    </span>
  )
}

export function StatusBadge({ value }) {
  const label = value ? `${value[0].toUpperCase()}${value.slice(1)}` : 'Unknown'
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[value] || 'bg-slate-100 text-slate-600'}`}>
      {label}
    </span>
  )
}
