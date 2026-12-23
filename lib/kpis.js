import { DAY, HOUR, clock, date, fmt, names, plural, signed, sum, utilisation } from './data'

// Each card and its dialog use the same values and the same filtered rows.
function operations(model, x, history) {
  const stations = new Set(x.stopped.map(r => r.s.id)).size
  const hours = r => Math.floor((model.to - r.last.start) / HOUR)
  const charger = r => r.s.name + ' · ' + r.c.charger_id.split('-').at(-1)
  const bdt = n => fmt(n) + ' BDT'
  const sameWindow = index => history.map(row => row[index])
  const faultFilters = ['All', 'Open fault', 'No open fault']

  function idleRows(byRisk) {
    return x.stopped.map(r => ({
      station: r.s, title: charger(r), id: r.c.charger_id, fault: r.fault,
      group: r.fault ? 'Open fault' : 'No open fault',
      note: (r.fault ? names[r.fault.code] : 'No open fault') + ' · Last start ' + date(r.last.start),
      number: byRisk ? r.perDay : hours(r),
      text: byRisk ? fmt(r.perDay) + ' BDT/day' : fmt(hours(r)) + ' h',
      extra: byRisk && x.lost ? fmt(r.perDay / x.lost * 100, 1) + '% of risk' : '',
    })).sort((a,b) => b.number - a.number)
  }

  const checks = [
    ...x.stale.map(r => ({
      station: r.s, id: r.f.fault_id, fault: r.f, group: 'To verify',
      title: r.s.name + ' · ' + r.f.charger_id.split('-').at(-1),
      note: names[r.f.code] + ' · To verify',
      number: r.after, text: plural(r.after, 'start'),
    })),
    ...x.repeat.map(r => ({
      station: r.s, id: r.c.charger_id + r.code, group: 'Recurring',
      title: charger(r), note: names[r.code] + ' · Recurring',
      number: r.n, text: r.n + ' times',
    })),
  ]

  const change = history.at(-1)[2]
  const comparing = change != null
  const revenue = comparing
    ? x.moves.filter(r => r.diff !== 0).map(r => ({
        station: r.s, group: r.diff > 0 ? 'Gains' : 'Drops',
        number: Math.abs(r.diff), text: signed(r.diff) + ' BDT',
        tone: r.diff > 0 ? 'gain' : 'loss',
      }))
    : model.list.map(s => ({
        station: s, number: sum(s.sessions, 'Revenue'),
        text: bdt(sum(s.sessions, 'Revenue')),
      }))
  revenue.sort((a,b) => b.number - a.number)

  return [
    {
      id: 'idle', title: 'Idle chargers', icon: 'Stations', value: fmt(x.stopped.length),
      note: 'No starts for 48h+', trend: sameWindow(0), rows: idleRows(false),
      filters: faultFilters, column: 'Time idle', measure: 'Idle chargers',
      stats: [['Stations affected', stations], ['Longest idle', x.stopped.length ? fmt(Math.max(...x.stopped.map(hours))) + ' h' : '—']],
      hint: 'Previously active chargers with no new session for over 48 hours.',
    },
    {
      id: 'risk', title: 'Daily risk', icon: 'risk', value: fmt(x.lost),
      note: 'Est. BDT per day', trend: sameWindow(1), rows: idleRows(true),
      filters: faultFilters, column: 'Estimated risk', measure: 'Est. BDT/day',
      stats: [['Idle chargers', x.stopped.length], ['Stations affected', stations]],
      hint: 'Estimated from each idle charger’s average daily revenue over up to 14 days before its last start.',
    },
    {
      id: 'checks', title: 'Fault checks', icon: 'Faults', value: fmt(checks.length),
      note: x.stale.length + ' to verify · ' + x.repeat.length + ' recurring',
      trend: sameWindow(3), rows: checks, filters: ['All', 'To verify', 'Recurring'],
      column: 'Starts / repeats', measure: 'Checks',
      stats: [['To verify', x.stale.length], ['Recurring', x.repeat.length]],
      hint: 'Check for charging activity after a serious fault or repeated faults on the same charger.',
    },
    {
      id: 'change', title: comparing ? 'Revenue change' : 'Revenue', icon: 'earnings',
      value: comparing ? (change >= .05 ? '+' : '') + fmt(Math.abs(change) < .05 ? 0 : change, 1) + '%' : fmt(x.total),
      note: comparing ? 'vs previous period' : 'BDT · No baseline',
      trend: sameWindow(2), rows: revenue, tone: !comparing || Math.abs(change) < .05 ? '' : change > 0 ? 'gain' : 'loss',
      filters: comparing ? ['All', 'Gains', 'Drops'] : null,
      column: comparing ? 'Change' : 'Revenue', measure: comparing ? 'Change' : 'Revenue (BDT)',
      stats: comparing ? [['This period', bdt(x.total)], ['Prior period', bdt(x.prior)]]
        : [['Sessions', fmt(model.sessions.length)], ['Stations', model.list.length]],
      hint: comparing ? 'Station changes are ranked by the size of the difference from the preceding period.'
        : 'A complete prior period with revenue is unavailable. Figures show the selected period.',
    },
  ]
}

