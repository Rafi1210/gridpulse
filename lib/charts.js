import { fmt, pad, DAY, HOUR, value, amount, sum, date, range } from './data'
import { icon } from './markup'
const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]

// SVG trend renderer. The overview shell is rendered by React; this module draws
// into the empty chart element after React commits its layout.
export function createCharts(state, showTip, hideTip) {
  let model,
    charts = [],
    observer
  function buckets(sessions, m, from, n) {
    const values = Array(n).fill(0)
    for (const s of sessions)
      values[
        Math.floor(
          (s.start - from) / (n === 24 && model.span === DAY ? HOUR : DAY),
        )
      ] += value(s, m)
    return values
  }
  function delta(now, prior) {
    if (!prior) return ''
    const diff = (now / prior - 1) * 100
    const flat = Math.abs(diff) < 0.05
    return `<span class="delta ${flat ? 'flat' : diff > 0 ? 'up' : 'down'}" aria-label="${fmt(diff, 1)} percent change">${flat ? '' : icon(diff > 0 ? 'upR' : 'downR')}${fmt(Math.abs(diff), 1)}%</span>`
  }
  // The detail view always shows session starts for a single station.
  function performancePanel(data) {
    const { canCompare, from, to, span, prev } = model
    const m = 'Sessions'
    const n = span === DAY ? 24 : span / DAY
    const cur = buckets(data.sessions, m, from, n)
    const old = canCompare ? buckets(data.previous, m, prev, n) : null
    const total = sum(data.sessions, m)
    const prior = canCompare ? sum(data.previous, m) : null
    const index = charts.push({ cur, old, n, m }) - 1
    const legend = `<div class="legend"><span><i></i>${range(from, to)}</span>${old ? `<span><i class="dash"></i>${range(prev, from)}</span>` : '<span>No full prior period</span>'}</div>`
    return `<section class="card pad performance">
    <div class="title"><h2>Session trend </h2>${legend}</div>
    <div class="metric">${fmt(total)}${delta(total, prior)}</div>
    <div class="chart" tabindex="0" data-chart="${index}" role="img" aria-label="${m} by ${span === DAY ? 'hour' : 'day'}, ${cur.map((v) => fmt(v)).join(', ')}. Use arrow keys to inspect."></div></section>`
  }
  function switchMetric(k, keyboard) {
    if (k === state.metric) return
    state.metric = k
    const holder = $('.metrics')
    const tabs = $$('[data-metric]')
    holder.style.setProperty(
      '--index',
      tabs.findIndex((t) => t.dataset.metric === k),
    )
    tabs.forEach((t) => t.setAttribute('aria-pressed', t.dataset.metric === k))
    const { from, prev, span, canCompare } = model,
      n = span === DAY ? 24 : span / DAY
    charts[0] = {
      n,
      m: k,
      cur: buckets(model.sessions, k, from, n),
      old: canCompare ? buckets(model.previous, k, prev, n) : null,
    }
    const el = $('.performance .chart')
    el.setAttribute(
      'aria-label',
      k +
        ' by ' +
        (span === DAY ? 'hour' : 'day') +
        ', ' +
        charts[0].cur.map((v) => fmt(v)).join(', ') +
        '. Use arrow keys to inspect.',
    )
    el.replaceChildren()
    plot(el)
    if (keyboard) $('[data-metric="' + k + '"]').focus()
  }
  function plot(el) {
    const { cur, old, n, m } = charts[el.dataset.chart],
      { from, prev, span } = model
    const w = el.clientWidth,
      h = el.clientHeight
    if (el.dataset.dims === w + 'x' + h && el.childElementCount) return
    el.dataset.dims = w + 'x' + h
    if (!w || !h) return
    const hourly = span === DAY,
      all = cur.concat(old || []),
      min = Math.min(...all),
      max = Math.max(...all)
    const raw = Math.max(
        (max - min) / 3.45,
        max * 0.015,
        m === 'Sessions' ? 1 : 0.1,
      ),
      unit = 10 ** Math.floor(Math.log10(raw))
    const step =
      [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
        .map((k) => unit * k)
        .find((v) => v >= raw && (m !== 'Sessions' || Number.isInteger(v))) ||
      unit * 10
    const bottom = Math.max(0, Math.floor((min - step * 0.15) / step) * step),
      rows = Math.max(3, Math.ceil((max - bottom) / step)),
      top = bottom + rows * step
    const tick = (v) =>
      v >= 1e6
        ? fmt(v / 1e6, 2) + 'M'
        : v >= 1e3
          ? fmt(v / 1e3, 2) + 'k'
          : fmt(v, 1)
    const left = Math.max(28, tick(top).length * 7.3 + 10),
      right = w - 19,
      base = h - 26
    const x = (i) => left + (i * (right - left)) / (n - 1),
      y = (v) => base - ((v - bottom) / (top - bottom)) * (base - 11)
    const text = (x, y, label, anchor) =>
      `<text x="${x}" y="${y}" text-anchor="${anchor}">${label}</text>`
    let axis = ''
    for (let i = 0; i <= rows; i++) {
      const v = bottom + i * step,
        t = y(v)
      axis +=
        `<path d="M${left} ${t}H${right}" stroke="#dfe5f1" stroke-dasharray="3 4"/>` +
        text(left - 10, t + 4, tick(v), 'end')
    }
    const count =
      n === 7 && right - left < 295
        ? 4
        : Math.min(n, Math.max(3, Math.floor((right - left) / 49) + 1))
    const label = (i, start) =>
      hourly ? pad(i) + ':00' : date(start + i * DAY)
    for (let j = 0; j < count; j++) {
      let i = Math.round((j * (n - 1)) / (count - 1))
      axis += text(x(i), h - 4, label(i, from), 'middle')
    }
    // Smooth each interval without creating additional highs or lows.
    const path = (values) => {
      let d = 'M' + x(0) + ' ' + y(values[0])
      for (let i = 1; i < n; i++) {
        const mid = (x(i - 1) + x(i)) / 2
        d +=
          ' C' +
          mid +
          ' ' +
          y(values[i - 1]) +
          ' ' +
          mid +
          ' ' +
          y(values[i]) +
          ' ' +
          x(i) +
          ' ' +
          y(values[i])
      }
      return d
    }
    const id = 'wash' + el.dataset.chart
    const reveal = el.childElementCount === 0
    el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#5376ff" stop-opacity=".30"/><stop offset="1" stop-color="#cddaff" stop-opacity=".03"/></linearGradient></defs>${axis}<g class="${reveal ? 'reveal' : ''}" >
 <path d="${path(cur)} L${right} ${base} H${left}Z" fill="url(#${id})"/>
 ${old ? `<path d="${path(old)}" fill="none" stroke="#9aaac7" stroke-width="2" stroke-linecap="round" stroke-dasharray="5 6"/>` : ''}
 <path d="${path(cur)}" fill="none" class="trendLine" pathLength="100" stroke="#3659eb" stroke-width="2.8" stroke-linecap="round"/>
 ${cur.map((v, i) => (n <= 10 || i === n - 1 ? `<circle cx="${x(i)}" cy="${y(v)}" r="3.7" fill="#fff" stroke="#3659eb" stroke-width="2.2"/>` : '')).join('')}</g><g class="cursor"></g></svg>`
    let point = 0
    function inspect(i) {
      point = i
      $('.cursor', el).innerHTML =
        `<path d="M${x(i)} 8V${base}" stroke="#8298cf" stroke-dasharray="3 3"/><circle cx="${x(i)}" cy="${y(cur[i])}" r="5.5" stroke="white" stroke-width="2" fill="#3455e7"/>`
      const r = el.getBoundingClientRect()
      const line = (t, v) =>
        (hourly ? date(t) + ' ' : '') +
        label(i, t) +
        ' &nbsp; <b>' +
        amount(v[i], m) +
        '</b>'
      showTip(
        line(from, cur) + (old ? '<br>' + line(prev, old) : ''),
        r.left + x(i),
        r.top + y(cur[i]),
      )
    }
    el.onpointermove = el.onpointerdown = (e) =>
      inspect(
        Math.max(
          0,
          Math.min(
            n - 1,
            Math.round(
              ((e.clientX - el.getBoundingClientRect().left - left) /
                (right - left)) *
                (n - 1),
            ),
          ),
        ),
      )
    el.onkeydown = (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        inspect(
          Math.max(
            0,
            Math.min(n - 1, point + (e.key === 'ArrowRight' ? 1 : -1)),
          ),
        )
      }
    }
    el.onfocus = () => inspect(point)
    el.onblur = el.onpointerleave = hideTip
  }
  function mountCharts() {
    observer?.disconnect()
    observer = new ResizeObserver((entries) =>
      entries.forEach(({ target }) => {
        if (target.isConnected) plot(target)
      }),
    )
    $$('.chart').forEach((el) => observer.observe(el))
  }

  function prepareOverview(nextModel) {
    model = nextModel
    charts = []
    if (state.page !== 'Overview') return null
    const { from, prev, span, canCompare } = model
    const m = state.metric,
      n = span === DAY ? 24 : span / DAY
    const chart = {
      n,
      m,
      cur: buckets(model.sessions, m, from, n),
      old: canCompare ? buckets(model.previous, m, prev, n) : null,
    }
    charts.push(chart)
    return chart
  }

  function detailTrend(station) {
    charts = charts.slice(0, state.page === 'Overview' ? 1 : 0)
    return performancePanel(station)
  }

  function destroy() {
    observer?.disconnect()
  }
  return { prepareOverview, detailTrend, mountCharts, switchMetric, destroy }
}
