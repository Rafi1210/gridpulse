# GridPulse — Design Notes

## How the layout answers the task

- **Network health and dispatch.** The first row shows stations by recorded fault severity and a priority-ranked dispatch queue. Age, assigned technician and missing-ticket shortcuts help identify urgent work. The map provides area and station context for dispatch.
- **Business performance.** The performance chart compares revenue, sessions and energy with the preceding period of equal length. Insight cards surface unusually idle chargers, estimated daily revenue at risk, revenue changes and faults that may require verification.
- **Demand and capacity.** A weekday/hour heatmap reveals peak starting times. The map's demand/utilisation layers and the charger utilisation bars help find demand concentration and unused installed capacity. Clicking a station opens charger, session, fault and trend details. Area/date controls are shared across views.

## Two design decisions

1. Put health and technician dispatch first. I considered starting with revenue KPIs, but immediate operational triage takes priority for the morning workflow. Status colours and direct labels make severity easier to scan.
2. Used a heatmap for repeated hour-of-day patterns, ranked bars for occupancy and a line chart for period comparisons. I considered a single combined chart, but separate visualisations make these distinct questions easier to answer. Compact KPI cards offer drill-downs to keep the overview focused.

## Data quality and interpretation

The 30-day export has 40 stations, 172 chargers and 16,562 session rows. The data adapter excludes 12 duplicate session IDs and 10 records with invalid duration or energy (4 zero duration, 6 negative energy). Nine missing revenue values are reconstructed from energy × station price, rounded to two decimal places. Distinct IDs with overlapping starts are retained because there is insufficient evidence to identify the incorrect record; overlapping occupied minutes are merged per charger for utilisation. Faults unresolved at the cutoff remain open. Clear means no recorded open fault, not confirmed live availability. The 48-hour idle signal uses historical activity, and daily revenue at risk is an estimate based on recent charging revenue. Comparisons require a complete preceding period.

## AI use

I used AI to assist with interpreting the assessment, exploring layout ideas, implementing and refining the prototype, converting it to Next.js, and testing the build and interactions. The main views are React components, with the original canvas/SVG renderers and native detail/dialog logic retained as separate browser utilities. The design and calculations should be explained and reviewed against the provided data during the walkthrough.