function sessions(model) {
  const dcIds = new Set(model.list.flatMap(s => s.chargers)
    .filter(c => c.type.startsWith('DC ')).map(c => c.charger_id))
  function averages(rows) {
    if (!rows.length) return {}
    let minutes = 0, dcCount = 0, revenue = 0
    for (const row of rows) {
      minutes += (row.stop - row.start) / 60000
      if (dcIds.has(row.charger_id)) dcCount++
      revenue += row.revenue_bdt
    }
    return {
      minutes: minutes / rows.length, dc: dcCount / rows.length * 100,
      revenue: revenue / rows.length, dcCount,
    }
  }

  const step = model.span === DAY ? HOUR : DAY
  const groups = Array.from({ length: model.span / step }, () => [])
  for (const row of model.sessions) {
    groups[Math.floor((row.start - model.from) / step)].push(row)
  }
  const timeline = groups.map(averages)
  const ticks = groups.map((_, i) => {
    const start = model.from + i * step
    return step === HOUR ? clock(start) : date(start)
  })
  const current = averages(model.sessions)
  const previous = model.canCompare ? averages(model.previous) : {}
  const stations = model.list.map(s => ({ station: s, ...averages(s.sessions), util: s.util }))
  const occupied = utilisation(model.list)
  const totalHours = model.count * model.span / HOUR
  const total = model.sessions.length

  function ranking(id, digits, unit) {
    return stations.filter(s => s[id] != null).map(s => ({
      station: s.station, number: s[id], text: fmt(s[id], digits) + unit,
      note: id === 'util' ? plural(s.station.chargers.length, 'charger') + ' · ' + s.station.area
        : (id === 'dc' ? fmt(s.dcCount) + ' DC / ' : '') + plural(s.station.sessions.length, 'session'),
    })).sort((a,b) => b.number - a.number || b.station.sessions.length - a.station.sessions.length)
  }

  function averageCard(id, title, icon, unit, digits, hint) {
    const prior = previous[id]
    const diff = prior == null || !total ? null : Number((current[id] - prior).toFixed(digits))
    return {
      id, title, icon, value: total ? fmt(current[id], digits) : '—', unit,
      note: diff == null ? 'No comparison' : (diff > 0 ? '+' : '') + fmt(diff, digits) + ' ' + unit + ' vs prior',
      ticks, trend: timeline.map(item => item[id]), rows: ranking(id, digits, ' ' + unit),
      measure: title, column: title, hint,
      stats: [['Prior period', prior == null ? '—' : fmt(prior, digits) + ' ' + unit], ['Sessions', fmt(total)]],
    }
  }

  return [
    {
      id: 'util', title: 'Utilisation', icon: 'gauge', value: fmt(occupied, 1) + '%',
      note: 'Across ' + plural(model.count, 'charger'), percent: occupied,
      rows: ranking('util', 1, '%'), column: 'Utilisation', measure: 'Time occupied',
      stats: [['Occupied hours', fmt(occupied / 100 * totalHours)], ['Installed hours', fmt(totalHours)]],
      hint: 'Occupied charger hours divided by installed charger hours. Overlapping time counts once.',
    },
    averageCard('minutes', 'Avg. session', 'clock', 'min', 1,
      'Mean duration of sessions that started during this period.'),
    {
      id: 'dc', title: 'DC session share', icon: 'power',
      value: total ? fmt(current.dc, 1) + '%' : '—',
      note: total ? fmt(current.dcCount) + ' DC · ' + fmt(total - current.dcCount) + ' AC' : 'No sessions',
      percent: current.dc, rows: ranking('dc', 1, '%'), measure: 'DC share', column: 'DC share',
      stats: [['DC sessions', fmt(current.dcCount || 0)], ['AC sessions', fmt(total - (current.dcCount || 0))]],
      hint: 'The share of session starts on DC chargers, including 50 kW and 120 kW units.',
    },
    averageCard('revenue', 'Revenue / session', 'PAYMENT_TERMINAL', 'BDT', 0,
      'Total charging revenue divided by the number of sessions started in this period.'),
  ]
}

export function buildKpis(model, insights, history) {
  return [...operations(model, insights, history), ...sessions(model)]
}
