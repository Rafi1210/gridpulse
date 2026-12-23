import { useEffect, useRef } from 'react'
import { Icon } from './Graphics'
import { fmt, plural } from '../lib/data'

// Only the car moves. Clip the original 2050 × 767 photo to its silhouette.
// Object-bounding-box coordinates let the same outline scale with the banner.
function CarMask() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{position: 'absolute'}}>
      <defs>
        <clipPath id="car-silhouette" clipPathUnits="objectBoundingBox">
          <path transform="scale(0.000487805 0.001303781)" d="
            M915 552 L921 545 Q918 477 921 440 Q924 389 954 349
            Q974 316 1008 304 Q1045 289 1081 285 Q1110 279 1187 277
            L1176 269 Q1178 248 1211 241 L1219 248
            Q1319 163 1390 157 Q1570 133 1690 144
            Q1771 144 1832 225 L1858 258 L1892 270
            Q1914 277 1921 315 Q1938 363 1932 429
            Q1929 512 1907 516 L1840 519 Q1829 517 1823 501
            L1664 552 Q1651 600 1625 606 L1568 607
            Q1550 605 1544 583 L1094 586 L1083 593 L990 592
            Q969 592 954 572 L923 565 Z" />
        </clipPath>
      </defs>
    </svg>
  )
}


function DriveScene() {
  const scene = useRef(null)

  useEffect(() => {
    const stage = scene.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let progress = 0
    let target = 0

    function paint() {
      frame = 0
      progress += (target - progress) * 0.23
      if (Math.abs(target - progress) < 0.001) progress = target

      // Perspective accelerates as the headlights approach the camera.
      const distance = 0.08 * progress + 0.44 * progress ** 2 + 1.37 * progress ** 4
      stage.style.setProperty('--drive-left', -100 * distance + '%')
      stage.style.setProperty('--drive-down', 12 * progress ** 2 + '%')
      stage.style.setProperty('--drive-scale', 1 + 0.76 * progress ** 1.7)
      if (progress !== target) frame = requestAnimationFrame(paint)
    }

    function track() {
      if (reduce.matches) {
        if (!progress && !target) return
        cancelAnimationFrame(frame)
        progress = target = 0
        paint()
        return
      }
      target = Math.min(1, Math.max(0, window.scrollY / Math.max(1, stage.clientHeight)))
      if (!frame && progress !== target) frame = requestAnimationFrame(paint)
    }

    track()
    window.addEventListener('scroll', track, { passive: true })
    window.addEventListener('resize', track)
    reduce.addEventListener('change', track)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', track)
      window.removeEventListener('resize', track)
      reduce.removeEventListener('change', track)
    }
  }, [])

  return (
    <div className="driveScene" aria-hidden="true" ref={scene}>
      <CarMask />
      <div className="driveFrame">
        <img className="driveRoad" alt="" src="/images/expressway.webp" />
        <div className="driveMotion">
          <div className="driveShot">
            <img alt="" fetchPriority="high" src="/images/expressway-ev.webp" />
          </div>
        </div>
      </div>
    </div>
  )
}

export default function NetworkIntro({ model, insights }) {
  const next = insights.stopped[0]?.s || model.open[0]
  const idle = insights.stopped.length
  return (
    <section className="driveBanner" aria-label="Network briefing">
      <DriveScene />
      <div className="driveCopy">
        <h2>Keep Dhaka <span>moving.</span></h2>
        <p>
          {idle ? (
            <>{plural(idle, 'charger')} idle for 48h+<span> · </span><span className="riskNote">Est. {fmt(insights.lost)} BDT/day at risk</span></>
          ) : model.open.length ? (
            <>{plural(model.open.length, 'station')} with open faults</>
          ) : 'No open faults recorded at the selected cutoff.'}
        </p>
        <div className="driveLinks">
          {next && (
            <button className="driveStation" data-st={next.id}>
              Check {next.name} <Icon name="go" />
            </button>
          )}
          <button className="driveMap" data-act="map"><Icon name="map" /> View map</button>
        </div>
      </div>
    </section>
  )
}
