// GridPulse: complete motion and visual update for the Next.js project.
// Run from the project root: node gridpulse-visual-update.mjs
// Or pass the project path as the first argument. No packages required.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(process.argv[2] || (
  fs.existsSync(path.join(process.cwd(), 'components', 'Overview.jsx'))
    ? process.cwd()
    : scriptDirectory
))
const marker = 'GridPulse smooth motion v1'

function replaceOnce(source, before, after, file) {
  if (source.split(before).length !== 2) {
    throw new Error(file + ' does not match the expected GridPulse source. No files changed.')
  }
  return source.replace(before, after)
}

const motionCSS = `
/* GridPulse smooth motion v1 */
:root {
  --gp-ease: cubic-bezier(.2,.78,.24,1);
  --gp-quick: 160ms;
  --gp-normal: 260ms;
}

@media (prefers-reduced-motion: no-preference) {
  /* A brief entrance when navigation or a filter replaces the overview. */
  #view > .brief,
  #view > .top,
  #view > .list,
  #view > .middle:not(.more),
  #view > .mapCard:not(.expanded),
  #view > .signals,
  #view > .middle.more {
    animation: gp-enter 340ms var(--gp-ease) both;
  }
  #view > .middle:not(.more) { animation-delay: 35ms; }
  #view > .mapCard:not(.expanded) { animation-delay: 45ms; }
  #view > .signals { animation-delay: 60ms; }
  #view > .middle.more { animation-delay: 65ms; }

  /* Keep feedback immediate when clicking navigation and controls. */
  button, .control, .seg button, .metricTab, .pulseK {
    transition-timing-function: var(--gp-ease);
    transition-duration: var(--gp-quick);
  }
  .seg button {
    transition-property: background-color, color, box-shadow;
  }
  .rowGeo button, .mapButtons button, .focusHead button, .shortcutRow button {
    transition: background-color var(--gp-quick), color var(--gp-quick),
      scale var(--gp-quick) var(--gp-ease);
  }
  .primary, .pulseK, .mapButtons button, .focusHead button {
    transition: background-color var(--gp-quick), color var(--gp-quick),
      box-shadow var(--gp-normal), border-color var(--gp-quick),
      transform var(--gp-normal) var(--gp-ease), scale var(--gp-quick);
  }
  .primary:active, .pulseK:active, .mapButtons button:active,
  .focusHead button:active, .shortcutRow button:active { scale: .98; }
  .kMark { transition: transform var(--gp-normal) var(--gp-ease); }
  @media (hover: hover) {
    .pulseK:hover .kMark { transform: translateY(-1px); }
  }

  /* KPI values and their charts use short, coordinated reveals. */
  .pulseK .kValue b { animation: gp-enter 300ms var(--gp-ease) both; }
  .pulseK:nth-child(2) .kValue b { animation-delay: 25ms; }
  .pulseK:nth-child(3) .kValue b { animation-delay: 50ms; }
  .pulseK:nth-child(4) .kValue b { animation-delay: 75ms; }
  .gp-spark-line {
    stroke-dasharray: 100;
    stroke-dashoffset: 0;
    animation: gp-draw 560ms var(--gp-ease) both;
  }
  .chart .reveal { animation-duration: 520ms; animation-timing-function: var(--gp-ease); }
  .entered .track i { animation-duration: 450ms; animation-timing-function: var(--gp-ease); }

  .filters .pop { animation: gp-drop 210ms var(--gp-ease) both; }
  .mapCard.expanded { animation: gp-map-expand 270ms var(--gp-ease) both; }
  .mapFocus .focusData { animation: gp-enter 220ms var(--gp-ease) both; }

  /* The dialogs remain native, retaining keyboard focus and Escape handling. */
  dialog[open] { animation: openPanel 270ms var(--gp-ease); }
  dialog.sheet[open] { animation: slidePanel 310ms var(--gp-ease); }
  dialog[open]::backdrop { animation: shadeIn 230ms var(--gp-ease); }
  dialog[open].gp-dialog-exit { animation: gp-dialog-out 180ms ease both; }
  dialog.sheet[open].gp-dialog-exit { animation: gp-sheet-out 180ms ease both; }
  dialog[open].gp-dialog-exit::backdrop { animation: gp-shade-out 180ms ease both; }
  #records > .card { animation: gp-enter 200ms var(--gp-ease) both; }

  /* Transition the details' actual height in both directions. */
  .signals .pulseBody {
    transition: grid-template-rows var(--gp-normal) var(--gp-ease),
      opacity 180ms ease, margin-top var(--gp-normal) var(--gp-ease),
      visibility 0s linear var(--gp-normal);
  }
  .signals .pulseBody[aria-hidden="false"] {
    transition: grid-template-rows var(--gp-normal) var(--gp-ease),
      opacity 200ms ease, margin-top var(--gp-normal) var(--gp-ease),
      visibility 0s;
  }
}

/* Grid-based collapse: no hard-coded height and no focusable hidden content. */
.signals .pulseBody {
  display: grid;
  grid-template-rows: 0fr;
  margin-top: 0;
  max-height: none;
  overflow: hidden;
  opacity: 0;
  visibility: hidden;
}
.signals .pulseBody[aria-hidden="false"] {
  grid-template-rows: 1fr;
  margin-top: 14px;
  opacity: 1;
  visibility: visible;
}
.gp-pulse-clip { min-height: 0; overflow: hidden; }
.gp-pulse-content { max-height: 300px; overflow: auto; }

@keyframes gp-enter {
  from { opacity: .55; transform: translateY(7px); }
  to { opacity: 1; transform: none; }
}
@keyframes gp-drop {
  from { opacity: 0; transform: translateY(-5px) scale(.99); }
  to { opacity: 1; transform: none; }
}
@keyframes gp-draw { from { stroke-dashoffset: 100; } }
@keyframes gp-map-expand {
  from { opacity: .65; transform: scale(.99); }
  to { opacity: 1; transform: none; }
}
@keyframes gp-dialog-out {
  to { opacity: 0; transform: translateY(6px) scale(.985); }
}
@keyframes gp-sheet-out {
  to { opacity: 0; transform: translateX(24px); }
}
@keyframes gp-shade-out { to { opacity: 0; } }

@media (prefers-reduced-motion: reduce) {
  .gp-spark-line { stroke-dashoffset: 0; }
}
/* End GridPulse smooth motion v1 */
`

