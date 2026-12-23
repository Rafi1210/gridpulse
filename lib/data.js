// Clean the raw export once. All views use the same filter and calculations.
const fmt = (v, n = 0) =>
    v.toLocaleString('en-US', { maximumFractionDigits: n }),
  pad = (n) => String(n).padStart(2, '0')
const DAY = 86400000,
  HOUR = 3600000,
  time = (s) => Date.parse(s + 'Z'),
  iso = (t) => new Date(t).toISOString().slice(0, 10)
const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ],
  days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const date = (t) =>
    new Date(t).getUTCDate() + ' ' + months[new Date(t).getUTCMonth()],
  clock = (t) => new Date(t).toISOString().slice(11, 16)
function range(a, b) {
  let last = b - DAY
  return a === last
    ? date(a)
    : (date(a).split(' ')[1] === date(last).split(' ')[1]
        ? new Date(a).getUTCDate()
        : date(a)) +
        ' – ' +
        date(last)
}
const age = (t) =>
  t < 3600000
    ? Math.floor(t / 60000) + 'm'
    : t < DAY
      ? Math.floor(t / HOUR) + 'h'
      : Math.floor(t / DAY) + 'd'
const labels = ['Clear', 'Watch', 'High', 'Critical'],
  tints = ['#58e1bd', '#87baff', '#ffb454', '#ff7385']
const level = { low: 1, medium: 1, high: 2, critical: 3 },
  names = {
    NETWORK_LOSS: 'Network loss',
    OVERHEAT: 'Overheating',
    GROUND_FAULT: 'Ground fault',
    PAYMENT_TERMINAL: 'Payment terminal',
    CONNECTOR_FAULT: 'Connector fault',
  }
const value = (s, m) =>
  m === 'Revenue' ? (s.revenue_bdt ?? 0) : m === 'Energy' ? s.energy_kwh : 1
const amount = (v, m) =>
  fmt(v) + (m === 'Revenue' ? ' BDT' : m === 'Energy' ? ' kWh' : '')
