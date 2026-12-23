# GridPulse - Design Notes

**Dhaka EV charging network** · 30 days · 40 stations · 172 chargers

## What the dashboard shows

| Question | How the dashboard answers it |
| --- | --- |
| **Which stations need help first?** | The dispatch list ranks stations by urgency. The doughnut chart shows which open faults are most common. |
| **How is the business doing?** | Line charts compare revenue, sessions and energy delivered with the previous period of the same length. |
| **When is demand high? Where is capacity unused?** | The heatmap shows session starts by weekday and hour. Ranked bars highlight stations with low charger utilisation. |

## Two design decisions

1. **Put urgent repairs first.** I considered showing revenue first, but each morning the team needs to decide where to send technicians. Colours, icons and labels make urgency easy to scan.
2. **Group all eight KPI cards.** Expanding a card pushed the charts down. Each card now opens a searchable modal so users can check station details without losing their place.

## Why I added the map

Two stations can be far apart on the dispatch list but on the same street. The map helps the team **group nearby repairs into one trip**. Users can zoom in, open a station and switch between **Priority**, **Demand** and **Utilisation**.

I used HTML Canvas to plot station coordinates from `gridpulse-data.json` over local OpenStreetMap data in `dhaka-map.json`.

## Car animation

The red EV moves as users scroll. I kept it inside the banner so it never covers the charts.

## Data quality

> **16,562 raw rows → 22 excluded → 16,540 sessions analysed**

- **Excluded rows.** I removed 12 duplicates, 4 sessions with zero duration and 6 with negative energy.
- **Missing revenue.** I calculated 9 missing values using energy delivered in kWh × station price per kWh.
- **Overlapping sessions.** I kept sessions with different IDs. For utilisation, I counted shared minutes only once per charger.
- **Station status.** Unresolved faults remain open. “Clear” means no recorded open fault. Live availability is unknown.
- **Daily revenue at risk.** I estimated this from past earnings of chargers with no starts for over 48 hours.

## AI use

I used AI to explore layouts, build the Next.js dashboard, check calculations, generate the car and tunnel images, and test interactions.