const patches = {
  'app/globals.css': source => source.trimEnd() + '\n\n' + motionCSS,
  'components/Overview.jsx': source => {
    const file = 'components/Overview.jsx'
    source = replaceOnce(source,
      '          hidden={expanded !== i}\n        >\n          {c[5]}',
      '          aria-hidden={expanded !== i}\n          inert={expanded !== i}\n        >\n          <div className="gp-pulse-clip">\n            <div className="gp-pulse-content">{c[5]}</div>\n          </div>', file)
    source = replaceOnce(source,
      '        d={line}\n        fill="none"\n        stroke="currentColor"',
      '        d={line}\n        className="gp-spark-line"\n        pathLength="100"\n        fill="none"\n        stroke="currentColor"', file)
    return source + '\n// ' + marker + '\n'
  },
  'lib/dashboard.js': source => {
    const file = 'lib/dashboard.js'
    source = replaceOnce(source,
      '  const dialog = $(\'dialog\')\n',
      `  const dialog = $('dialog')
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
`, file)
    source = replaceOnce(source,
      "  function openDialog(html, sheet = false, kind = '') {\n    hideTip()",
      "  function openDialog(html, sheet = false, kind = '') {\n    cancelDialogExit()\n    hideTip()", file)
    source = replaceOnce(source,
      '  dialog.onclose = () => {\n    if (dialog.open) return\n',
      `  dialog.addEventListener('cancel', event => {
    event.preventDefault()
    closeDialogSmooth()
  }, { signal: events.signal })
  dialog.onclose = () => {
    if (dialog.open) return
    cancelDialogExit()
`, file)
    source = replaceOnce(source,
      '      )\n        dialog.close()\n    }\n    if (!el) return',
      '      )\n        closeDialogSmooth()\n    }\n    if (!el) return', file)
    source = replaceOnce(source, '      close: () => dialog.close(),',
      '      close: closeDialogSmooth,', file)
    source = replaceOnce(source, '      dialog.onclose = null\n',
      '      cancelDialogExit()\n      dialog.onclose = null\n', file)
    return source + '\n// ' + marker + '\n'
  },
  'lib/map.js': source => {
    const file = 'lib/map.js'
    source = replaceOnce(source,
      "      if (e.target.closest('button,a') || e.button !== 0) return\n      drag =",
      "      if (e.target.closest('button,a') || e.button !== 0) return\n      stage.getAnimations().forEach(animation => animation.cancel())\n      drag =", file)
    source = replaceOnce(source,
      "    const canvas = $('.mapWindow canvas')\n",
      "    const canvas = $('.mapWindow canvas')\n    // Animate the drawing and its station markers together.\n    const stage = $('.vectorStage')\n    stage.getAnimations().forEach(animation => animation.cancel())\n", file)
    source = replaceOnce(source, '      canvas.animate(\n', '      stage.animate(\n', file)
    source = replaceOnce(source, '            opacity: 0.6,\n', '            opacity: 0.88,\n', file)
    source = replaceOnce(source, "{ duration: 370, easing: 'cubic-bezier(.15,.77,.26,1)' }",
      "{ duration: 300, easing: 'cubic-bezier(.2,.78,.24,1)' }", file)
    return source + '\n// ' + marker + '\n'
  }
}

