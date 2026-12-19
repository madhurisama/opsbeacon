const STATUS_ORDER = ['open', 'acknowledged', 'investigating', 'resolved']
const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low']

export function getIncidentSummary(incidents, services) {
  return {
    totalIncidents: incidents.length,
    unresolvedIncidents: incidents.filter((incident) => incident.status !== 'resolved').length,
    criticalUnresolvedIncidents: incidents.filter(
      (incident) => incident.severity === 'critical' && incident.status !== 'resolved',
    ).length,
    resolvedIncidents: incidents.filter((incident) => incident.status === 'resolved').length,
    totalServices: services.length,
  }
}

export function getMonthlyIncidentCounts(incidents, now = new Date()) {
  const months = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1)
    return {
      year: date.getFullYear(),
      month: date.getMonth(),
      label: new Intl.DateTimeFormat(undefined, { month: 'short' }).format(date),
      incidents: 0,
    }
  })

  incidents.forEach((incident) => {
    if (!incident.createdAt) return
    const createdAt = new Date(incident.createdAt)
    const month = months.find(
      (entry) => entry.year === createdAt.getFullYear() && entry.month === createdAt.getMonth(),
    )
    if (month) month.incidents += 1
  })

  return months
}

export function getSeverityCounts(incidents) {
  return SEVERITY_ORDER.map((severity) => ({
    name: severity[0].toUpperCase() + severity.slice(1),
    count: incidents.filter((incident) => incident.severity === severity).length,
  }))
}

export function getStatusCounts(incidents) {
  return STATUS_ORDER.map((status) => ({
    name: status[0].toUpperCase() + status.slice(1),
    value: incidents.filter((incident) => incident.status === status).length,
  }))
}

export function getServiceImpact(incidents, services) {
  const namesById = new Map(services.map((service) => [service._id, service.name]))
  const counts = new Map()

  incidents.forEach((incident) => {
    if (incident.status === 'resolved') return
    const serviceId = typeof incident.service === 'string' ? incident.service : incident.service?._id
    const name =
      (typeof incident.service === 'object' && incident.service?.name) ||
      namesById.get(serviceId) ||
      'Unlinked service'
    counts.set(name, (counts.get(name) || 0) + 1)
  })

  return [...counts.entries()]
    .map(([name, unresolvedIncidents]) => ({ name, unresolvedIncidents }))
    .sort((left, right) => right.unresolvedIncidents - left.unresolvedIncidents)
    .slice(0, 6)
}

export function getRecentIncidents(incidents, count = 5) {
  return [...incidents]
    .sort((left, right) => new Date(right.createdAt || 0) - new Date(left.createdAt || 0))
    .slice(0, count)
}
