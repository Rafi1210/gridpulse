import { fmt, labels, names, utilisation } from './data'
import { icon, badge } from './markup'
const $ = (q, el = document) => el.querySelector(q)
const $$ = (q, el = document) => [...el.querySelectorAll(q)]

// Original local OpenFreeMap drawing. No external API key or map calls.
export function createMap(state, dialog, detail, render) {
  let model, areas, paths2D
  let geo, geoObserver, mapWindow, mapEvents
  const lifetime = new AbortController()
  let streetStatus = 'idle'

  // Station positions are independent of the optional street drawing.
  function showStatus() {
    const status = $('#networkMap .mapStatus')
    if (!status) return
    status.hidden = streetStatus === 'ready'
    status.innerHTML = streetStatus === 'failed'
      ? 'Street map unavailable. <button data-act="retry-map">Retry</button>'
      : 'Loading streets…'
  }

  async function loadStreets() {
    if (streetStatus === 'loading' || lifetime.signal.aborted) return
    streetStatus = 'loading'
    showStatus()
    try {
      const response = await fetch('/data/dhaka-map.json', { signal: lifetime.signal })
      if (!response.ok) throw new Error('Map request failed: ' + response.status)
      const data = await response.json()
      const paths = {}
      for (const key of ['town','block','green','airport','water','stream','rail','lane','road','major']) {
        if (typeof data[key] !== 'string' || !data[key]) throw new Error('Missing layer: ' + key)
        paths[key] = new Path2D(data[key])
      }
      if (lifetime.signal.aborted) return
      paths2D = paths
      streetStatus = 'ready'
    } catch (error) {
      if (lifetime.signal.aborted) return
      streetStatus = 'failed'
      console.warn('Cannot draw Dhaka streets', error)
    }
    showStatus()
    if (mapWindow?.isConnected && paths2D) repaintMap(false)
  }
  const measurePen = document.createElement('canvas').getContext('2d')
  const mapColours = ['#069d79', '#4170ee', '#ed892c', '#e34461']
  const pinSVG =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M11.5 1 3 11h6l-1 8L17 8h-6z" fill="currentColor"/></svg>'
  // Web Mercator positions in the local vector drawing, in units of 1/2048 tile at z12.
  function projected(s) {
    const rad = (s.lat * Math.PI) / 180
    return {
      x: (((s.lng + 180) * 4096) / 360 - 3074) * 2048,
      y: ((1 - Math.asinh(Math.tan(rad)) / Math.PI) * 2048 - 1767) * 2048,
    }
  }
  function drawStreets(el, t) {
    const ctx = el.getContext('2d'),
      dpr = Math.min(2, Math.max(1.5, devicePixelRatio))
    const { w, h, sx, sy, dx, dy } = t
    el.width = Math.round(w * dpr)
    el.height = Math.round(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = '#ecf1f6'
    ctx.fillRect(0, 0, w, h)
    ctx.transform(sx, 0, 0, sy, dx, dy)
    const unit = Math.sqrt(sx * sy)
    const fill = (k, color) => {
      ctx.fillStyle = color
      ctx.fill(paths2D[k], 'evenodd')
    }
    const line = (k, color, width) => {
      ctx.strokeStyle = color
      ctx.lineWidth = width / unit
      ctx.stroke(paths2D[k])
    }
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    fill('town', '#e4eaf2')
    fill('block', '#dce4f0')
    fill('green', '#cce9dc')
    fill('airport', '#d6e0ec')
    fill('water', '#b4d9fa')
    line('stream', '#b5d9f7', 1.2)
    const thickness = Math.max(0.88, Math.min(1.9, (unit / 0.14) ** 0.48))
    line('rail', '#cad4e2', 1.4 * thickness)
    line('lane', '#fcfdff', 1.05 * thickness)
    line('road', '#d2dce9', 2.4 * thickness)
    line('major', '#c5d3e7', 4.4 * thickness)
    line('road', '#fff', 1.9 * thickness)
    line('major', '#fff', 3.1 * thickness)
    el.dataset.rendered = '1'
  }
  function mountMap(nextModel, nextAreas) {
    model = nextModel
    areas = nextAreas
    geoObserver?.disconnect()
    mapEvents?.abort()
    const win = $('.mapWindow')
    mapWindow = win
    if (!win) return
    mapEvents = new AbortController()
    const on = (type, handler, options = {}) => win.addEventListener(type, handler, { ...options, signal: mapEvents.signal })
    geo = {
      scope: state.area === 'All areas' ? '' : state.area,
      zoom: 1,
      x: 0,
      y: 0,
      index: 0,
    }
    repaintMap(false)
    if (streetStatus === 'idle') loadStreets()
    else showStatus()
    geoObserver = new ResizeObserver(() => {
      if (!win.isConnected || win !== mapWindow) return
      if (geo.matrix?.w !== win.clientWidth || geo.matrix?.h !== win.clientHeight) repaintMap(false)
    })
    geoObserver.observe(win)
    let drag = null
    const stage = $('.vectorStage')
    // Coalesce rapid wheel events, then zoom around the pointer.
    let wheelTimer, wheelDelta = 0, anchor
    mapEvents.signal.addEventListener('abort', () => clearTimeout(wheelTimer))
    on('wheel', (e) => {
      if (e.ctrlKey || e.metaKey || !geo.matrix || drag) return
      e.preventDefault()
      if (!e.deltaY) return
      const rect = win.getBoundingClientRect()
      anchor = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? win.clientHeight : 1
      wheelDelta += e.deltaY * unit
      clearTimeout(wheelTimer)
      wheelTimer = setTimeout(() => {
        if (win !== mapWindow || !win.isConnected || !geo.matrix) return
        const old = geo.zoom
        const next = Math.max(1, Math.min(3.4, old * Math.exp(-wheelDelta * .0022)))
        wheelDelta = 0
        if (Math.abs(old - next) < .0001) return
        const ratio = next / old
        const { w, h, west } = geo.matrix
        const east = w > 550 ? 60 : 22
        geo.x = ratio * geo.x + (1 - ratio) * (anchor.x - (w + west - east) / 2)
        geo.y = ratio * geo.y + (1 - ratio) * (anchor.y - (h - 25) / 2)
        geo.zoom = next
        if (next === 1) geo.x = geo.y = 0
        repaintMap()
      }, 55)
    }, { passive: false })
    on('pointerdown', (e) => {
      if (e.target.closest('button,a') || e.button !== 0) return
      stage.getAnimations().forEach(animation => animation.cancel())
      drag = { x: e.clientX, y: e.clientY }
      win.setPointerCapture(e.pointerId)
    })
    on('pointermove', (e) => {
      if (!drag) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      stage.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'
    })
    function release(e) {
      if (!drag) return
      geo.x += e.clientX - drag.x
      geo.y += e.clientY - drag.y
      drag = null
      stage.style.transform = ''
      repaintMap(false)
    }
    on('pointerup', release)
    on('pointercancel', () => {
      drag = null
      stage.style.transform = ''
    })
  }
  function geoOrder() {
    const list = model.list.filter((s) => !geo.scope || geo.scope === s.area)
    if (state.layer === 'Demand')
      list.sort((a, b) => b.sessions.length - a.sessions.length)
    if (state.layer === 'Utilisation') list.sort((a, b) => a.util - b.util)
    return list
  }
  function mapLayout(w, h, points) {
    const minX = Math.min(...points.map((p) => p.x)),
      maxX = Math.max(...points.map((p) => p.x)),
      minY = Math.min(...points.map((p) => p.y)),
      maxY = Math.max(...points.map((p) => p.y))
    const desktop = innerWidth > 865,
      west = desktop ? 291 : 0,
      east = w > 550 ? 60 : 22
    const available = w - west - east
    const syFit = (h - 143) / Math.max(maxY - minY, 375)
    const sxFit =
      (available - Math.min(226, available * 0.47)) / Math.max(maxX - minX, 360)
    const sy = Math.min(syFit, sxFit * 1.24) * geo.zoom
    const sx = Math.min(sxFit, syFit * (geo.scope ? 1.22 : 2.16)) * geo.zoom
    let dx = (w + west - east) / 2 - ((minX + maxX) / 2) * sx
    let dy = (h - 25) / 2 - ((minY + maxY) / 2) * sy
    geo.x = Math.max(
      -available * 0.43 * geo.zoom,
      Math.min(available * 0.43 * geo.zoom, geo.x),
    )
    geo.y = Math.max(-h * 0.43 * geo.zoom, Math.min(h * 0.43 * geo.zoom, geo.y))
    dx += geo.x
    dy += geo.y
    return { w, h, sx, sy, dx, dy, west }
  }
  function mapColour(rank, metric, max) {
    if (state.layer === 'Priority') return mapColours[rank]
    if (state.layer === 'Demand')
      return metric >= max * 0.8
        ? '#2743ca'
        : metric >= max * 0.5
          ? '#4c76ef'
          : '#7897d9'
    return metric < 10 ? '#d57b12' : metric < 20 ? '#4271e2' : '#067e86'
  }
  function repaintMap(animate = true) {
    const win = mapWindow
    if (!win?.isConnected || !geo) return
    const { clientWidth: w, clientHeight: h } = win
    if (!w || !h) return
    const list = geoOrder()
    geo.index = Math.min(list.length - 1, Math.max(0, geo.index))
    const current = list[geo.index]
    const t = mapLayout(w, h, list.map(projected)),
      last = geo.matrix
    const { sx, sy, dx, dy, west } = t
    const dots = list.map((s) => {
      let p = projected(s)
      return { s, x: p.x * sx + dx, y: p.y * sy + dy }
    })
    const detail = !!geo.scope
    $('.mapScope').textContent =
      (geo.scope || 'Dhaka') + ' · ' + list.length + ' stations'
    const groups = detail
      ? dots.map((d) => [d])
      : [...new Set(list.map((s) => s.area))].map((a) =>
          dots.filter((d) => d.s.area === a),
        )
    const groupInfo = groups.map((points) => {
      const items = points.map((p) => p.s)
      const station = items[0],
        key = detail ? station.id : station.area
      const total = items.reduce((n, s) => n + s.sessions.length, 0)
      return {
        key,
        items,
        points,
        total,
        occupied: utilisation(items),
        rank: Math.max(...items.map((s) => s.rank)),
        selected: items.includes(current),
        x: points.reduce((n, p) => n + p.x, 0) / points.length,
        y: points.reduce((n, p) => n + p.y, 0) / points.length,
      }
    })
    const max = Math.max(1, ...groupInfo.map((g) => g.total))
    const narrow = w < 600
    const areaSides = {
      Uttara: -1,
      Mirpur: -1,
      Dhanmondi: -1,
      Banani: -1,
      Gulshan: 1,
      Mohakhali: -1,
      Motijheel: 1,
      Bashundhara: 1,
    }
    const fixedOffsets = {
      Mohakhali: 33,
      Banani: -17,
      Gulshan: 4,
      Mirpur: -9,
      Bashundhara: -3,
    }
    const limit = (v, min, max) => Math.max(min, Math.min(v, max))
    const pins = $('.mapPins')
    const screenLabels = []
    const links = []
    let markup = ''
    for (const g of groupInfo.sort((a, b) => a.y - b.y)) {
      const active = g.selected,
        metric = state.layer === 'Demand' ? g.total : g.occupied
      const color = mapColour(g.rank, metric, max)
      const value =
        state.layer === 'Priority'
          ? labels[g.rank]
          : state.layer === 'Demand'
            ? fmt(g.total)
            : fmt(g.occupied, 1) + '%'
      const name = detail ? g.items[0].name : g.key
      const text = detail && narrow ? g.items[0].id : name
      const number =
        state.layer !== 'Priority' && (w >= 330 || detail)
          ? ' <strong>' + value + '</strong>'
          : ''
      const size = w < 330 ? 9.6 : narrow ? 10.4 : 11.8
      const showName = text + (number ? ' ' + value : '')
      const leftEdge = west ? west + 12 : 5
      const rightEdge = w - 7
      const pen = measurePen
      pen.font = '620 ' + size + 'px Inter, Arial'
      const width = Math.ceil(
        (narrow ? 34 : 42) + pen.measureText(showName).width + (number ? 5 : 0),
      )
      const side = detail ? (g.x < (w + west) / 2 ? -1 : 1) : areaSides[g.key]
      const far = Math.max(...g.points.map((p) => Math.abs(p.x - g.x))) + 12
      const shift = detail ? 15 : Math.min(narrow ? 20 : 40, far)
      const desiredX = side === 1 ? g.x + shift : g.x - width - shift
      const desiredY = g.y + (!detail ? fixedOffsets[g.key] || 0 : 0)
      const gap = narrow ? 30 : 34
      const minY = 21,
        maxY = h - (narrow && detail ? 115 : 78)
      let found,
        best = Infinity
      // Keep the coordinate dots fixed. Move only labels to avoid collisions.
      for (const direction of [side, -side]) {
        const raw =
          direction === side
            ? desiredX
            : direction === 1
              ? g.x + shift
              : g.x - width - shift
        const x = limit(raw, leftEdge, rightEdge - width)
        for (const n of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]) {
          const y = limit(desiredY + n * gap, minY, maxY)
          const hit = screenLabels.some(
            (r) =>
              r.x < x + width + 4 &&
              r.x + r.w + 4 > x &&
              Math.abs(r.y - y) < gap,
          )
          const behindTools = x + width > w - 56 && y < 151
          const dist =
            Math.abs(y - desiredY) +
            Math.abs(x - raw) +
            (direction === side ? 0 : 28) +
            (hit ? 800 : 0) +
            (behindTools ? 500 : 0)
          if (dist < best) {
            best = dist
            found = { x, y, w: width }
          }
        }
      }
      if (g.x < 0 || g.x > w || g.y < 0 || g.y > h) continue
      if (g.x < west - 15 && g.y < h * 0.86) continue
      screenLabels.push(found)
      const px = found.x,
        py = found.y
      const target = limit(g.x, px + 12, px + width - 12)
      links.push(
        `<path d="M${g.x},${g.y} L${target},${py}" stroke="${color}" stroke-opacity=".7" stroke-dasharray="3 2" stroke-width="1.4"/>`,
      )
      const hint = detail
        ? name + ' · ' + labels[g.rank]
        : name + ' · ' + g.items.length + ' stations'
      const sub =
        state.layer === 'Priority'
          ? g.items.filter((s) => s.rank === 3).length +
            ' critical, ' +
            g.items.filter((s) => s.rank === 2).length +
            ' high'
          : state.layer === 'Demand'
            ? fmt(g.total) + ' starts'
            : fmt(g.occupied, 1) + '% occupied'
      markup += `<button class="mapMark ${active ? 'picked' : ''}" data-mapkey="${g.key}" aria-label="${hint}, ${sub}" data-tip="${hint}<br>${sub}" style="--pin:${color};left:${px}px;top:${py}px;font-size:${size}px;--i:${screenLabels.length}"><span>${pinSVG}</span>${text}${number}</button>`
    }
    const spot = dots
      .map(({ x, y, s }) => {
        const color = mapColour(
          s.rank,
          state.layer === 'Demand' ? s.sessions.length : s.util,
          Math.max(...list.map((s) => s.sessions.length)),
        )
        return `<button tabindex="-1" class="mapDot ${s === current ? 'focusDot' : ''}" data-spot="${s.id}" aria-label="${s.name}" data-tip="${s.name} · ${labels[s.rank]}" style="left:${x}px;top:${y}px;--pin:${color}"></button>`
      })
      .join('')
    pins.innerHTML = `<svg width="${w}" height="${h}" fill="none" aria-hidden="true">${links.join('')}</svg>${spot}${markup}`
    const canvas = $('.mapWindow canvas')
    // Animate the drawing and its station markers together.
    const stage = $('.vectorStage')
    stage.getAnimations().forEach(animation => animation.cancel())
    const changed = !last || Object.keys(t).some((key) => t[key] !== last[key])
    if (paths2D && (changed || !canvas.dataset.rendered)) {
      try {
        drawStreets(canvas, t)
      } catch (error) {
        paths2D = null
        streetStatus = 'failed'
        delete canvas.dataset.rendered
        showStatus()
        console.warn('Street layer unavailable', error)
      }
    }
    if (
      last &&
      animate &&
      last.w === w &&
      last.h === h &&
      (last.sx !== sx || last.sy !== sy) &&
      !document.documentElement.classList.contains('paused')
    ) {
      const scaleX = last.sx / sx,
        scaleY = last.sy / sy
      stage.animate(
        [
          {
            transform: `matrix(${scaleX},0,0,${scaleY},${last.dx - scaleX * dx},${last.dy - scaleY * dy})`,
            opacity: 0.88,
          },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 300, easing: 'cubic-bezier(.2,.78,.24,1)' },
      )
    }
    geo.matrix = t
    $('[data-geo="out"]').disabled =
      geo.zoom === 1 && (!geo.scope || state.area !== 'All areas')
    $('[data-geo="in"]').disabled = geo.zoom >= 3.4
    const tag =
      geo.scope && state.area === 'All areas'
        ? `<button class="allPins" data-geo="fit">${icon('prev')}All areas</button>`
        : ''
    const key =
      state.layer === 'Priority'
        ? labels
            .map(
              (l, i) =>
                `<span style="--tint:${mapColours[i]}"><i class="dot"></i>${l}</span>`,
            )
            .join('')
        : state.layer === 'Demand'
          ? '<span>Session starts · Darker means more</span>'
          : '<span style="--tint:#d57b12"><i class="dot"></i>Below 10%</span><span style="--tint:#4271e2"><i class="dot"></i>10 to 20%</span><span style="--tint:#067e86"><i class="dot"></i>20%+</span>'
    $('.mapKey').innerHTML = tag + '<div>' + key + '</div>'
    const heading =
      state.layer === 'Priority'
        ? 'Review order'
        : state.layer === 'Demand'
          ? 'Most sessions'
          : 'Lowest utilisation'
    const f = current.open[0]
    $('.mapFocus').innerHTML =
      `<div class="between focusHead"><b>${heading}</b><div class="flex"><button data-geo="prev" aria-label="Previous station">${icon('prev')}</button><span>${geo.index + 1} / ${list.length}</span><button data-geo="next" aria-label="Next station">${icon('next')}</button></div></div>
 <div class="focusData">
  <div class="focusStation between"><h3>${current.name}</h3>${badge(current.rank)}</div>
  <p class="focusSub">${current.id} · ${current.chargers.length} chargers · ${current.open.length} open fault${current.open.length === 1 ? '' : 's'}</p>
  <div class="mapStats"><div><small>Sessions</small><b>${fmt(current.sessions.length)}</b></div><div><small>Utilisation</small><b>${fmt(current.util, 1)}%</b></div></div>
  <div class="focusFault">${f ? icon(f.code) + names[f.code] + ' · ' + (f.ticket?.technician || 'No ticket') : icon('check') + 'No open faults'}</div>
 </div>
 <div class="focusActions flex"><button class="primary" data-st="${current.id}">Station details ${icon('go')}</button><button class="control square" data-geo="locate" aria-label="Locate ${current.name}" data-tip="Locate station">${icon('centre')}</button></div>`
  }
  function setMapScope(scope, id) {
    Object.assign(geo, { scope, index: 0, zoom: 1, x: 0, y: 0 })
    if (id)
      geo.index = Math.max(
        0,
        geoOrder().findIndex((s) => s.id === id),
      )
    repaintMap()
  }
  function fullMap() {
    const card = $('#networkMap'),
      expanded = card.classList.toggle('expanded')
    document.body.classList.toggle('mapOn', expanded)
    if (expanded) {
      for (const node of $$('body > header,.heading,#view > :not(#networkMap),.footer')) {
        if (node.inert) continue
        node.dataset.mapLocked = 'true'
        node.inert = true
      }
    } else unlockPage()
    const btn = $('[data-geo=expand]')
    btn.innerHTML = icon(expanded ? 'collapse' : 'expand')
    btn.setAttribute(
      'aria-label',
      expanded ? 'Exit expanded map' : 'Expand map',
    )
    if (expanded) btn.focus({ preventScroll: true })
    else card.scrollIntoView({ block: 'center' })
  }
  function mapAction(d) {
    if (d.layer) {
      state.layer = d.layer
      $$('[data-layer]').forEach((b) =>
        b.setAttribute('aria-pressed', b.dataset.layer === state.layer),
      )
      geo.index = 0
      geo.zoom = 1
      geo.x = geo.y = 0
    } else if (d.mapkey) {
      if (!geo.scope) return setMapScope(d.mapkey)
      const i = geoOrder().findIndex((s) => s.id === d.mapkey)
      if (geo.index === i) return detail(geoOrder()[i])
      geo.index = i
    } else if (d.spot) {
      const s = model.list.find((s) => s.id === d.spot)
      return setMapScope(s.area, s.id)
    } else {
      const list = geoOrder()
      switch (d.geo) {
        case 'expand':
          return fullMap()
        case 'fit':
          return setMapScope(state.area === areas[0] ? '' : state.area)
        case 'locate':
          return setMapScope(list[geo.index].area, list[geo.index].id)
        case 'next':
        case 'prev':
          geo.index =
            (geo.index + (d.geo === 'next' ? 1 : -1) + list.length) %
            list.length
          geo.x = geo.y = 0
          geo.zoom = 1
          break
        case 'in':
        case 'out':
          if (d.geo === 'out' && geo.zoom === 1) return setMapScope('')
          geo.zoom = Math.max(
            1,
            Math.min(3.4, geo.zoom * (d.geo === 'in' ? 1.4 : 1 / 1.4)),
          )
          if (geo.zoom < 1.001) geo.zoom = 1
          geo.x = geo.y = 0
      }
    }
    repaintMap()
  }
  function locateStation(id) {
    const s = model.list.find((s) => s.id === id)
    if (!s) return
    if (dialog.open) dialog.close()
    state.layer = 'Priority'
    if (state.page !== 'Overview') {
      state.page = 'Overview'
      state.status = 'All'
      state.kind = ''
      render()
    }
    $$('[data-layer]').forEach((b) =>
      b.setAttribute('aria-pressed', b.dataset.layer === state.layer),
    )
    setMapScope(s.area, id)
    if (!document.body.classList.contains('mapOn')) jumpMap()
  }
  function jumpMap() {
    if (state.page !== 'Overview') {
      state.page = 'Overview'
      state.status = 'All'
      state.kind = ''
      render()
    }
    const dest = $('#networkMap')
    if (!dest) return
    repaintMap(false)
    dest.scrollIntoView({
      block: dest.offsetHeight > innerHeight - $('header').offsetHeight ? 'start' : 'center',
      behavior: document.documentElement.classList.contains('paused')
        ? 'instant'
        : 'smooth',
    })
    $('[data-layer][aria-pressed=true]').focus({ preventScroll: true })
  }

  function unlockPage() {
    document.body.classList.remove('mapOn')
    for (const el of $$('[data-map-locked]')) {
      el.inert = false
      delete el.dataset.mapLocked
    }
  }

  function destroy() {
    lifetime.abort()
    mapEvents?.abort()
    geoObserver?.disconnect()
    mapWindow = null
    unlockPage()
  }
  return { mountMap, fullMap, mapAction, locateStation, jumpMap, loadStreets, unlockPage, destroy }
}

// GridPulse smooth motion v1
