import { useState } from 'react'
import EvChargingScene from './EnergyWave'
import { Icon, ChargerArt } from './Graphics'
import { priorityIcon } from '../lib/markup'
import {
  fmt,
  pad,
  DAY,
  date,
  range,
  age,
  labels,
  tints,
  names,
  days,
  sum,
  amount,
  utilisation,
  signed,
  plural,
} from '../lib/data'

export function Info() {
  return (
    <button
      className="info"
      aria-label="How these figures are calculated"
      data-act="guide"
    >
      <Icon name="info" />
    </button>
  )
}

export function Badge({ rank, title = labels[rank] }) {
  return (
    <span className={'badge ' + labels[rank].toLowerCase()}>
      <Icon name={priorityIcon(rank, title)} />
      {title}
    </span>
  )
}

export function Empty({ title, description = '', reset = false }) {
  return (
    <div className="blank">
      <h3>{title}</h3>
      <p>{description}</p>
      {reset && (
        <button className="link" data-act="reset">
          Reset filters
        </button>
      )}
    </div>
  )
}

export function Segments({ items, selected, attribute }) {
  return (
    <div className="seg">
      {items.map((item) => (
        <button
          key={item}
          {...{ ['data-' + attribute]: item }}
          aria-pressed={selected === item}
        >
          {item}
        </button>
      ))}
    </div>
  )
}

export function StationButton({ station }) {
  return (
    <button data-st={station.id} className="stationBtn">
      {station.name}
    </button>
  )
}

export function Briefing({ model, insights }) {
  const x = insights
  const next = x.stopped[0]?.s || model.open[0]
  const change = x.prior ? (x.total / x.prior - 1) * 100 : null
  if (change === null && !x.stopped.length && !next) return null
  return (
    <p className="brief">
      {change !== null && (
        <>
          Revenue is{' '}
          <b>
            {change >= 0 ? 'up' : 'down'} {fmt(Math.abs(change), 1)}%
          </b>{' '}
          on the previous period.{' '}
        </>
      )}
      {x.stopped.length > 0 && (
        <>
          <b>{plural(x.stopped.length, 'charger')}</b>{' '}
          {x.stopped.length === 1 ? 'has' : 'have'} had no starts for 48 hours,
          normally worth about <b>{fmt(x.lost)} BDT a day</b>.{' '}
        </>
      )}
      {next && (
        <>
          Check{' '}
          <button className="briefLink" data-st={next.id}>
            {next.name}
          </button>{' '}
          first.
        </>
      )}
    </p>
  )
}