const visualMarker = 'GridPulse ambient visual v1'

const ambientCSS = `
/* GridPulse ambient visual v1 */
/* Ambient effects stay behind the dashboard and never intercept a click. */
body { isolation: isolate; }
.gp-ambient {
  position: fixed;
  inset: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 8% 0%, #dbe5fc 0%, transparent 45%),
    radial-gradient(ellipse at 98% 38%, #e2e6ff 0%, transparent 52%);
}
.gp-ambient::before {
  content: '';
  position: absolute;
  inset: -10%;
  background: radial-gradient(ellipse at 75% 25%, #bdccfa 0%, transparent 45%),
    radial-gradient(ellipse at 20% 85%, #d9eeff 0%, transparent 48%);
  opacity: .5;
  animation: gp-ambient-drift 24s ease-in-out infinite alternate;
}
.gp-particle {
  position: absolute;
  width: var(--size);
  height: var(--size);
  left: var(--x);
  top: var(--y);
  border-radius: 50%;
  background: #7294ef;
  box-shadow: 0 0 8px #789af8a0;
  opacity: .45;
  animation: gp-float var(--duration) ease-in-out var(--delay) infinite alternate;
}
@keyframes gp-ambient-drift {
  to { transform: translate3d(-4%, 5%, 0); opacity: .8; }
}
@keyframes gp-float {
  from { transform: translate3d(-8px, 14px, 0); opacity: .3; }
  to { transform: translate3d(14px, -21px, 0); opacity: .7; }
}

/* A compact welcome panel, not a full-height marketing hero. */
.gp-intro {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  min-height: 112px;
  overflow: hidden;
  margin: 0 0 24px;
  padding: 19px 25px;
  border: 1px solid #cddafa;
  border-radius: 18px;
  background: linear-gradient(105deg, #ffffff 0%, #f2f5ff 48%, #dce5ff 100%);
  box-shadow: 0 8px 26px #294d9a09;
}
.gp-intro-copy { position: relative; z-index: 1; max-width: 75%; }
.gp-intro h2 {
  display: block;
  color: #132a5d;
  font-size: clamp(23px, 2.3vw, 32px);
  font-weight: 710;
  letter-spacing: -.047em;
  line-height: 1.2;
}
.gp-intro h2 span { color: #3455e7; }
.gp-intro p {
  margin-top: 7px;
  color: #475d86;
  font-size: 14px;
  line-height: 1.5;
}
.gp-intro-art {
  position: absolute;
  inset: 0 0 0 auto;
  width: 41%;
  overflow: hidden;
  pointer-events: none;
  background:
    radial-gradient(ellipse at 74% 50%, #b9cdfb80 0%, transparent 65%);
}
.gp-intro-art::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: radial-gradient(#6e8ed788 1px, transparent 1px);
  background-size: 17px 17px;
  mask-image: linear-gradient(to right, transparent, #000 65%);
}
.gp-orbit {
  position: absolute;
  top: 50%;
  right: 12%;
  width: 248px;
  height: 248px;
  border: 1px solid #6c91e95c;
  border-radius: 50%;
  transform: translateY(-50%);
  box-shadow: inset 0 0 36px #7098fc16;
}
.gp-orbit::before, .gp-orbit::after {
  content: '';
  position: absolute;
  border: 1px solid #7498ed65;
  border-radius: 50%;
}
.gp-orbit::before { inset: 31px; }
.gp-orbit::after { inset: 63px; }
.gp-orbit-center {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  transform: translate(-50%, -50%);
  color: white;
  background: linear-gradient(145deg, #6c8aff, #3455e7);
  border: 1px solid #ffffffa0;
  border-radius: 15px;
  box-shadow: 0 6px 20px #3159df50, 0 0 0 9px #789dfb24;
}
.gp-orbit-center .ic { width: 24px; height: 24px; }
.gp-orbit-track { position: absolute; inset: 31px; animation: gp-orbit 18s linear infinite; }
.gp-orbit-track::before {
  content: '';
  position: absolute;
  top: -3px;
  left: calc(50% - 4px);
  width: 8px;
  height: 8px;
  background: #3f6aef;
  border-radius: 50%;
  box-shadow: 0 0 0 5px #729afb30, 0 0 12px #6386f0a0;
}
.gp-orbit-track.second { inset: 0; animation-duration: 28s; animation-direction: reverse; animation-delay: -8s; }
.gp-orbit-track.second::before { width: 6px; height: 6px; background: #6c9cf3; }
@keyframes gp-orbit { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: no-preference) {
  .gp-intro { animation: gp-enter 400ms var(--gp-ease) both; }
  .gp-intro-copy { animation: gp-enter 500ms var(--gp-ease) both; }
}
@media (max-width: 720px) {
  .gp-intro { padding: 17px 19px; min-height: 104px; }
  .gp-intro-copy { max-width: 83%; }
  .gp-intro h2 { font-size: 24px; }
  .gp-intro p { font-size: 13px; }
  .gp-intro-art { width: 32%; opacity: .56; mask-image: linear-gradient(to right, transparent, #000); }
  .gp-orbit { right: -70px; width: 200px; height: 200px; }
  .gp-orbit-center { width: 36px; height: 36px; }
  .gp-particle:nth-child(n+17) { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .gp-ambient::before, .gp-particle, .gp-orbit-track, .gp-intro, .gp-intro-copy { animation: none; }
}
/* End GridPulse ambient visual v1 */
`

