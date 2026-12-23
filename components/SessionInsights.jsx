import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Icon } from './Graphics'
import { buildKpis } from '../lib/kpis'
import { fmt, range, DAY } from '../lib/data'
import { priorityIcon } from '../lib/markup'

function MiniChart({ item, span }) {
  if (item.percent != null) {
    return (
      <span className={'kpiRing ' + item.id} style={{ '--portion': item.percent + '%' }}>
        <span><Icon name={item.id === 'dc' ? 'CONNECTOR_FAULT' : 'pulse'} /></span>
      </span>
    )
  }

  const values = item.trend || []
  const present = values.filter(v => v != null)
  if (!present.length || values.length < 2) return null
  const max = Math.max(...present)
  const tip = (v, i) => item.ticks[i] + ' · ' + (v == null ? 'No starts' :
    fmt(v, item.id === 'minutes' ? 1 : 0) + ' ' + item.unit)

  if (item.id === 'minutes') {
    return (
      <span className="kpiBars">
        {values.map((v, i) => (
          <i key={i} data-tip={tip(v, i)} style={{ height: (v || 0) / max * 100 + '%' }} />
        ))}
      </span>
    )
  }

  // Empty time buckets break the line instead of creating a false zero.
  const min = Math.min(...present)
  const spread = Math.max(max - min, Math.abs(max) * .08, .01)
  const paths = []
  values.forEach((v, i) => {
    if (v == null) return
    if (!i || values[i - 1] == null) paths.push([])
    const x = 4 + 100 * i / (values.length - 1)
    const y = 24 - 34 * (v - (min + max) / 2) / spread
    paths.at(-1).push([x, y])
  })
  const fill = 'fill-' + item.id
  return (
    <svg className="kpiLine" viewBox="0 0 108 50">
      <title>{item.ticks ? 'Revenue per session' : 'Daily snapshots · ' + span / DAY + '-day window'}</title>
      <defs>
        <linearGradient id={fill} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="currentColor" stopOpacity=".28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {paths.map((points, i) => (
        <g key={i}>
          <polygon points={points[0][0] + ',50 ' + points.join(' ') + ' ' + points.at(-1)[0] + ',50'} fill={'url(#' + fill + ')'} />
          <polyline points={points.join(' ')} className="gp-spark-line" pathLength="100"
            fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinejoin="round" strokeLinecap="round" />
          <circle cx={points.at(-1)[0]} cy={points.at(-1)[1]} r="6" fill="currentColor" opacity=".12" />
          <circle cx={points.at(-1)[0]} cy={points.at(-1)[1]} r="3.2" fill="currentColor" />
        </g>
      ))}
      {item.ticks && values.map((v, i) => (
        <rect key={i} x={i * 108 / values.length} width={108 / values.length}
          height="50" fill="transparent" data-tip={tip(v, i)} />
      ))}
    </svg>
  )
}

function KpiCard({ item, span, index, onOpen }) {
  function tilt(event) {
    if (event.pointerType !== 'mouse' || document.documentElement.classList.contains('paused')) return
    const card = event.currentTarget
    const box = card.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    card.style.setProperty('--rx', (0.5 - y) * 7 + 'deg')
    card.style.setProperty('--ry', (x - 0.5) * 7 + 'deg')
    card.style.setProperty('--light-x', x * 100 + '%')
    card.style.setProperty('--light-y', y * 100 + '%')
  }

  return (
    <button type="button" className={'pulseK ' + (item.tone || '')} data-kpi={item.id}
      aria-haspopup="dialog" style={{ '--order': index % 4 }} onPointerMove={tilt}
      onClick={onOpen}>
      <span className="kHead">
        <span className="kMark"><Icon name={item.icon} /></span>
        <span>{item.title}</span>
        <Icon name="upR" />
      </span>
      <span className="kValue">
        <b>{item.value}{item.unit && <em>{item.unit}</em>}</b>
        <span className="kChart" aria-hidden="true"><MiniChart item={item} span={span} /></span>
      </span>
      <small>{item.note}</small>
    </button>
  )
}