export function Health({ model }) {
  const { list, to } = model
  const counts = labels.map((_, i) => list.filter((s) => s.rank === i).length)
  return (
    <section className="card health">
      <ChargerArt />
      <h2>
        <Icon name="pulse" />
        Network health <Info />
      </h2>
      <div className="healthMain">
        <b>{counts[0]}</b>
        <span>/ {list.length}</span>
        <p>Stations clear of faults</p>
        <small>As of {date(to - DAY)}, 23:59</small>
      </div>
      <div className="slats" aria-label="Stations by severity">
        {[...list].reverse().map((s, i) => (
          <button
            key={s.id}
            tabIndex={i === 0 ? 0 : -1}
            data-st={s.id}
            style={{ '--tint': tints[s.rank], '--i': i }}
            data-tip={s.name + ' · ' + labels[s.rank]}
            aria-label={s.name + ', ' + labels[s.rank]}
          />
        ))}
      </div>
      <div className="statusKey">
        {labels.map((label, i) => (
          <button key={label} data-level={label}>
            <span>
              <i className="dot" style={{ '--tint': tints[i] }} />
              {label}
            </span>
            <strong>{counts[i]}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}

export function Dispatch({ model }) {
  const { open, to } = model
  const active = model.faults.filter((f) => f.stop >= to)
  const missing = active.filter((f) => !f.ticket)
  const links = [
    ['Open faults', active.length, 'Open', 'Faults'],
    ['No ticket', missing.length, 'No ticket', 'ticket'],
    [
      'Critical, no ticket',
      missing.filter((f) => f.rank === 3).length,
      'Urgent',
      'alarm',
    ],
  ]
  return (
    <section className="card dispatch">
      <div className="title">
        <h2>
          Dispatch priority <Info />
        </h2>
        {open.length ? (
          <button className="link" data-status="Attention">
            View all {open.length} <Icon name="go" />
          </button>
        ) : (
          <button className="link" data-page="Stations">
            All stations <Icon name="go" />
          </button>
        )}
      </div>
      {open.length ? (
        <div className="twrap">
          <table>
            <thead>
              <tr>
                <th>Station</th>
                <th>Priority</th>
                <th className="nFaults">Faults</th>
                <th className="age">Age</th>
                <th>Technician</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {open.slice(0, 3).map((s) => {
                const f = s.open[0]
                const desc =
                  names[f.code] + (s.silent ? ' · No starts in 72h' : '')
                return (
                  <tr key={s.id} data-st={s.id}>
                    <td className="station">
                      <div className="flex">
                        <span className="faultIcon">
                          <Icon name={f.code} />
                        </span>
                        <div>
                          <StationButton station={s} />
                          <small>{desc}</small>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge rank={s.rank} />
                    </td>
                    <td className="nFaults">{s.open.length}</td>
                    <td className="age">{age(to - f.start)}</td>
                    <td className="desk">
                      {f.ticket?.technician || 'Unassigned'}
                    </td>
                    <td className="rowGeo">
                      <button
                        aria-label={'Locate ' + s.name + ' on map'}
                        data-findpin={s.id}
                        data-tip="Locate on map"
                      >
                        <Icon name="pin" />
                      </button>
                      <Icon name="next" />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty
          title="All stations clear"
          description="No open faults at the end of this period."
        />
      )}
      <div className="shortcutRow">
        {links.map(([label, count, filter, glyph], index) => (
          <button
            key={label}
            data-queue={filter}
            className={index === 2 && count ? 'urgentLink' : ''}
          >
            <Icon name={glyph} />
            <b>{count}</b>
            <span>{label}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Delta({ now, prior }) {
  if (!prior) return null
  const diff = (now / prior - 1) * 100
  const flat = Math.abs(diff) < 0.05
  return (
    <span
      className={'delta ' + (flat ? 'flat' : diff > 0 ? 'up' : 'down')}
      aria-label={fmt(diff, 1) + ' percent change'}
    >
      {!flat && <Icon name={diff > 0 ? 'upR' : 'downR'} />}
      {fmt(Math.abs(diff), 1)}%
    </span>
  )
}

export function Performance({ model, state, chart }) {
  const { canCompare, from, to, span, prev } = model
  const units = { Revenue: 'BDT', Energy: 'kWh', Sessions: '' }
  const metrics = ['Revenue', 'Sessions', 'Energy']
  return (
    <section className="card pad performance">
      <div className="title">
        <h2>
          Performance <Info />
        </h2>
        <div className="legend">
          <span>
            <i />
            {range(from, to)}
          </span>
          {chart.old ? (
            <span>
              <i className="dash" />
              {range(prev, from)}
            </span>
          ) : (
            <span>No full prior period</span>
          )}
        </div>
      </div>
      <div
        className="metrics"
        style={{ '--index': metrics.indexOf(state.metric) }}
      >
        {metrics.map((k) => {
          const v = sum(model.sessions, k),
            p = canCompare ? sum(model.previous, k) : null
          const tip =
            k +
            ' · ' +
            amount(v, k) +
            (canCompare ? '<br>Prior · ' + amount(p, k) : '')
          return (
            <button
              key={k}
              data-metric={k}
              className="metricTab"
              aria-pressed={state.metric === k}
              data-tip={tip}
            >
              <span className="metricName">
                {k}
                {units[k] && (
                  <>
                    {' '}
                    <small>({units[k]})</small>
                  </>
                )}
              </span>
              <span className="metricBody">
                <b>{fmt(v)}</b>
                <Delta now={v} prior={p} />
              </span>
            </button>
          )
        })}
      </div>
      <div
        className="chart"
        tabIndex={0}
        data-chart="0"
        role="img"
        aria-label={
          state.metric +
          ' by ' +
          (span === DAY ? 'hour' : 'day') +
          ', ' +
          chart.cur.map((v) => fmt(v)).join(', ') +
          '. Use arrow keys to inspect.'
        }
      />
    </section>
  )
}

const colors = [
  '#eff2fa',
  '#e2e8fc',
  '#c9d5ff',
  '#a3b7ff',
  '#778ff7',
  '#4966ee',
  '#263cbd',
]

export function Demand({ model, state }) {
  const data = Array.from({ length: 7 }, () => Array(24).fill(0))
  const counts = Array(7).fill(0),
    hours = Array(24).fill(0)
  const weekday = (t) => (new Date(t).getUTCDay() + 6) % 7
  for (let t = state.from; t < state.to; t += DAY) counts[weekday(t)]++
  for (const s of model.sessions) {
    const h = new Date(s.start).getUTCHours()
    data[weekday(s.start)][h]++
    hours[h]++
  }
  const max = Math.max(
    ...data.flatMap((a, i) => a.map((v) => v / (counts[i] || 1))),
  )
  const peak = Math.max(...hours),
    hour = hours.indexOf(peak)
  const slot = (h) => pad(h) + ':00 – ' + pad((h + 1) % 24) + ':00'
  const bestArea = Object.entries(
    model.list.reduce((o, s) => {
      o[s.area] =
        (o[s.area] || 0) +
        s.sessions.filter((x) => new Date(x.start).getUTCHours() === hour)
          .length
      return o
    }, {}),
  ).sort((a, b) => b[1] - a[1])[0]
  const lowest = [...model.list].sort((a, b) => a.util - b.util)[0]
  const cells = []
  for (let i = 0; i < 7; i++) {
    if (!counts[i]) continue
    cells.push(<span key={'day' + i}>{days[i]}</span>)
    for (let h = 0; h < 24; h++) {
      const v = data[i][h],
        avg = v / counts[i]
      const fill = colors[max ? Math.ceil((6 * avg) / max) : 0]
      const title =
        days[i] +
        ' · ' +
        slot(h) +
        ' · ' +
        fmt(v) +
        ' starts' +
        (counts[i] > 1 ? ' · ' + fmt(avg, 1) + ' avg' : '')
      cells.push(
        <button
          key={i + ',' + h}
          data-heat={i + ',' + h}
          style={{ '--fill': fill, '--i': h + i }}
          className={'cell ' + (h === hour && max ? 'peak' : '')}
          data-tip={title}
          aria-label={title + '. View stations'}
          tabIndex={h === hour && i === counts.findIndex((q) => q) ? 0 : -1}
        />,
      )
    }
  }
  return (
    <section className="card pad demand">
      <div className="title">
        <h2>
          Peak demand <Info />
        </h2>
        <div className="scale">
          Low
          {colors.map((c) => (
            <i key={c} style={{ background: c }} />
          ))}
          High
        </div>
      </div>
      {peak ? (
        <>
          <div className="metric">
            <button
              className="peakLink"
              data-heat={'-1,' + hour}
              aria-label={'Show all station starts at ' + slot(hour)}
            >
              {slot(hour)}
              <small>·&nbsp; {fmt(peak)} starts</small>
              <Icon name="next" />
            </button>
          </div>
          <p className="small">
            {state.area === 'All areas' ? (
              <>
                Busiest area at peak · <b>{bestArea[0]}</b>
              </>
            ) : (
              'Session starts · ' + state.area
            )}
          </p>
          <div
            className="heat"
            aria-label="Session starts by weekday and hour. Use arrow keys to explore."
          >
            {cells}
          </div>
          <div className="hours">
            {[
              ...new Set(
                [0, 4, 8, 12, 16, 20, 23]
                  .filter((x) => Math.abs(x - hour) > 1)
                  .concat(hour),
              ),
            ].map((h) => (
              <span
                key={h}
                className={h === hour ? 'peakHour' : ''}
                style={{ gridColumn: h + 2, gridRow: 1 }}
              >
                {pad(h)}
              </span>
            ))}
          </div>
          <button className="lowUse" data-st={lowest.id}>
            <Icon name="Stations" />
            Least used · <b>{lowest.name}</b>{' '}
            <strong>{fmt(lowest.util, 1)}%</strong>
            <Icon name="next" />
          </button>
        </>
      ) : (
        <Empty
          title="No starts recorded"
          description="Choose a wider date range."
          reset
        />
      )}
    </section>
  )
}

export function StationMap({ model, state }) {
  return (
    <section
      id="networkMap"
      className="card mapCard"
      aria-label="Interactive station map"
    >
      <div className="mapHeader between">
        <div className="flex">
          <h2>
            <Icon name="map" />
            Station map
          </h2>
          <span className="mapScope">
            {state.area === 'All areas' ? 'Dhaka' : state.area} ·{' '}
            {model.list.length} stations
          </span>
        </div>
        <div className="mapActions flex">
          <Segments
            items={['Priority', 'Demand', 'Utilisation']}
            selected={state.layer}
            attribute="layer"
          />
          <button
            className="mapExpand control square"
            aria-label="Expand map"
            data-geo="expand"
          >
            <Icon name="expand" />
          </button>
        </div>
      </div>
      <div className="mapContent">
        <div className="mapWindow" aria-label="Station locations. Use mouse wheel to zoom.">
          <div className="vectorStage">
            <canvas aria-hidden="true" />
            <div className="mapPins" />
          </div>
          <div className="mapButtons">
            <button data-geo="in" aria-label="Zoom in">
              <Icon name="plus" />
            </button>
            <button data-geo="out" aria-label="Zoom out">
              <Icon name="minus" />
            </button>
            <button data-geo="fit" aria-label="Fit all filtered stations">
              <Icon name="fit" />
            </button>
          </div>
          <div className="mapKey" />
          <span className="wheelHint"><Icon name="search" /> Scroll to zoom</span>
          <div className="mapStatus" role="status" hidden />
          <div className="attribution">
            <a target="_blank" rel="noopener" href="https://openfreemap.org/">
              OpenFreeMap
            </a>{' '}
            <a target="_blank" rel="noopener" href="https://openmaptiles.org/">
              © OpenMapTiles
            </a>{' '}
            <a
              target="_blank"
              rel="noopener"
              href="https://www.openstreetmap.org/copyright"
            >
              © OpenStreetMap contributors
            </a>
          </div>
        </div>
        <div className="mapFocus" />
      </div>
    </section>
  )
}

function Spark({ history, index, span }) {
  const values = history.map((row) => row[index])
  const series = values.slice(values.lastIndexOf(null) + 1)
  if (series.length < 2) return null
  const lo = Math.min(...series),
    hi = Math.max(...series)
  const pts = series.map((n, j) => [
    3 + (86 * j) / (series.length - 1),
    hi === lo ? 19 : 30 - (24 * (n - lo)) / (hi - lo),
  ])
  const line = 'M' + pts.map((p) => p.join(',')).join(' L')
  const lastY = pts[pts.length - 1][1]
  return (
    <svg className="kSpark" viewBox="0 0 96 38" aria-hidden="true">
      <title>
        {series.length} daily snapshots · {span / DAY}-day rolling window
      </title>
      <defs>
        <linearGradient id={'kFill' + index} x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".23" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={line + ' L89 38 H3 Z'} fill={'url(#kFill' + index + ')'} />
      <path
        d={line}
        className="gp-spark-line"
        pathLength="100"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx="89" cy={lastY} r="6" fill="currentColor" opacity=".14" />
      <circle cx="89" cy={lastY} r="3.2" fill="currentColor" />
    </svg>
  )
}

function InsightDetails({ index, model, x }) {
  const [filter, setFilter] = useState('All')
  const [limit, setLimit] = useState(5)
  const revenue = (n) => fmt(n) + ' BDT'
  const affected = new Set(x.stopped.map((r) => r.s.id)).size
  const faultCount = x.stopped.filter((r) => r.fault).length
  const positive = x.moves.filter((r) => r.diff > 0).length
  const negative = x.moves.filter((r) => r.diff < 0).length
  const idleHours = (r) => Math.floor((model.to - r.last.start) / 3600000)
  const chargerName = (r) => r.s.name + ' · ' + r.c.charger_id.slice(-2)
  const categories = [
    [['All', x.stopped.length], ['Open fault', faultCount], ['No open fault', x.stopped.length - faultCount]],
    [['All', x.stopped.length], ['Open fault', faultCount], ['No open fault', x.stopped.length - faultCount]],
    [['All', positive + negative], ['Gains', positive], ['Drops', negative]],
    [['All', x.stale.length + x.repeat.length], ['To verify', x.stale.length], ['Recurring', x.repeat.length]],
  ][index]
  let rows = []
  let heading = ''
  let units = ''
  let stats = []

  if (index === 0 || index === 1) {
    const idle = index === 0
    heading = idle ? 'Idle duration' : 'Estimated revenue at risk'
    units = idle ? 'Hours' : 'BDT/day'
    rows = x.stopped.map((r) => ({
      key: r.c.charger_id, station: r.s, title: chargerName(r),
      note: idle ? 'Last start ' + date(r.last.start) : (r.fault ? names[r.fault.code] : 'No open fault'),
      category: r.fault ? 'Open fault' : 'No open fault',
      value: idle ? idleHours(r) : r.perDay,
      display: idle ? fmt(idleHours(r)) + 'h' : fmt(r.perDay),
      secondary: idle ? (r.fault ? names[r.fault.code] : 'No open fault') : (x.lost ? fmt(r.perDay / x.lost * 100, 1) + '%' : '0%'),
      fault: r.fault?.fault_id,
      severity: r.fault?.severity,
      rank: r.fault?.rank ?? 0,
    })).sort((a, b) => b.value - a.value)
    stats = idle
      ? [['Affected stations', affected], ['Longest idle', fmt(Math.max(0, ...x.stopped.map(idleHours))) + 'h']]
      : [['At risk / day', revenue(x.lost)], ['Affected stations', affected]]
  } else if (index === 2) {
    heading = 'Revenue movement'
    units = 'BDT'
    rows = x.moves.filter((r) => r.diff !== 0).map((r) => ({
      key: r.s.id, station: r.s, title: r.s.name, note: r.s.area,
      category: r.diff > 0 ? 'Gains' : 'Drops', value: Math.abs(r.diff),
      display: signed(r.diff), direction: r.diff > 0 ? 'gain' : 'loss',
    })).sort((a, b) => b.value - a.value)
    stats = [['This period', revenue(x.total)], ['Previous period', model.canCompare ? revenue(x.prior) : '—']]
  } else {
    heading = 'Faults to review'
    units = 'Starts / repeats'
    rows = [
      ...x.stale.map((r) => ({
        key: r.f.fault_id, station: r.s, title: r.s.name + ' · ' + r.f.charger_id.slice(-2),
        note: names[r.f.code], category: 'To verify', value: r.after,
        display: plural(r.after, 'start'), fault: r.f.fault_id, severity: r.f.severity, rank: r.f.rank,
      })),
      ...x.repeat.map((r) => ({
        key: r.c.charger_id + r.code, station: r.s, title: chargerName(r),
        note: names[r.code], category: 'Recurring', value: r.n,
        display: r.n + ' times',
      })),
    ]
    stats = [['To verify', x.stale.length], ['Recurring', x.repeat.length]]
  }

  const visible = rows.filter((r) => filter === 'All' || r.category === filter)
  const maximum = Math.max(1, ...rows.map((r) => r.value))
  return (
    <div className="insightDetail">
      <div className="insightSummary">
        {stats.map(([label, value]) => (
          <div key={label} className="insightStat"><small>{label}</small><b>{value}</b></div>
        ))}
      </div>
      <div className="insightList">
        <div className="insightToolbar">
          <h3>{heading}</h3>
          <div className="insightFilters" aria-label="Filter breakdown">
            {categories.map(([label, count]) => (
              <button key={label} type="button" aria-pressed={filter === label}
                onClick={() => { setFilter(label); setLimit(5) }}>
                {label} <b>{count}</b>
              </button>
            ))}
          </div>
        </div>
        <div className="insightColumns" aria-hidden="true"><span>Station</span><span>{units}</span></div>
        {visible.length ? (
          <ul>
            {visible.slice(0, limit).map((r) => (
              <li key={r.key}>
                <button className="insightRow" data-st={r.station.id} data-fid={r.fault}
                  aria-label={r.title + ', ' + r.display + ' ' + units + ', view station details'}>
                  <span className="insightName">
                    {r.rank !== undefined && <span className={'insightPriority ' + labels[r.rank].toLowerCase()}>
                      <Icon name={priorityIcon(r.rank, r.severity)} />
                    </span>}
                    {r.rank === undefined && <span className={'insightPriority ' + (r.direction || '')}>
                      <Icon name={r.direction ? (r.direction === 'gain' ? 'upR' : 'downR') : 'Faults'} />
                    </span>}
                    <span><b>{r.title}</b><small>{r.note}</small></span>
                  </span>
                  <span className="insightMagnitude">
                    <span className={'insightAmount ' + (r.direction || '')}>{r.display}{r.secondary && <small>{r.secondary}</small>}</span>
                    <span className="insightBar"><i style={{ width: Math.max(2, r.value / maximum * 100) + '%' }} /></span>
                  </span>
                  <Icon name="next" />
                </button>
              </li>
            ))}
          </ul>
        ) : <div className="insightEmpty">{index === 2 && !model.canCompare ? 'No comparison period available.' : 'No matching items.'}</div>}
        {visible.length > 5 && <button className="insightMore" onClick={() => setLimit(limit >= visible.length ? 5 : visible.length)}>
          {limit >= visible.length ? 'Show less' : 'Show all ' + visible.length} <Icon name="down" />
        </button>}
      </div>
    </div>
  )
}

export function Insights({ model, insights: x, history }) {
  const [expanded, setExpanded] = useState(-1)
  const delta = history[history.length - 1][2]
  const cards = [
    [
      'Idle chargers',
      fmt(x.stopped.length),
      'No starts · 48h+',
      '#3859df',
      'M2 21h14M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M15 10h1a2 2 0 0 1 2 2v4a1.5 1.5 0 1 0 3 0V8l-3-3M10 7l-3 5h5l-3 5',
    ],
    [
      'Daily risk',
      fmt(x.lost),
      'Est. BDT per day',
      '#db365b',
      'M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2V6M21 12h-5a2 2 0 0 0 0 4h5',
    ],
    [
      'Revenue',
      delta === null
        ? '—'
        : (delta >= 0.05 ? '+' : '') +
          fmt(Math.abs(delta) < 0.05 ? 0 : delta, 1) +
          '%',
      delta === null ? 'No baseline' : 'vs previous period',
      delta === null || Math.abs(delta) < 0.05
        ? '#53647c'
        : delta < 0
          ? '#d93659'
          : '#008567',
      delta === null || Math.abs(delta) < 0.05
        ? 'M5 18v-6m7 6V5m7 13V8'
        : delta < 0
          ? 'M2 6l7 7 4-4 9 9m-7 0h7v-7'
          : 'M2 18l7-7 4 4 9-9m-7 0h7v7',
    ],
    [
      'Fault checks',
      fmt(x.stale.length + x.repeat.length),
      x.stale.length + ' to verify · ' + x.repeat.length + ' repeat',
      '#c26a06',
      'M10.3 4a2 2 0 0 1 3.4 0l8 14a2 2 0 0 1-1.7 3H4a2 2 0 0 1-1.7-3ZM12 9v5m0 3v.2',
    ],
  ]
  return (
    <section className="card pad signals">
      <h2>Worth a closer look</h2>
      <div className="signalGrid">
        {cards.map(([label, value, note, tone, path], i) => (
          <button
            key={label}
            className="pulseK"
            style={{ '--tone': tone }}
            aria-controls={'detailsK' + i}
            aria-expanded={expanded === i}
            onClick={() => setExpanded(expanded === i ? -1 : i)}
          >
            <span className="kHead">
              <span className="kMark">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d={path} />
                </svg>
              </span>
              {label}
              <Icon name="down" />
            </span>
            <span className="kValue">
              <b className={i === 2 ? 'kChange' : ''}>{value}</b>
              <Spark history={history} index={i} span={model.span} />
            </span>
            <small>{note}</small>
          </button>
        ))}
      </div>
      {cards.map((c, i) => (
        <div
          key={c[0]}
          className="pulseBody"
          id={'detailsK' + i}
          aria-hidden={expanded !== i}
          inert={expanded !== i}
        >
          <div className="gp-pulse-clip">
            <div className="gp-pulse-content"><InsightDetails index={i} model={model} x={x} /></div>
          </div>
        </div>
      ))}
    </section>
  )
}

export function Capacity({ model, state, onRank, initialRank }) {
  const [ranking, setRanking] = useState(initialRank || state.ranking)
  const most = ranking === 'Most used'
  const sorted = [...model.list].sort(
    (a, b) =>
      (most ? b.util - a.util : a.util - b.util) ||
      a.name.localeCompare(b.name),
  )
  const average = utilisation(model.list),
    max = Math.ceil(Math.max(...sorted.map((s) => s.util), 1) / 10) * 10
  function changeRank(rank) {
    setRanking(rank)
    onRank(rank)
  }
  return (
    <section className="card pad capacity">
      <div className="title">
        <h2>
          Charger utilisation <Info />
        </h2>
        <div className="seg">
          {['Most used', 'Least used'].map((rank) => (
            <button
              key={rank}
              data-rankby={rank}
              aria-pressed={ranking === rank}
              onClick={() => changeRank(rank)}
            >
              {rank}
            </button>
          ))}
        </div>
      </div>
      <div className="capmeta">
        <b>{fmt(average, 1)}%</b>{' '}
        {state.area === 'All areas' ? 'Network' : state.area} average{' '}
        <span className="capScale">Scale 0 to {max}%</span>
      </div>
      <div className="bars">
        {sorted.slice(0, 5).map((s, i) => (
          <button
            key={s.id}
            className="capRow"
            data-st={s.id}
            style={{ '--i': i }}
            data-tip={
              s.name +
              ' · ' +
              fmt(s.util, 1) +
              '% occupied<br>' +
              s.chargers.length +
              ' chargers · ' +
              fmt(s.sessions.length) +
              ' starts'
            }
          >
            <span>{s.name}</span>
            <span className="track">
              <i style={{ width: (s.util / max) * 100 + '%' }} />
              <em style={{ left: (average / max) * 100 + '%' }} />
            </span>
            <b>{fmt(s.util, 1)}%</b>
            <Icon name="next" />
          </button>
        ))}
      </div>
    </section>
  )
}

const faultPalette = {
  NETWORK_LOSS: '#3459ee',
  PAYMENT_TERMINAL: '#8771ec',
  OVERHEAT: '#f29549',
  CONNECTOR_FAULT: '#1ab5a3',
  GROUND_FAULT: '#92b6f7',
}

export function FaultSummary({ model }) {
  const open = model.faults.filter((f) => f.stop >= model.to),
    count = open.length
  const devices = new Set(open.map((x) => x.charger_id)).size
  const parts = Object.keys(names)
    .map((k) => ({
      id: k,
      title: names[k],
      val: open.filter((f) => f.code === k).length,
      color: faultPalette[k],
    }))
    .filter((r) => r.val)
    .sort((a, b) => b.val - a.val)
  let start = 0
  const rings = parts.map((p) => {
    const size = (p.val / count) * 100,
      length = parts.length > 1 ? Math.max(size - 1.4, 0.2) : 100
    const arc = (
      <circle
        key={p.id}
        data-kind={p.id}
        cx="70"
        cy="70"
        r="56"
        stroke={p.color}
        pathLength="100"
        strokeDasharray={length + ' ' + (100 - length)}
        strokeDashoffset={-start}
      />
    )
    start += size
    return arc
  })
  return (
    <section className="card pad issuePanel">
      <div className="title">
        <h2>
          Open faults <Info />
        </h2>
        <button className="link" data-queue="Open">
          View faults <Icon name="go" />
        </button>
      </div>
      {!count ? (
        <Empty
          title="No open faults"
          description="All chargers clear at the selected cutoff."
        />
      ) : (
        <>
          <p className="small">
            {devices} of {model.count} chargers affected
          </p>
          <div className="issueBody" data-total={count}>
            <div className="dial">
              <svg
                className="dialGraphic"
                viewBox="0 0 140 140"
                fill="none"
                strokeWidth="18"
                aria-hidden="true"
              >
                <g transform="rotate(-90 70 70)">{rings}</g>
              </svg>
              <button
                className="dialText"
                data-queue="Open"
                aria-label={'All ' + count + ' open faults'}
              >
                <b>{count}</b>
                <small>Total</small>
              </button>
            </div>
            <div className="issueList">
              {parts.map((p) => (
                <button
                  key={p.id}
                  data-kind={p.id}
                  data-tip={fmt((p.val / count) * 100, 1) + '% of open faults'}
                  style={{ '--tint': p.color }}
                >
                  <i className="dot" />
                  {p.title}
                  <b>{p.val}</b>
                  <Icon name="next" />
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </section>
  )
}

function NetworkIntro() {
  return (
    <section className="gp-intro" aria-label="Welcome to GridPulse">
      <div className="gp-intro-copy">
        <h2>Keep Dhaka <span>moving.</span></h2>
        <p>Track charging demand and see where repairs come first.</p>
      </div>
      <div className="gp-intro-art" aria-hidden="true">
        <EvChargingScene />
      </div>
    </section>
  )
}

export default function Overview({ screen, onRank }) {
  const { model, state, insights, history, chart } = screen
  return (
    <>
      <NetworkIntro />
      <Briefing model={model} insights={insights} />
      <div className="top">
        <Health model={model} />
        <Dispatch model={model} />
      </div>
      <div className="middle">
        <Performance model={model} state={state} chart={chart} />
        <Demand model={model} state={state} />
      </div>
      <StationMap model={model} state={state} />
      <Insights model={model} insights={insights} history={history} />
      <div className="middle more">
        <Capacity model={model} state={state} onRank={onRank} />
        <FaultSummary model={model} />
      </div>
    </>
  )
}

// GridPulse smooth motion v1

// GridPulse ambient visual v1