const visualPatches = {
  'app/globals.css': source => source.trimEnd() + '\n\n' + ambientCSS,
  'components/Dashboard.jsx': source => {
    const file = 'components/Dashboard.jsx'
    source = replaceOnce(source, 'function Header({ screen }) {', `// Decorative particles with stable positions (no random values during rendering).
function AmbientBackdrop() {
  return (
    <div className="gp-ambient" aria-hidden="true">
      {Array.from({ length: 36 }, (_, i) => (
        <span
          key={i}
          className="gp-particle"
          style={{
            '--x': ((i * 43 + 7) % 100) + '%',
            '--y': ((i * 29 + 11) % 100) + '%',
            '--size': (3 + (i % 3)) + 'px',
            '--duration': (9 + (i % 8)) + 's',
            '--delay': -(i % 13) + 's',
          }}
        />
      ))}
    </div>
  )
}

function Header({ screen }) {`, file)
    source = replaceOnce(source, '      <Header screen={screen} />', '      <AmbientBackdrop />\n      <Header screen={screen} />', file)
    return source + '\n// ' + visualMarker + '\n'
  },
  'components/Overview.jsx': source => {
    const file = 'components/Overview.jsx'
    source = replaceOnce(source, 'export default function Overview({ screen, onRank }) {', `function NetworkIntro() {
  return (
    <section className="gp-intro" aria-label="Welcome to GridPulse">
      <div className="gp-intro-copy">
        <h2>Keep Dhaka <span>moving.</span></h2>
        <p>Monitor network health, prioritise repairs and understand charging demand.</p>
      </div>
      <div className="gp-intro-art" aria-hidden="true">
        <div className="gp-orbit">
          <div className="gp-orbit-track" />
          <div className="gp-orbit-track second" />
          <div className="gp-orbit-center"><Icon name="pulse" /></div>
        </div>
      </div>
    </section>
  )
}

export default function Overview({ screen, onRank }) {`, file)
    source = replaceOnce(source, '      <Briefing model={model} insights={insights} />', '      <NetworkIntro />\n      <Briefing model={model} insights={insights} />', file)
    return source + '\n// ' + visualMarker + '\n'
  }
}

