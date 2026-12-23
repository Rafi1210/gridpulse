import { labels } from './data'
const paths = {
  risk: 'M20 8V5H5a2 2 0 0 0 0 4h16v11H5a2 2 0 0 1-2-2V7M21 12h-5a2 2 0 0 0 0 4h5M16 14h.1',
  earnings: 'M3 18 10 11l4 4 7-9m-7 0h7v7',
  gauge: 'M3.5 18a10 10 0 1 1 17 0H3.5ZM12 15l4-7M5 12h1m12 0h1M12 5v2',
  power: 'M14 2 4 14h7l-1 8 10-12h-7z',

  priorityCritical: 'M12 2 2 7v10l10 5 10-5V7zM12 7v6m0 4h.01',
  priorityHigh: 'M5 15l7-7 7 7M5 9l7-7 7 7',
  priorityMedium: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM12 7v6m0 4h.01',
  priorityLow: 'M5 8l7 7 7-7M5 14l7 7 7-7',
  priorityClear: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20ZM7 12l3 3 7-7',

  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  collapse: 'M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  centre:
    'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v6m0 10v6M1 12h6m10 0h6M12 12h.1',
  prev: 'M15 6l-6 6 6 6',
  check: 'M4 12l5 5L20 6',
  globe:
    'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-8 10 0 20 8-10 0-20',
  compare: 'M4 7h15m-4-4 4 4-4 4M20 17H5m4-4-4 4 4 4',
  NETWORK_LOSS:
    'M2 2l20 20M2 9Q4 7 6 7M10 5q6-1 12 4M5 13q2-2 5-2M16 11q2 1 3 2M8 17q3-3 7-1M12 20h.01',
  PAYMENT_TERMINAL:
    'M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM3 10h18M7 15h4',
  OVERHEAT: 'M10 13V5a3 3 0 0 1 6 0v8a5 5 0 1 1-6 0ZM13 8v10M5 6h1M5 10h1',
  GROUND_FAULT: 'M12 2v12M4 14h16M7 18h10M10 22h4',
  CONNECTOR_FAULT: 'M8 2v6m8-6v6M5 8h14M6 8v3a6 6 0 0 0 12 0V8M12 17v5',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v2m0 4v2m0 4v2',
  alarm: 'M12 3v2M5 15V12a7 7 0 1 1 14 0v3l2 3H3zM10 21h4M12 9v3m0 3v.1',
  Overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  Stations:
    'M3 21h12M5 21V5q0-2 2-2h6q2 0 2 2v16M15 10h1q2 0 2 2v4q0 3 2 3t2-3V7l-3-3M11 7l-3 5h4l-3 5',
  Faults:
    'M10.3 4q1.7-3 3.4 0L22 18q1.1 2.5-1.6 2.5H3.6Q1 20.5 2 18ZM12 9v4m0 3.5h.01',
  search: 'M18 10.5a7.5 7.5 0 1 0-15 0 7.5 7.5 0 1 0 15 0ZM16 16l5 5',
  book: 'M12 6c-3-2-6-2-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  date: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4M17 3v4M3 10h18',
  down: 'M6 9l6 6 6-6',
  next: 'M9 6l6 6-6 6',
  go: 'M4 12h16m-6-6 6 6-6 6',
  pulse: 'M1 12h6l3-9 4 18 3-9h6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v5m0-9v.2',
  upR: 'M5 19 19 5M7 5h12v12',
  downR: 'M5 5l14 14M7 19h12V7',
  close: 'M6 6l12 12M6 18 18 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
}
function icon(n) {
  return (
    '<svg aria-hidden="true" class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[n] +
    '"/></svg>'
  )
}
const info =
  '<button class="info" aria-label="How these figures are calculated" data-act="guide">' +
  icon('info') +
  '</button>'
const closeBtn =
  '<button aria-label="Close" data-act="close" class="close">' +
  icon('close') +
  '</button>'
const link = (label, attr) =>
  `<button class="link" ${attr}>${label} ${icon('go')}</button>`
const group = (items, sel, attr) =>
  `<div class="seg">${items.map((i) => `<button data-${attr}="${i}" aria-pressed="${sel === i}">${i}</button>`).join('')}</div>`
const blank = (title, desc = '', reset = false) =>
  `<div class="blank"><h3>${title}</h3><p>${desc}</p>${reset ? '<button class="link" data-act="reset">Reset filters</button>' : ''}</div>`
const priorityIcon = (rank, severity = '') =>
  severity.toLowerCase() === 'low' ? 'priorityLow'
    : ['priorityClear', 'priorityMedium', 'priorityHigh', 'priorityCritical'][rank]
const badge = (l, title = labels[l]) =>
  `<span class="badge ${labels[l].toLowerCase()}">${icon(priorityIcon(l, title))}${title}</span>`

export { paths, icon, info, closeBtn, link, group, blank, badge, priorityIcon }