function sum(rows, metric) {
  return rows.reduce((acc, x) => acc + value(x, metric), 0)
}
function utilisation(list) {
  const count = list.reduce((n, s) => n + s.chargers.length, 0)
  return count
    ? list.reduce((n, s) => n + s.chargers.length * s.util, 0) / count
    : 0
}
const signed = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + fmt(Math.abs(v))
const plural = (n, word) => n + ' ' + word + (n === 1 ? '' : 's')
const capital = (str) => str[0].toUpperCase() + str.slice(1)
function kilometres(a, b) {
  const rad = Math.PI / 180
  const h =
    Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) *
      Math.cos(b.lat * rad) *
      Math.sin(((a.lng - b.lng) * rad) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

function prepare(data) {
  let stations, areas, first, end
  const [a, b] = data.meta.period.split(' to ')
  first = time(a + 'T00:00:00')
  end = time(b + 'T00:00:00') + DAY
  const tickets = new Map(data.tickets.map((x) => [x.fault_id, x]))
  stations = data.stations.map((s) => ({
    ...s,
    id: s.station_id,
    chargers: data.chargers.filter((c) => c.station_id === s.station_id),
    sessions: [],
    faults: [],
  }))
  const index = new Map(stations.map((s) => [s.id, s])),
    seen = new Set()
  for (const s of data.sessions) {
    if (seen.has(s.session_id)) continue
    seen.add(s.session_id)
    const start = time(s.start),
      stop = time(s.end)
    if (stop <= start || s.energy_kwh <= 0) continue
    const station = index.get(s.station_id)
    // Missing revenue: every complete row equals kWh × station price, so rebuild it.
    const revenue_bdt =
      s.revenue_bdt ??
      Math.round(s.energy_kwh * station.price_per_kwh_bdt * 100) / 100
    station.sessions.push({ ...s, revenue_bdt, start, stop })
  }
  for (const f of data.faults)
    index.get(f.station_id).faults.push({
      ...f,
      start: time(f.reported_at),
      stop: f.resolved_at ? time(f.resolved_at) : Infinity,
      ticket: tickets.get(f.fault_id),
      rank: level[f.severity],
    })
  for (const s of stations) s.sessions.sort((a, b) => b.start - a.start)
  areas = ['All areas', ...new Set(stations.map((s) => s.area).sort())]
  return { stations, areas, first, end }
}
// Merge overlapping sessions by charger. Occupied time and recorded starts answer different questions.
function occupancy(s, from, to) {
  let total = 0
  for (const c of s.chargers) {
    let edge = from
    for (let i = s.sessions.length - 1; i >= 0; i--) {
      let x = s.sessions[i]
      if (x.start >= to) break
      if (x.charger_id !== c.charger_id || x.stop <= edge) continue
      total += Math.min(x.stop, to) - Math.max(edge, x.start)
      edge = Math.min(x.stop, to)
    }
  }
  return (100 * total) / (s.chargers.length * (to - from))
}
const priority = (a, b) =>
  b.rank - a.rank ||
  Number(!!a.ticket) - Number(!!b.ticket) ||
  a.start - b.start
function select(source, selection) {
  const { stations, first } = source
  const { from, to, area } = selection,
    span = to - from,
    prev = from - span
  const list = stations
    .filter((s) => area === 'All areas' || s.area === area)
    .map((s) => {
      const sessions = s.sessions.filter((x) => x.start >= from && x.start < to)
      const previous = s.sessions.filter(
        (x) => x.start >= prev && x.start < from,
      )
      const faults = s.faults.filter((x) => x.start < to && x.stop > from)
      const open = faults.filter((x) => x.stop >= to).sort(priority)
      const last = s.sessions.find((x) => x.start < to),
        silent = to - first >= 3 * DAY && (!last || last.start < to - 3 * DAY)
      const rank = open[0]?.rank || 0
      return {
        ...s,
        sessions,
        previous,
        open,
        faults,
        rank,
        silent,
        last,
        util: occupancy(s, from, to),
      }
    })
  list.sort(
    (a, b) =>
      b.rank - a.rank ||
      Number(b.silent) - Number(a.silent) ||
      Number(!!a.open[0]?.ticket) - Number(!!b.open[0]?.ticket) ||
      b.open.length - a.open.length ||
      (a.open[0]?.start || 0) - (b.open[0]?.start || 0) ||
      a.name.localeCompare(b.name),
  )
  return {
    list,
    from,
    to,
    span,
    prev,
    canCompare: prev >= first,
    open: list.filter((x) => x.rank),
    sessions: list.flatMap((s) => s.sessions),
    previous: list.flatMap((s) => s.previous),
    faults: list.flatMap((s) => s.faults),
    count: list.reduce((n, s) => n + s.chargers.length, 0),
  }
}

function insights(source, data) {
  const { stations, first } = source
  const { list, from, to, canCompare } = data
  const stopped = [],
    stale = [],
    repeat = []
  for (const s of list) {
    const all = stations.find((x) => x.id === s.id).sessions // newest first
    for (const c of s.chargers) {
      const own = all.filter(
        (x) => x.charger_id === c.charger_id && x.start < to,
      )
      const last = own[0]
      if (last && to - last.start > 2 * DAY) {
        const since = Math.max(first, last.start - 14 * DAY)
        const base = own.filter((x) => x.start >= since)
        const days = (last.start - since) / DAY
        if (days >= 7 && base.length / days >= 1.5)
          stopped.push({
            s,
            c,
            last,
            perDay: base.reduce((n, x) => n + (x.revenue_bdt ?? 0), 0) / days,
            fault: s.open.find((f) => f.charger_id === c.charger_id),
          })
      }
      const mine = s.faults.filter((f) => f.charger_id === c.charger_id)
      for (const code of new Set(mine.map((f) => f.code))) {
        const n = mine.filter((f) => f.code === code).length
        if (n > 1) repeat.push({ s, c, code, n })
      }
    }
    for (const f of s.open) {
      const after = own2(all, f, to)
      if (f.rank >= 2 && after >= 3) stale.push({ s, f, after })
    }
  }
  stopped.sort((a, b) => b.perDay - a.perDay)
  stale.sort((a, b) => b.f.rank - a.f.rank || b.after - a.after)
  repeat.sort((a, b) => b.n - a.n)
  const rev = (rows) => rows.reduce((n, x) => n + (x.revenue_bdt ?? 0), 0)
  const areaMoves = canCompare
    ? [...new Set(list.map((s) => s.area))]
        .map((area) => {
          const group = list.filter((s) => s.area === area)
          return {
            area,
            diff: group.reduce(
              (n, s) => n + rev(s.sessions) - rev(s.previous),
              0,
            ),
          }
        })
        .sort((a, b) => b.diff - a.diff)
    : []
  const moves = canCompare
    ? list
        .map((s) => ({ s, diff: rev(s.sessions) - rev(s.previous) }))
        .sort((a, b) => b.diff - a.diff)
    : []
  const total = rev(data.sessions),
    prior = rev(data.previous)
  return {
    stopped,
    stale,
    repeat,
    areaMoves,
    moves,
    total,
    prior,
    lost: stopped.reduce((n, x) => n + x.perDay, 0),
  }
}
// Starts on a charger more than a day after its fault was logged.
const own2 = (all, f, to) =>
  all.filter(
    (x) =>
      x.charger_id === f.charger_id && x.start > f.start + DAY && x.start < to,
  ).length

function kpiValues(x, data) {
  return [
    x.stopped.length,
    x.lost,
    data.canCompare && x.prior ? 100 * (x.total / x.prior - 1) : null,
    x.stale.length + x.repeat.length,
  ]
}
function kpiHistory(source, model, state, current) {
  const { first } = source
  const points = []
  for (let d = Math.min(6, model.span / DAY - 1); d > 0; d--) {
    const from = model.from - d * DAY
    if (from < first) continue
    const sample = select(source, {
      area: state.area,
      from,
      to: model.to - d * DAY,
    })
    points.push(kpiValues(insights(source, sample), sample))
  }
  points.push(kpiValues(current, model))
  return points
}

export {
  fmt,
  pad,
  DAY,
  HOUR,
  time,
  iso,
  months,
  days,
  date,
  clock,
  range,
  age,
  labels,
  tints,
  level,
  names,
  value,
  amount,
  sum,
  utilisation,
  signed,
  plural,
  capital,
  kilometres,
  prepare,
  occupancy,
  priority,
  select,
  insights,
  kpiHistory,
}
