'use client'

import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Brand, Icon } from './Graphics'
import Overview from './Overview'
import StationList from './StationList'
import { createDashboard } from '../lib/dashboard'
import { date, range, DAY } from '../lib/data'

// Decorative particles with stable positions (no random values during rendering).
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

function Header({ screen }) {
  return (
    <header>
      <div className="wrap flex navbar">
        <Brand />
        <nav aria-label="Main">
          {screen?.model && (
            <>
              {['Overview', 'Stations', 'Faults'].map((page) => (
                <button
                  key={page}
                  data-page={page}
                  aria-current={screen.state.page === page ? 'page' : undefined}
                >
                  <Icon name={page} />
                  {page}
                </button>
              ))}
              <button data-act="map">
                <Icon name="map" />
                Map
              </button>
            </>
          )}
        </nav>
        <div className="flex actions">
          <button
            className="search"
            data-act="search"
            aria-label="Search stations"
            aria-keyshortcuts="/"
          >
            <Icon name="search" />
            <span>Search stations</span>
            <kbd className="key">/</kbd>
          </button>
          <button className="plain" data-act="guide" aria-label="Data guide">
            <Icon name="book" />
            <span className="guideLabel">Data guide</span>
          </button>
        </div>
      </div>
    </header>
  )
}

function Filters({ screen }) {
  if (!screen?.model) return <div className="filters flex" />
  const { state, end } = screen
  return (
    <div className="filters flex" key={screen.revision}>
      <button
        className={'control ' + (state.area !== 'All areas' ? 'chosen' : '')}
        data-act="areas"
        id="area"
        aria-label={'Filter area, ' + state.area}
        aria-haspopup="listbox"
        aria-expanded="false"
      >
        <Icon name="pin" />
        {state.area}
        <Icon name="down" />
      </button>
      <button
        className={
          'control ' +
          (state.from !== end - 7 * DAY || state.to !== end ? 'chosen' : '')
        }
        data-act="date"
        aria-haspopup="dialog"
        aria-expanded="false"
      >
        <Icon name="date" />
        {range(state.from, state.to)} <span className="year">2026</span>
        <Icon name="down" />
      </button>
      <button
        className="control square"
        data-act="export"
        data-tip={
          'Export filtered ' +
          (state.page === 'Faults' ? 'faults' : 'stations') +
          ' as CSV'
        }
        aria-label="Export CSV"
      >
        <Icon name="download" />
      </button>
    </div>
  )
}

function Footer({ screen }) {
  return (
    <div className="between footer">
      {screen?.model && (
        <>
          <span>
            <Icon name="pin" /> Dhaka, Bangladesh &nbsp; · &nbsp;{' '}
            {screen.model.list.length} stations &nbsp; · &nbsp;{' '}
            {screen.model.count} chargers
          </span>
          <span>
            <Icon name="clock" /> Snapshot at {date(screen.state.to - DAY)}{' '}
            2026, 23:59 (UTC+6)
          </span>
        </>
      )}
    </div>
  )
}

export default function Dashboard() {
  const [screen, setScreen] = useState(null)
  const controller = useRef(null)
  const dialogRef = useRef(null)
  const tipRef = useRef(null)
  // Bind to this instance only. Fast Refresh and Strict Mode can remount it.
  useLayoutEffect(() => {
    const app = createDashboard(
      (next) => flushSync(() => setScreen(next)),
      dialogRef.current,
      tipRef.current,
    )
    controller.current = app
    return () => {
      app.destroy()
      controller.current = null
    }
  }, [])

  // The map and chart elements exist only after React commits the new view.
  useLayoutEffect(() => {
    if (screen?.model) controller.current?.mountView(screen.model)
  }, [screen])
  return (
    <>
      <AmbientBackdrop />
      <Header screen={screen} />
      <main className="wrap">
        <div className="between heading">
          <h1>
            {!screen?.state || screen.state.page === 'Overview'
              ? 'Network overview'
              : screen.state.page}
          </h1>
          <Filters screen={screen} />
        </div>
        <div id="view">
          {screen?.error ? (
            <div className="card blank">
              <h2>Network data unavailable</h2>
              <p>Check the data export and try again.</p>
              <button className="primary" data-act="retry">
                Retry
              </button>
            </div>
          ) : !screen?.model ? (
            <>
              <div className="spinner" />
              <p style={{ textAlign: 'center' }}>Loading stations</p>
            </>
          ) : screen.state.page === 'Overview' ? (
            <Overview
              key={screen.revision}
              screen={screen}
              onRank={(rank) => controller.current?.setRanking(rank)}
            />
          ) : (
            <StationList key={screen.revision} screen={screen} />
          )}
        </div>
        <Footer screen={screen} />
      </main>
      <dialog ref={dialogRef} id="gridpulse-dialog" aria-labelledby="dialogTitle" />
      <div ref={tipRef} id="tip" className="tip" role="tooltip" />
    </>
  )
}

// GridPulse ambient visual v1
