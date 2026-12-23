import { Icon } from './Graphics'
import { Badge, Empty, Info, Segments, StationButton } from './Overview'
import { fmt, labels, names, date, clock, capital } from '../lib/data'

function Table({ heads, children }) {
  return (
    <div className="twrap">
      <table>
        <thead>
          <tr>
            {heads.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}

export default function StationList({ screen }) {
  const { state, model, rows } = screen
  const stations = state.page === 'Stations'
  const explanation = {
    Open: 'Unresolved at the end of the selected period',
    'No ticket': 'Open faults without a matching ticket',
    Urgent: 'Critical faults without a ticket',
    Resolved: 'Resolved during the selected period',
    All: 'Faults active at any point in the selected period',
  }
  const title =
    rows.length +
    ' ' +
    (stations ? 'station' : 'fault') +
    (rows.length === 1 ? '' : 's')
  return (
    <section className="card list">
      <div className="title">
        <div>
          <h2>
            {title} <Info />
          </h2>
          {!stations && <small>{explanation[state.faultTab]}</small>}
        </div>
        <div className="flex listActions">
          {stations ? (
            <>
              <Segments
                items={['All', 'Attention', ...labels]}
                selected={state.status}
                attribute="status"
              />
              <button className="control compareBtn" data-act="compare">
                <Icon name="compare" />
                Compare
              </button>
            </>
          ) : (
            <Segments
              items={['Open', 'No ticket', 'Urgent', 'Resolved', 'All']}
              selected={state.faultTab}
              attribute="faults"
            />
          )}
        </div>
      </div>
      {state.kind && !stations && (
        <div className="kindBar">
          <button data-act="clearKind" className="kind">
            <Icon name={state.kind} />
            {names[state.kind]}
            <Icon name="close" />
          </button>
        </div>
      )}
      {!rows.length ? (
        <Empty
          title={'No matching ' + state.page.toLowerCase()}
          description="Try another filter or period."
          reset
        />
      ) : stations ? (
        <Table
          heads={[
            'Station',
            'Priority',
            'Open faults',
            'Sessions',
            'Utilisation',
            'Revenue (BDT)',
            'Last start',
            '',
          ]}
        >
          {rows.map((s) => (
            <tr key={s.id} data-st={s.id}>
              <td>
                <StationButton station={s} />
                <small>
                  {s.id} · {s.chargers.length} chargers
                </small>
              </td>
              <td>
                <Badge rank={s.rank} />
              </td>
              <td>{s.open.length}</td>
              <td>{fmt(s.sessions.length)}</td>
              <td>{fmt(s.util, 1)}%</td>
              <td>
                {fmt(s.sessions.reduce((t, x) => t + (x.revenue_bdt ?? 0), 0))}
              </td>
              <td className={s.silent ? 'warn' : ''}>
                {s.last
                  ? date(s.last.start) + ', ' + clock(s.last.start)
                  : 'No record'}
              </td>
              <td className="arrow">
                <Icon name="next" />
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Table
          heads={[
            'Station',
            'Fault',
            'Severity',
            'Reported',
            'Resolved',
            'Technician',
            '',
          ]}
        >
          {rows.map((f) => {
            const s = model.list.find((x) => x.id === f.station_id)
            return (
              <tr key={f.fault_id} data-st={s.id} data-fid={f.fault_id}>
                <td>
                  <StationButton station={s} />
                  <small>{f.charger_id}</small>
                </td>
                <td>
                  <div className="flex">
                    <span className="faultIcon">
                      <Icon name={f.code} />
                    </span>
                    <div>
                      {names[f.code]}
                      <small>{f.fault_id}</small>
                    </div>
                  </div>
                </td>
                <td>
                  <Badge rank={f.rank} title={capital(f.severity)} />
                </td>
                <td>
                  {date(f.start)}, {clock(f.start)}
                </td>
                <td>
                  {f.stop < model.to
                    ? date(f.stop) + ', ' + clock(f.stop)
                    : 'Open'}
                </td>
                <td>{f.ticket?.technician || 'Unassigned'}</td>
                <td className="arrow">
                  <Icon name="next" />
                </td>
              </tr>
            )
          })}
        </Table>
      )}
    </section>
  )
}