function Breakdown({ item }) {
  const [filter, setFilter] = useState(item.filters ? 'All' : 'Highest')
  const [search, setSearch] = useState('')
  const options = item.filters || ['Highest', 'Lowest']
  const query = search.trim().toLowerCase()
  const rows = item.rows.filter(row => {
    const name = [row.station.id, row.station.name, row.title, row.note, row.station.area, row.id].join(' ')
    return (!item.filters || filter === 'All' || row.group === filter) && name.toLowerCase().includes(query)
  })
  if (filter === 'Lowest') rows.reverse()
  const max = item.percent != null ? 100 : Math.max(1, ...item.rows.map(row => row.number))
  const stats = [[item.measure, item.value + (item.unit ? ' ' + item.unit : '')], ...item.stats]
  return (
    <div className="kpiContent">
      <div className="kpiNumbers">
        {stats.map(([label, value]) => (
          <div key={label}><small>{label}</small><strong>{value}</strong></div>
        ))}
      </div>
      <p className="kpiHint">{item.hint}</p>
      <div className="kpiTools">
        <div className="kpiChoices" role="group" aria-label={item.filters ? 'Filter results' : 'Sort stations'}>
          {options.map(option => (
            <button type="button" key={option} aria-pressed={filter === option} onClick={() => setFilter(option)}>
              {option}
            </button>
          ))}
        </div>
        <label className="kpiSearch">
          <Icon name="search" />
          <input type="search" aria-label="Search stations in this metric" placeholder="Find a station"
            value={search} onChange={event => setSearch(event.target.value)} />
        </label>
      </div>
      <div className="kpiColumns">
        <span aria-live="polite">{['idle','risk','checks'].includes(item.id) ? 'Station / charger' : 'Station'} · {rows.length}</span>
        <span>{item.column}</span>
      </div>
      <div className="kpiRows" key={filter + query}>
        {rows.map((row, index) => (
          <button type="button" key={row.id || row.station.id} data-st={row.station.id} data-fid={row.fault?.fault_id}
            style={{ '--order': Math.min(index, 5) }}>
            <span className={'kpiBadge ' + (row.fault?.severity || row.tone || '')}>
              <Icon name={row.fault ? priorityIcon(row.fault.rank, row.fault.severity)
                : row.tone ? (row.tone === 'gain' ? 'upR' : 'downR') : item.icon} />
            </span>
            <span className="kpiName"><b>{row.title || row.station.name}</b><small>{row.note || row.station.area}</small></span>
            <span className="kpiTrack"><i style={{ width: row.number / max * 100 + '%' }} /></span>
            <span className={'kpiAmount ' + (row.tone || '')}><b>{row.text}</b>{row.extra && <small>{row.extra}</small>}</span>
            <Icon name="next" />
          </button>
        ))}
        {!rows.length && (
          <div className="kpiEmpty">
            {query ? 'No stations match your search.' : 'No matching records for this selection.'}
            {query && <button type="button" className="link" onClick={() => setSearch('')}>Clear search</button>}
          </div>
        )}
      </div>
    </div>
  )
}

function KpiDialog({ item, context, step, onClose }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    if (dialog.isConnected && !dialog.open) dialog.showModal()
  }, [])

  function dismiss(event) {
    event.preventDefault()
    const dialog = ref.current
    if (dialog.classList.contains('leaving')) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return dialog.close()
    dialog.classList.add('leaving')
    window.setTimeout(() => { if (dialog.open) dialog.close() }, 160)
  }

  function keys(event) {
    if (event.target.closest('input')) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
    if (event.key === '/') {
      event.preventDefault()
      ref.current.querySelector('input').focus()
    }
  }

  return (
    <dialog ref={ref} id="kpiDialog" aria-labelledby="kpiTitle" onClose={onClose}
      onCancel={dismiss} onKeyDown={keys} onClick={event => {
        if (event.target !== ref.current) return
        const r = ref.current.getBoundingClientRect()
        if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) dismiss(event)
      }}>
      <div className="kpiDialogHead">
        <span className="kMark"><Icon name={item.icon} /></span>
        <div className="grow">
          <h2 id="kpiTitle" aria-live="polite">{item.title}</h2>
          <small>{context}</small>
        </div>
        <button type="button" aria-label="Previous metric" onClick={() => step(-1)}><Icon name="prev" /></button>
        <button type="button" aria-label="Next metric" onClick={() => step(1)}><Icon name="next" /></button>
        <button type="button" aria-label="Close insights" onClick={dismiss}><Icon name="close" /></button>
      </div>
      <Breakdown key={item.id} item={item} />
    </dialog>
  )
}

export default function KpiPanel({ model, insights, history, area }) {
  const cards = useMemo(() => buildKpis(model, insights, history), [model, insights, history])
  const [active, setActive] = useState(null)
  return (
    <section className="signals" aria-labelledby="insightsHeading">
      <h2 id="insightsHeading">Worth a closer look</h2>
      <div className="signalGrid">
        {cards.map((item, i) => (
          <KpiCard key={item.id} item={item} span={model.span} index={i} onOpen={() => setActive(i)} />
        ))}
      </div>
      {active != null && <KpiDialog item={cards[active]} context={area + ' · ' + range(model.from, model.to)}
        step={by => setActive(i => (i + by + cards.length) % cards.length)}
        onClose={() => setActive(null)} />}
    </section>
  )
}
