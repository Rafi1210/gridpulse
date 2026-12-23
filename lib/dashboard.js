import {
  fmt,
  pad,
  DAY,
  HOUR,
  iso,
  days,
  date,
  clock,
  range,
  age,
  labels,
  tints,
  names,
  value,
  amount,
  sum,
  utilisation,
  capital,
  kilometres,
  prepare,
  select,
  priority,
  insights,
  kpiHistory,
} from './data'
import { icon, info, closeBtn, link, group, blank, badge, priorityIcon } from './markup'
import { createMap } from './map'
import { createCharts } from './charts'
const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]

// The UI uses React for its main state and views. This controller handles the
// original native dialog, popup, map and chart interactions and the shared filters.
export function createDashboard(onScreen, dialog, tip) {
  // Close with motion only for user-triggered dismissal.
  let dialogExitTimer
  function cancelDialogExit() {
    clearTimeout(dialogExitTimer)
    dialogExitTimer = undefined
    dialog.classList.remove('gp-dialog-exit')
  }
  function closeDialogSmooth() {
    if (!dialog.open || dialogExitTimer !== undefined) return
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.close()
      return
    }
    hideTip()
    dialog.classList.add('gp-dialog-exit')
    dialogExitTimer = setTimeout(() => {
      cancelDialogExit()
      if (dialog.open) dialog.close()
    }, 180)
  }
  const tipParent = tip.parentNode
  const events = new AbortController()
  const listen = (type, handler, capture = false) =>
    document.addEventListener(type, (event) => {
      if (!disposed && dialog.isConnected) handler(event)
    }, { capture, signal: events.signal })
  let disposed = false,
    revision = 0,
    source
  const state = {
    layer: 'Priority',
    ranking: 'Most used',
    kind: '',
    area: 'All areas',
    page: 'Overview',
    metric: 'Revenue',
    status: 'All',
    faultTab: 'Open',
    detailTab: 'Faults',
    limit: 15,
  }
  let stations, areas, first, end, model, selected, originHour

  const chartTools = createCharts(state, showTip, hideTip)
  const mapTools = createMap(state, dialog, detail, render)

  function render() {
    if (disposed || !dialog.isConnected) return
    hideTip()
    closePop()
    if (dialog.open) dialog.close()
    if (document.body.classList.contains('mapOn')) {
      document.body.classList.remove('mapOn')
      mapTools.unlockPage()
    }
    model = select(source, state)
    const chart = chartTools.prepareOverview(model)
    const found = state.page === 'Overview' ? insights(source, model) : null
    onScreen({
      revision: ++revision,
      model,
      state: { ...state },
      first,
      end,
      chart,
      insights: found,
      history: found ? kpiHistory(source, model, state, found) : [],
      rows: found
        ? []
        : state.page === 'Stations'
          ? filteredStations()
          : filteredFaults(),
    })
  }

  function mountView(viewModel) {
    if (disposed || !model || model !== viewModel) return
    mapTools.mountMap(model, areas)
    chartTools.mountCharts()
    observePanels()
  }

  async function boot() {
    try {
      const loadJson = async (path) => {
        const response = await fetch(path, { signal: events.signal })
        if (!response.ok) throw new Error('Cannot load ' + path)
        return response.json()
      }
      const data = await loadJson('/data/gridpulse-data.json')
      if (disposed || !dialog.isConnected) return
      source = prepare(data)
      ;({ stations, areas, first, end } = source)
      Object.assign(state, { from: end - 7 * DAY, to: end })
      render()
    } catch (error) {
      if (disposed) return
      console.error(error)
      onScreen({ error: true, revision: ++revision })
    }
  }
  function toggleMenu(action, id, html) {
    const exists = $('#' + id)
    closePop()
    if (exists) return false
    const btn = $('[data-act="' + action + '"]')
    btn.setAttribute('aria-expanded', 'true')
    btn.setAttribute('aria-controls', id)
    $('.filters').insertAdjacentHTML('beforeend', html)
    return true
  }
  function closePop(focus = false) {
    const opener = $('.filters [aria-expanded=true]')
    $('.pop')?.remove()
    if (!opener) return
    opener.setAttribute('aria-expanded', 'false')
    opener.removeAttribute('aria-controls')
    if (focus) opener.focus({ preventScroll: true })
  }
  function areaPicker() {
    const atEnd = stations.map((s) => ({
      ...s,
      critical: s.faults.some(
        (f) => f.start < state.to && f.stop >= state.to && f.rank === 3,
      ),
    }))
    const options = areas
      .map((a, i) => {
        const group = i ? atEnd.filter((s) => s.area === a) : atEnd
        const n = group.filter((s) => s.critical).length
        const active = state.area === a
        return `<button class="zone" role="option" aria-selected="${active}" tabindex="${active ? 0 : -1}" data-zone="${i}" aria-label="${a}, ${group.length} stations, ${n} critical">
   <span class="flex">${icon(i ? 'pin' : 'globe')}${a}</span><span>${group.length}</span><span class="${n ? 'critical' : 'none'}">${n}</span>${icon('check')}</button>`
      })
      .join('')
    if (
      toggleMenu(
        'areas',
        'zones',
        `<div class="card pop zonePop"><div class="zone zoneHead"><span>Area</span><span>Stations</span><span>Critical</span></div><div id="zones" role="listbox" aria-label="Select area">${options}</div></div>`,
      )
    ) {
      $('.zone[aria-selected=true]').focus({ preventScroll: true })
    }
  }
  function chooseZone(i) {
    state.area = areas[i]
    render()
    $('#area').focus({ preventScroll: true })
  }
  let draft
  function calendar() {
    if (
      !toggleMenu(
        'date',
        'dates',
        `<div class="pop card" id="dates" role="dialog" aria-label="Date range">
  <div class="quick">${[1, 7, 14, 30].map((n) => `<button type="button" data-days="${n}" aria-pressed="${state.to === end && state.from === end - n * DAY}">${n === 1 ? 'Last day' : n === 30 ? 'All 30 days' : 'Last ' + n + ' days'}</button>`).join('')}</div>
  <div class="between monthBar"><button class="monthArrow" data-month="-1" aria-label="Previous month">${icon('prev')}</button><h3 id="monthName"></h3><button class="monthArrow" data-month="1" aria-label="Next month">${icon('next')}</button></div>
  <div class="monthGrid"></div><div class="between dateFoot"><div id="proposed" aria-live="polite"></div><button class="primary" data-act="apply">Apply</button></div></div>`,
      )
    )
      return
    draft = {
      a: state.from,
      b: state.to - DAY,
      step: 0,
      month: new Date(state.to - DAY).getUTCMonth(),
    }
    paintCalendar()
    $('.quick [aria-pressed=true],.monthGrid [aria-pressed=true]')?.focus({
      preventScroll: true,
    })
  }
  function paintCalendar() {
    const { a, b, step, month } = draft
    const monthStart = Date.UTC(2026, month, 1),
      monthEnd = Date.UTC(2026, month + 1, 1)
    const off = (new Date(monthStart).getUTCDay() + 6) % 7
    $('#monthName').textContent =
      (month === 10 ? 'November' : 'December') + ' 2026'
    $('[data-month="-1"]').disabled = monthStart <= first
    $('[data-month="1"]').disabled = monthEnd >= end
    let html =
      days.map((day) => '<span>' + day.slice(0, 2) + '</span>').join('') +
      '<i></i>'.repeat(off)
    for (let t = monthStart; t < monthEnd; t += DAY) {
      html += `<button ${t < first || t >= end ? 'disabled' : ''} class="day ${t === a ? 'begin' : ''} ${t === b ? 'finish' : ''}" data-day="${t}" aria-label="${date(t)} 2026" aria-pressed="${t >= a && t <= b}">${new Date(t).getUTCDate()}</button>`
    }
    $('.monthGrid').innerHTML = html
    $('#proposed').innerHTML =
      `<b>${range(a, b + DAY)}</b><small>${step ? 'Select an end date or apply one day' : '20 Nov to 19 Dec available'}</small>`
  }
  function pickDay(t) {
    if (!draft.step) {
      draft.a = t
      draft.b = t
      draft.step = 1
      $$('.quick button').forEach((el) =>
        el.setAttribute('aria-pressed', 'false'),
      )
    } else {
      draft.b = Math.max(draft.a, t)
      draft.a = Math.min(draft.a, t)
      draft.step = 0
    }
    paintCalendar()
    $('[data-day="' + t + '"]').focus({ preventScroll: true })
  }
  function applyDates(from = draft.a, to = draft.b + DAY) {
    Object.assign(state, { from, to })
    render()
    $('[data-act=date]').focus({ preventScroll: true })
  }
  function menuKeys(e) {
    const { key, target } = e
    if (key === 'Escape' && $('.pop')) {
      e.preventDefault()
      closePop(true)
      return
    }
    if (target.id === 'area' && (key === 'ArrowDown' || key === 'ArrowUp')) {
      e.preventDefault()
      areaPicker()
      return
    }
    if (target.closest('#zones')) {
      const opts = $$('.zone[role=option]'),
        i = opts.indexOf(target)
      let next = {
        ArrowDown: i + 1,
        ArrowUp: i - 1,
        Home: 0,
        End: opts.length - 1,
      }[key]
      if (key.length === 1 && /[a-z]/i.test(key))
        next = areas.findIndex((area) =>
          area.toLowerCase().startsWith(key.toLowerCase()),
        )
      if (next == null || (next === -1 && key !== 'ArrowUp')) return
      e.preventDefault()
      target.tabIndex = -1
      const focus = opts[(next + opts.length) % opts.length]
      focus.tabIndex = 0
      focus.focus()
    } else if (target.dataset.day && key.startsWith('Arrow')) {
      const day =
        +target.dataset.day +
        { ArrowUp: -7, ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1 }[key] * DAY
      e.preventDefault()
      if (day < first || day >= end) return
      draft.month = new Date(day).getUTCMonth()
      paintCalendar()
      $('[data-day="' + day + '"]').focus()
    }
  }
  listen('keydown', menuKeys)
  listen('focusin', (e) => {
    if ($('.pop') && !e.target.closest('.filters')) closePop()
  })
  const stationButton = (s) =>
    `<button data-st="${s.id}" class="stationBtn">${s.name}</button>`
  const arrow = `<td class="arrow">${icon('next')}</td>`
  function highlightIssue(el) {
    const box = el.closest('.issueBody')
    if (!box) return
    const active = el.dataset.kind
    $$('[data-kind]', box).forEach((item) =>
      item.classList.toggle('dim', active !== item.dataset.kind),
    )
    const n = $('.issueList [data-kind="' + active + '"] b', box).textContent
    $('.dialText b', box).textContent = n
    $('.dialText small', box).textContent =
      fmt((100 * n) / Number(box.dataset.total), 1) + '%'
  }
  function clearIssue(el) {
    const box = el.closest('.issueBody')
    if (!box) return
    $$('.dim', box).forEach((item) => item.classList.remove('dim'))
    $('.dialText b', box).textContent = box.dataset.total
    $('.dialText small', box).textContent = 'Total'
  }
  const table = (heads, rows) =>
    `<div class="twrap"><table><thead><tr>${heads.map((h) => '<th>' + h + '</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  const filteredStations = () =>
    model.list.filter(
      (s) =>
        state.status === 'All' ||
        (state.status === 'Attention'
          ? s.rank > 0
          : labels[s.rank] === state.status),
    )
  function filteredFaults() {
    const { faultTab, kind } = state
    return model.faults
      .filter((f) => {
        if (kind && f.code !== kind) return false
        const open = f.stop >= model.to
        switch (faultTab) {
          case 'No ticket':
            return open && !f.ticket
          case 'Urgent':
            return open && !f.ticket && f.rank === 3
          case 'Open':
            return open
          case 'Resolved':
            return !open
          default:
            return true
        }
      })
      .sort((a, b) =>
        ['All', 'Resolved'].includes(faultTab)
          ? b.start - a.start
          : priority(a, b),
      )
  }
  function queue(tab, kind = '') {
    Object.assign(state, { page: 'Faults', status: 'All', faultTab: tab, kind })
    render()
    window.scrollTo(0, 0)
  }
  // The frame clips all four corners. Only its inner scroller owns a scrollbar.
  function openDialog(html, sheet = false, kind = '') {
    if (disposed || !dialog.isConnected) return
    cancelDialogExit()
    hideTip()
    dialog.removeAttribute('aria-label')
    dialog.className = sheet ? 'sheet' : kind
    const template = document.createElement('template')
    template.innerHTML = html.trim()
    const header = template.content.firstElementChild
    const scroller = document.createElement('div')
    scroller.className = 'modalScroll'
    header.remove()
    scroller.append(template.content)
    dialog.replaceChildren(header, scroller)
    if (!dialog.open) {
      dialog.showModal()
    } else header.querySelector('button.close')?.focus({ preventScroll: true })
    $('.lookup', dialog)?.focus()
  }
  const dialogHead = (title) =>
    `<div class="dialoghead between"><h2 id="dialogTitle">${title}</h2>${closeBtn}</div>`
  function guide() {
    openDialog(
      dialogHead('Data guide') +
        `<div class="pad guide">
 <h3>Network health</h3><p>The snapshot uses 23:59 Dhaka time on the last selected day. The most severe open fault sets station priority. Watch combines medium and low. Clear means no open fault. The export has no live availability signal.</p>
 <h3>Dispatch priority</h3><p>Start with severity, then check for 72 hours without session starts, a missing ticket, more open faults and the oldest lead issue. Age and technician refer to that issue. Urgent lists critical faults without a matching ticket. Select a station to see all faults.</p>
 <h3>Performance</h3><p>Starts determine the reporting day. Where revenue is blank, it is rebuilt as kWh × station price. The dashed line covers the preceding period of equal length when fully available. Totals are rounded for display.</p>
 <h3>Network insights</h3><p>Idle chargers have gone over 48 hours without a start after at least seven days averaging 1.5 or more starts per day. Daily risk estimates their earlier average revenue over up to 14 days. A fault needs verification if it is still high or critical and has at least three starts more than a day after it was reported. Recurring means the same fault type appears more than once on one charger.</p>
 <p>Average session length uses completed session durations. DC share counts sessions on DC chargers. Revenue per session divides total revenue by session starts. Trend lines for idle chargers, risk, fault checks and revenue change use up to seven daily snapshots of the selected window.</p>
 <h3>Peak demand and utilisation</h3><p>The peak hour has the most starts across the period. Cell colour shows average starts per matching weekday. Select a cell to see stations. Utilisation divides occupied minutes by all installed charger minutes, merging overlaps and clipping to the period. It does not measure uptime. The marker on each bar shows average occupancy across all selected chargers.</p>
 <h3>Station map</h3><p>Area labels show the highest open priority, total session starts or charger utilisation. Select an area to see its five stations. Dots use the supplied station coordinates. The map is a condensed overview for dispatch planning. No routes or technician locations are inferred. Map geometry from <a href="https://openfreemap.org/" target="_blank" rel="noopener">OpenFreeMap</a> and <a href="https://openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a>, © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a> under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">Open Database License</a>.</p>
 <h3>Compare stations</h3><p>Comparison starts with the closest other station in the selected area or network. Distances are straight lines between coordinates. Choose either station name to change the pair. Daily starts per charger adjusts for station size and days selected.</p>
 <h3>Source quality</h3><p>20 Nov to 19 Dec 2026. Of 16,562 rows, 12 duplicates, 4 zero-duration sessions and 6 negative energy records were excluded. Another 19 cases show two sessions with different IDs starting on the same charger at the same minute; both are kept because the export cannot tell which is right. Lost revenue is an estimate from each charger’s previous 14 days. Nine missing revenue amounts remain in the session and energy counts. Faults that close after the cutoff stay open in that snapshot.</p>
 </div>`,
    )
  }
  function search() {
    openDialog(
      `<div class="dialoghead flex">${icon('search')}<input id="dialogTitle" aria-label="Search by station, area or ID" class="lookup" placeholder="Station, area or ID" autocomplete="off">${closeBtn}</div><div class="results"></div>`,
    )
    dialog.setAttribute('aria-label', 'Search stations')
    const input = $('.lookup')
    function update() {
      const rows = model.list.filter((s) =>
        (s.id + ' ' + s.name + ' ' + s.area)
          .toLowerCase()
          .includes(input.value.trim().toLowerCase()),
      )
      $('.results').innerHTML =
        rows
          .map(
            (s) =>
              `<button class="result" data-st="${s.id}"><span>${s.name} <small> &nbsp;${s.id}</small></span>${badge(s.rank)}</button>`,
          )
          .join('') ||
        blank(
          'No matching stations',
          state.area === 'All areas'
            ? 'Try a different name.'
            : 'Searching ' + state.area + ' only.',
          state.area !== 'All areas',
        )
    }
    bindResults(input, update)
  }
  let comparison, comparisonOrigin
  function startCompare() {
    const origin =
      dialog.open && dialog.classList.contains('sheet') ? selected : null
    comparisonOrigin = origin
    const a = origin || model.list[0]
    const b = model.list
      .filter((x) => x.id !== a.id)
      .sort((l, r) => kilometres(l, a) - kilometres(r, a))[0]
    if (!b) return
    comparison = [a, b]
    showComparison()
  }
  function showComparison() {
    const [a, b] = comparison
    const row = (name, fn, chart = false) => {
      const nums = comparison.map(fn)
      const divisor = chart ? Math.max(1, ...nums) : 1
      return `<tr><th scope="row">${name}</th>${nums.map((v, i) => `<td>${typeof v === 'string' ? v : fmt(v, 1)}${chart ? `<span class="track"><i style="width:${(100 * v) / divisor}%"></i></span>` : ''}</td>`).join('')}</tr>`
    }
    const stationHead = (s, i) =>
      `<button class="comparePick" data-pick="${i}" aria-label="Change station ${i + 1}, ${s.name}"><span>${s.name}</span>${icon('down')}</button>`
    const distance = kilometres(a, b)
    const data = `<div class="dialoghead between"><div>${comparisonOrigin ? '<button data-act="returnDetail" class="link back">' + icon('prev') + 'Station details</button>' : ''}<h2 id="dialogTitle">Compare stations</h2><small>${state.area} · ${range(state.from, state.to)} 2026</small></div>${closeBtn}</div>
 <div class="compareBody">
 <div class="comparisonHead"><span class="separation">${icon('pin')}${distance < 1 ? Math.round(distance * 1000) + ' m' : fmt(distance, 1) + ' km'} apart<small>Straight line</small></span>${stationHead(a, 0)}${stationHead(b, 1)}</div>
 <table><tbody>
 ${row('Priority', (s) => badge(s.rank))}
 ${row('Open faults', (s) => s.open.length)}
 ${row('Without ticket', (s) => s.open.filter((f) => !f.ticket).length)}
 ${row('Chargers', (s) => s.chargers.length)}
 ${row('Utilisation', (s) => fmt(s.util, 1) + '%')}
 ${row('Sessions', (s) => s.sessions.length, true)}
 ${row('Daily starts per charger', (s) => s.sessions.length / (s.chargers.length * (model.span / DAY)))}
 ${row('Energy (kWh)', (s) => sum(s.sessions, 'Energy'), true)}
 ${row('Revenue (BDT)', (s) => sum(s.sessions, 'Revenue'), true)}
 ${row('Latest start', (s) => (s.last ? date(s.last.start) + ' · ' + clock(s.last.start) : 'No record'))}
 </tbody></table>
 <div class="comparisonHead openCompared"><span></span>${comparison.map((s) => `<button class="link" data-st="${s.id}">Details ${icon('next')}</button>`).join('')}</div>
 </div>`
    openDialog(data, false, 'compareModal')
  }
  function chooseComparison(index) {
    const other = comparison[1 - index]
    const list = model.list
      .filter((x) => x.id !== other.id)
      .sort((a, b) => kilometres(other, a) - kilometres(other, b))
    openDialog(
      `<div class="dialoghead flex"><button class="close" data-act="returnCompare" aria-label="Back to comparison">${icon('prev')}</button><input id="dialogTitle" class="lookup" aria-label="Find a station" placeholder="Station, area or ID">${closeBtn}</div><div class="small pickStart">Distance from ${other.name}</div><div class="results"></div>`,
    )
    const input = $('.lookup')
    function updateList() {
      const rows = list.filter((s) =>
        (s.id + ' ' + s.name + ' ' + s.area)
          .toLowerCase()
          .includes(input.value.trim().toLowerCase()),
      )
      $('.results').innerHTML =
        rows
          .map(
            (s) =>
              `<button class="result" data-match="${s.id}" data-idx="${index}"><span>${s.name}<small> · ${fmt(kilometres(s, other), 2)} km</small></span>${badge(s.rank)}</button>`,
          )
          .join('') || blank('No matching stations')
    }
    bindResults(input, updateList)
  }
  function bindResults(input, update) {
    input.oninput = () => {
      update()
      $('.modalScroll').scrollTop = 0
    }
    input.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        $('.result')?.click()
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        $('.result')?.focus()
      }
    }
    update()
  }
  function byHour(i, h) {
    originHour = [i, h]
    const rows = model.list
      .map((s) => ({
        ...s,
        hits: s.sessions.filter(
          (x) =>
            (i === -1 || (new Date(x.start).getUTCDay() + 6) % 7 === i) &&
            new Date(x.start).getUTCHours() === h,
        ).length,
      }))
      .filter((s) => s.hits)
      .sort((a, b) => b.hits - a.hits)
    const total = rows.reduce((n, s) => n + s.hits, 0)
    const heading = `<div class="dialoghead between"><div><h2 id="dialogTitle">${i < 0 ? 'All days' : days[i]} · ${pad(h)}:00 – ${pad((h + 1) % 24)}:00</h2><small>${range(state.from, state.to)} · ${state.area} · ${fmt(total)} starts</small></div>${closeBtn}</div>`
    openDialog(
      heading +
        (rows.length
          ? table(
              ['Station', 'Chargers', 'Starts', ''],
              rows.map(
                (s, j) =>
                  `<tr data-st="${s.id}"><td>${stationButton(s)}</td><td>${s.chargers.length}</td><td><div class="hit"><span class="track"><i style="width:${(s.hits / rows[0].hits) * 100}%;--i:${Math.min(6, j)}"></i></span><b>${s.hits}</b></div></td>${arrow}</tr>`,
              ),
            )
          : blank('No sessions in this hour')),
      false,
      'hourModal',
    )
  }
  function detail(s, faultId) {
    selected = s
    state.detailTab = s.open.length || s.faults.length ? 'Faults' : 'Chargers'
    state.limit = 15
    openDialog(
      `<div class="between dialoghead"><div>${originHour ? '<button class="link back" data-act="back">Back to peak demand</button>' : ''}<h2 id="dialogTitle">${s.name} ${badge(s.rank)}</h2><small>${s.id} · ${s.area} · ${range(state.from, state.to)} 2026</small></div><div class="flex detailTools"><button class="control square locateBtn" data-findpin="${s.id}" data-tip="Locate on map" aria-label="Locate on map">${icon('pin')}</button><button class="control compareBtn" data-act="compare" aria-label="Compare stations">${icon('compare')}<span>Compare</span></button>${closeBtn}</div></div>
 <div class="detail">${s.silent ? `<div class="notice"><b>No starts in 72 hours.</b> ${s.last ? 'Last start on ' + date(s.last.start) + ' at ' + clock(s.last.start) + '.' : ''} Check connectivity.</div>` : ''}
 <div class="card pad between"><div><small>Open faults</small><h2>${s.open.length}</h2></div><div><small>Utilisation</small><h2>${fmt(s.util, 1)}%</h2></div><div><small>Revenue (BDT)</small><h2>${fmt(s.sessions.reduce((n, x) => n + value(x, 'Revenue'), 0))}</h2></div></div>
 ${chartTools.detailTrend(s)}
 <div id="tabs"></div><div id="records"></div></div>`,
      true,
    )
    records()
    chartTools.mountCharts()
    if (faultId) {
      const item = $('[data-event="' + faultId + '"]')
      if (item) {
        item.classList.add('targetEvent')
        item.scrollIntoView({ block: 'nearest' })
      }
    }
  }
  function records() {
    const s = selected,
      tab = state.detailTab
    $('#tabs').innerHTML = group(
      ['Faults', 'Chargers', 'Sessions'],
      tab,
      'record',
    )
    let body = ''
    if (tab === 'Faults') {
      const events = [
        ...s.open,
        ...s.faults
          .filter((f) => f.stop < state.to)
          .sort((a, b) => b.start - a.start),
      ]
      body = events.length
        ? `<div class="pad">${events
            .map((f, idx) => {
              const active = f.stop >= state.to
              return `<div data-event="${f.fault_id}" class="event" style="--i:${Math.min(6, idx)};--tint:${active ? tints[f.rank] : tints[0]}"><span class="eventMarker" aria-hidden="true">${icon(priorityIcon(f.rank, f.severity))}</span><div class="between"><b>${badge(f.rank, capital(f.severity))} ${names[f.code]}</b><small>${active ? 'Open · ' + age(state.to - f.start) : 'Resolved ' + date(f.stop) + ' ' + clock(f.stop)}</small></div><p>${f.fault_id} · ${f.charger_id} · ${date(f.start)}, ${clock(f.start)}</p><p>${f.ticket ? f.ticket.ticket_id + ' · ' + f.ticket.technician : 'No technician ticket'}</p></div>`
            })
            .join('')}</div>`
        : blank('No faults during this period')
    } else if (tab === 'Chargers') {
      body = table(
        ['Charger', 'Type', 'Open faults', 'Sessions'],
        s.chargers.map((c) => {
          const fs = s.open.filter((f) => f.charger_id === c.charger_id)
          return `<tr><td>${c.charger_id}</td><td>${c.type}</td><td>${fs.length ? badge(fs[0].rank, fs.length + ' open') : badge(0)}</td><td>${s.sessions.filter((x) => x.charger_id === c.charger_id).length}</td></tr>`
        }),
      )
    } else {
      body = s.sessions.length
        ? table(
            ['Start', 'Charger', 'Minutes', 'kWh', 'BDT'],
            s.sessions
              .slice(0, state.limit)
              .map(
                (x) =>
                  `<tr><td>${date(x.start)}, ${clock(x.start)}<small>${x.session_id}</small></td><td>${x.charger_id.slice(-2)}</td><td>${(x.stop - x.start) / 60000}</td><td>${fmt(x.energy_kwh, 2)}</td><td>${x.revenue_bdt === null ? 'Missing' : fmt(x.revenue_bdt, 2)}</td></tr>`,
              ),
          ) +
          (state.limit < s.sessions.length
            ? `<div class="pad"><button class="link" data-act="more">Show more (${s.sessions.length - state.limit} left)</button></div>`
            : '')
        : blank('No sessions started during this period')
    }
    $('#records').innerHTML = '<div class="card list">' + body + '</div>'
  }
  function download() {
    const faults = state.page === 'Faults'
    const rows = faults
      ? [
          [
            'Fault ID',
            'Station',
            'Charger',
            'Issue',
            'Severity',
            'Reported',
            'Resolved',
            'Technician',
          ],
          ...filteredFaults().map((f) => [
            f.fault_id,
            f.station_id,
            f.charger_id,
            f.code,
            f.severity,
            f.reported_at,
            f.stop < state.to ? f.resolved_at : 'Open',
            f.ticket?.technician || 'Unassigned',
          ]),
        ]
      : [
          [
            'Station ID',
            'Station',
            'Area',
            'Priority',
            'Open faults',
            'Chargers',
            'Sessions',
            'Utilisation %',
            'Recorded BDT',
            'Energy kWh',
          ],
          ...filteredStations().map((s) => [
            s.id,
            s.name,
            s.area,
            labels[s.rank],
            s.open.length,
            s.chargers.length,
            s.sessions.length,
            s.util.toFixed(2),
            ...['Revenue', 'Energy'].map((m) =>
              s.sessions.reduce((n, x) => n + value(x, m), 0).toFixed(2),
            ),
          ]),
        ]
    const a = document.createElement('a')
    a.href = URL.createObjectURL(
      new Blob([rows.map((r) => r.join(',')).join('\r\n')], {
        type: 'text/csv',
      }),
    )
    a.download =
      'GridPulse-' +
      (faults ? 'faults' : 'stations') +
      '-' +
      iso(state.from) +
      '-' +
      iso(state.to - DAY) +
      '.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  listen('keydown', (e) => {
    if (
      e.key === 'Escape' &&
      !dialog.open &&
      document.body.classList.contains('mapOn')
    ) {
      e.preventDefault()
      mapTools.fullMap()
    }
  })

  function reset() {
    Object.assign(state, {
      from: end - 7 * DAY,
      to: end,
      area: 'All areas',
      status: 'All',
      faultTab: 'Open',
      kind: '',
    })
    render()
  }
  // Use motion only on state changes or on entering the viewport.
  const revealPanels = new IntersectionObserver(
    (items) =>
      items.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.classList.add('entered')
        revealPanels.unobserve(entry.target)
      }),
    { threshold: 0.06 },
  )
  function observePanels() {
    revealPanels.disconnect()
    $$('.more>.card, .signalGrid .pulseK, .mapCard, .middle .card').forEach((el) => revealPanels.observe(el))
  }
  function showTip(html, x, y) {
    const t = dialog.open ? dialog : tipParent
    if (tip.parentElement !== t) t.appendChild(tip)
    tip.innerHTML = html
    tip.style.left =
      Math.min(
        innerWidth - tip.offsetWidth - 10,
        Math.max(10, x - tip.offsetWidth / 2),
      ) + 'px'
    tip.style.top =
      (y - tip.offsetHeight > 16 ? y - tip.offsetHeight - 12 : y + 18) + 'px'
  }
  function hideTip() {
    tip.textContent = ''
  }
  function hover(e) {
    const el = e.target.closest('[data-tip]')
    if (el) {
      const r = el.getBoundingClientRect()
      showTip(el.dataset.tip, r.left + r.width / 2, r.top)
    }
    const part = e.target.closest('[data-kind]')
    if (part) highlightIssue(part)
    const cell = e.target.closest('.cell')
    if (cell) {
      const [row, col] = cell.dataset.heat.split(',')
      $$(
        '.cell[data-heat^="' + row + ',"],.cell[data-heat$=",' + col + '"]',
      ).forEach((c) => c.classList.add('linked'))
    }
  }
  function unhover(e) {
    if (e.target.closest('[data-tip]')) hideTip()
    const part = e.target.closest('[data-kind]')
    if (part) clearIssue(part)
    if (e.target.closest('.cell'))
      $$('.cell.linked').forEach((c) => c.classList.remove('linked'))
  }
  listen('pointerover', hover)
  listen('focusin', hover)
  listen('pointerout', unhover)
  listen('focusout', unhover)
  listen('scroll', hideTip, true)
  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    closeDialogSmooth()
  }, { signal: events.signal })
  dialog.onclose = () => {
    if (dialog.open) return
    cancelDialogExit()
    originHour = null
    hideTip()
    tipParent.appendChild(tip)
    dialog.innerHTML = ''
    dialog.removeAttribute('aria-label')
  }
  listen('keydown', (e) => {
    if (
      model &&
      e.key === '/' &&
      !$('#kpiDialog[open]') &&
      !document.body.classList.contains('mapOn') &&
      !dialog.open &&
      !e.target.closest('input,select')
    ) {
      e.preventDefault()
      closePop()
      search()
    }
    if (e.key === 'Escape') {
      hideTip()
    }
    if (
      e.target.closest('.slats') &&
      ['ArrowRight', 'ArrowLeft'].includes(e.key)
    ) {
      e.preventDefault()
      const target =
        e.key === 'ArrowRight'
          ? e.target.nextElementSibling
          : e.target.previousElementSibling
      if (target) {
        e.target.tabIndex = -1
        target.tabIndex = 0
        target.focus()
      }
    }
    if (
      e.target.closest('.result') &&
      ['ArrowDown', 'ArrowUp'].includes(e.key)
    ) {
      const target =
        e.key === 'ArrowDown'
          ? e.target.nextElementSibling
          : e.target.previousElementSibling || $('.lookup')
      e.preventDefault()
      target?.focus()
    }
    const key = e.key,
      cell = e.target.closest('[data-heat].cell')
    if (cell && key.startsWith('Arrow')) {
      e.preventDefault()
      let cells = $$('.cell'),
        idx = cells.indexOf(cell),
        next =
          cells[
            idx +
              { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 24, ArrowUp: -24 }[key]
          ]
      if (next) {
        cell.tabIndex = -1
        next.tabIndex = 0
        next.focus()
      }
    }
  })
  listen('click', (e) => {
    const el = e.target.closest('button,tr[data-st],circle[data-kind]')
    if (!e.target.closest('.pop,[data-act=date],[data-act=areas]')) closePop()
    if (e.target === dialog) {
      const r = dialog.getBoundingClientRect()
      if (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        closeDialogSmooth()
    }
    if (!el) return
    const d = el.dataset
    if (!model && d.act !== 'retry') return
    hideTip()
    if (d.act === 'retry-map') return mapTools.loadStreets()
    if (d.findpin) {
      // A station opened from a KPI may have two dialogs to dismiss.
      if (dialog.open) dialog.close()
      $('#kpiDialog[open]')?.close()
      return mapTools.locateStation(d.findpin)
    }
    if (d.geo || d.layer || d.mapkey || d.spot) return mapTools.mapAction(d)
    if (d.zone != null) return chooseZone(+d.zone)
    if (d.month) {
      draft.month += +d.month
      paintCalendar()
      return
    }
    if (d.day) return pickDay(+d.day)
    if (d.days) return applyDates(end - DAY * Number(d.days), end)
    if (d.match) {
      comparison[+d.idx] = model.list.find((x) => x.id === d.match)
      showComparison()
      return
    }
    if (d.pick != null) return chooseComparison(+d.pick)
    if (d.st)
      return detail(
        model.list.find((s) => s.id === d.st),
        el.closest('[data-fid]')?.dataset.fid,
      )
    if (d.heat) return byHour(...d.heat.split(',').map(Number))
    if (d.page || d.level || d.status) {
      state.page = d.page || 'Stations'
      state.status = d.level || d.status || 'All'
      state.faultTab = 'Open'
      state.kind = ''
      render()
      if (!d.status || d.status === 'Attention') window.scrollTo(0, 0)
      return
    }
    if (d.faults) {
      state.faultTab = d.faults
      render()
      return
    }
    if (d.kind || d.queue) return queue(d.queue || 'Open', d.kind)
    if (d.metric) return chartTools.switchMetric(d.metric, !e.detail)
    if (d.record) {
      state.detailTab = d.record
      records()
      if (!e.detail) $('[data-record="' + d.record + '"]').focus()
      return
    }
    const actions = {
      back: () => byHour(...originHour),
      date: calendar,
      areas: areaPicker,
      apply: () => applyDates(),
      cancel: () => closePop(true),
      export: download,
      guide,
      close: closeDialogSmooth,
      reset,
      search,
      more: () => {
        state.limit += 30
        records()
      },
      retry: boot,
      clearKind: () => queue(state.faultTab),
      compare: startCompare,
      returnCompare: showComparison,
      returnDetail: () => detail(comparisonOrigin),
      map: mapTools.jumpMap,
    }
    actions[d.act]?.()
  })
  const motionMedia = matchMedia('(prefers-reduced-motion: reduce)')
  function syncMotionPreference() {
    document.documentElement.classList.toggle('paused', motionMedia.matches)
  }
  motionMedia.addEventListener('change', syncMotionPreference)
  syncMotionPreference()

  boot()
  return {
    mountView,
    setRanking(ranking) {
      state.ranking = ranking
    },
    destroy() {
      disposed = true
      events.abort()
      revealPanels.disconnect()
      chartTools.destroy()
      mapTools.destroy()
      motionMedia.removeEventListener('change', syncMotionPreference)
      cancelDialogExit()
      dialog.onclose = null
      if (dialog.open) dialog.close()
      if (tip.parentNode !== tipParent) tipParent.appendChild(tip)
    },
  }
}

// GridPulse smooth motion v1