function main() {
  const manifest = path.join(root, 'package.json')
  if (!fs.existsSync(manifest) || !JSON.parse(fs.readFileSync(manifest, 'utf8')).dependencies?.next) {
    throw new Error('Open CMD in the gridpulse folder (the one that contains package.json).')
  }

  const changes = []
  // Validate all files before writing any of them.
  const files = new Set([...Object.keys(patches), ...Object.keys(visualPatches)])
  for (const file of files) {
    const target = path.join(root, file)
    if (!fs.existsSync(target)) throw new Error('Missing file: ' + target)
    const original = fs.readFileSync(target, 'utf8')
    const content = original.replace(/\r\n/g, '\n')
    let updated = content
    if (patches[file] && !updated.includes(marker)) updated = patches[file](updated)
    if (visualPatches[file] && !updated.includes(visualMarker)) updated = visualPatches[file](updated)
    if (updated === content) {
      console.log('Already updated: ' + file)
      continue
    }
    if (original.includes('\r\n')) updated = updated.replace(/\n/g, '\r\n')
    changes.push({ file, target, original, updated })
  }
  if (!changes.length) {
    console.log('GridPulse visual update is already installed.')
    return
  }

  // Keep backups outside the repository so they cannot be committed accidentally.
  const backup = path.join(path.dirname(root),
    path.basename(root) + '-visual-backup-' + new Date().toISOString().replace(/[:.]/g, '-'))
  for (const change of changes) {
    const destination = path.join(backup, change.file)
    fs.mkdirSync(path.dirname(destination), { recursive: true })
    fs.writeFileSync(destination, change.original, 'utf8')
  }
  const written = []
  try {
    for (const change of changes) {
      written.push(change)
      fs.writeFileSync(change.target, change.updated, 'utf8')
      console.log('Updated: ' + change.file)
    }
  } catch (error) {
    for (const change of written) fs.writeFileSync(change.target, change.original, 'utf8')
    throw error
  }
  console.log('\nDone! Restart the dev server with npm run dev.')
  console.log('Original files backed up to: ' + backup)
  console.log('Added motion, ambient particles and the Overview intro. Dataset and package settings unchanged.')
}

try {
  main()
} catch (error) {
  console.error('GridPulse update failed: ' + error.message)
  process.exitCode = 1
}
