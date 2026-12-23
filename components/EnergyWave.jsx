import { Icon } from './Graphics'

// An illustrative EV, not a live charger status or battery measurement.
export default function EvChargingScene() {
  return (
    <div className="evShowcase" aria-hidden="true">
      <div className="evHalo" />
      <div className="evPlatform">
        <span />
      </div>
      <div className="evCharge">
        <Icon name="pulse" />
        <div className="evBattery"><i /><i /><i /><i /></div>
      </div>
      <img className="evCar" src="/images/red-ev.webp" alt="" width="1000" height="333" />
      <div className="evLightTrail" />
    </div>
  )
}
