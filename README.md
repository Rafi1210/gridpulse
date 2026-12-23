# GridPulse — EV Charging Network Dashboard

The existing GridPulse dashboard converted into a Next.js App Router project using JavaScript, React, and plain CSS. All charts, stations, filters, the interactive map, station detail sheets, and KPI cards use the supplied fictional dataset. No database, account, API key, or backend setup is required.

## 1. Run on Windows (VS Code)

1. Install **Node.js 24 LTS** (Node 22 also works) and Git. Install VS Code if needed.
2. Extract the ZIP into `E:\Dev` so that `E:\Dev\gridpulse\package.json` exists. Open the **gridpulse** folder from VS Code using File → Open Folder.
3. Open Terminal → New Terminal. If using Command Prompt (cmd), run:

```cmd
cd /d E:\Dev\gridpulse
node -v
npm -v
npm ci
npm run dev
```

If the VS Code terminal uses PowerShell, use `Set-Location 'E:\Dev\gridpulse'` instead of `cd /d ...`. In Git Bash use `cd /e/Dev/gridpulse`. Run the **npm** commands in the same project folder in any shell.

Browse to **http://localhost:3000** (or the local URL printed in your terminal). Keep the terminal running while using the app. Stop it with Ctrl+C. The first `npm ci` downloads the pinned packages. If you change source files, the dev server updates the page.

## 2. Where the JSON belongs

`E:\Dev\gridpulse\public\data\gridpulse-data.json`

The original assessment JSON is **already included**, unchanged, with this filename. You do not need to download or copy it again. Keep the filename exactly as shown. The file is loaded using `fetch('/data/gridpulse-data.json')`.

`public/data/dhaka-map.json` is the original local map geometry used by the dashboard. The map will not need an external tile server. Both JSON files are needed, and both should be committed to Git. The data is fictional and the app exposes it as public static assets; do not replace it with sensitive data without redesigning access controls.

## 3. Source files

```text
gridpulse/
  app/
    layout.js        # HTML shell, title and global CSS import
    page.js          # Home route (/)
    globals.css      # Original dashboard design and responsive styles
  components/
    Dashboard.jsx    # Header, filters, loading/error states and screen state
    Overview.jsx     # React cards, charts' containers, heatmap, KPI, map shell
    StationList.jsx  # React station and fault tables
    Graphics.jsx     # Shared icons and original charger illustration
  lib/
    data.js          # Clean raw JSON, calculate and filter the metrics
    dashboard.js     # Shared interactions, native detail dialogs, search, CSV
    charts.js        # SVG trend renderer and cursor interaction
    map.js           # Canvas map, coordinate projection, pan, zoom, markers
    markup.js        # Small HTML helpers for the native widgets
  public/
    data/
      gridpulse-data.json
      dhaka-map.json
    fonts/           # Original Inter font and its license
  package.json
  package-lock.json
  next.config.mjs
  .gitignore
  README.md
  NOTES.md
```

No TypeScript, Tailwind, extra UI framework, Redux, or API server is needed. The primary screens are ordinary React JSX components. To keep the original interactions and visuals, the canvas map, SVG chart drawing, calendar/filter popups and native dialog contents retain the original browser DOM rendering code in the `lib/` files. React renders the screen snapshot after a shared filter change. The chart and map are mounted after that render. The KPI expansion and capacity sorting use React state. This is an incremental migration of the original working design to Next.js, with browser-only widget logic kept separate.

## 4. Walkthrough — what to explain

Start with `app/page.js`. It shows the Dashboard component. In `components/Dashboard.jsx`, a client-side effect creates the controller and loads the JSON. The React screen state is refreshed when the controller supplies a new filtered model.

- `lib/data.js` connects sessions, faults, chargers and tickets to each station. It removes duplicates and invalid rows, reconstructs missing revenue, and exposes `select()` to filter the same prepared data by area and date. The `insights()` and `kpiHistory()` functions derive the insight cards and rolling trends.
- `components/Overview.jsx` uses the selected model to display health, dispatch, performance, heatmap, map, insight cards and capacity. `StationList.jsx` shows the station or fault list.
- `lib/dashboard.js` is where navigation, filter changes, station details, comparison, search and CSV export connect. Most shared interactions use HTML data attributes (e.g. `data-st` for a station ID).
- `lib/charts.js` draws the performance line chart into the chart container. `lib/map.js` projects the dataset's latitude and longitude onto a local map drawing and uses the same filtered model to color the markers.
- To make a small UI change during the interview, edit a label in `Overview.jsx` or a color/spacing rule for that card in `globals.css`. To change a KPI threshold, find the idle/fault logic in `insights()` in `data.js` and update the matching label and explanation too.

Data covers 20 Nov–19 Dec 2026. The selected period's final day is the operational snapshot. There is no live telemetry. Clear means no recorded open fault and revenue at risk is an estimate.

## 5. Check the production build

Stop the running dev server with Ctrl+C or use a new terminal in the same folder.

```cmd
npm run build
npm run start
```

Open the address printed in the terminal. The production build should succeed before submitting to the company.

## 6. Push to GitHub

1. Sign in at https://github.com/new and create a repository named `gridpulse`. Choose Private if you want to limit code access. Leave the README, .gitignore and license initialization unchecked because the project already has files.
2. In VS Code terminal, inside `E:\Dev\gridpulse` (the directory containing package.json), run:

```cmd
git init
git add .
git commit -m "Build GridPulse operations dashboard"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/gridpulse.git
git push -u origin main
```

Replace YOUR_USERNAME with your GitHub username. If Git asks for your name and email, configure them with `git config --global user.name "Your Name"` and `git config --global user.email "your-email@example.com"`. Then commit again. Follow GitHub's authentication prompt if needed. The included .gitignore excludes node_modules and .next.

Future changes:

```cmd
git add .
git commit -m "Update dashboard"
git push
```

If the repository is private, give reviewers access using repository Settings → Collaborators. The assessment lists internship@asrtechltd.com; use the recipient or GitHub account the company provided.

## 7. Deploy to Vercel

1. Open https://vercel.com/new and sign in with GitHub.
2. Import your `gridpulse` repository.
3. Pick the Next.js framework preset. The root directory is the repository root (where package.json lives). Leave output/custom install settings at their defaults and use an available Node.js 22 or 24 runtime. Build command: `npm run build`. No environment variables are needed.
4. Click Deploy. Open the generated production URL and test the filters, map and detail views. Verify that the reviewer can access that URL in a private browser window.
5. Submit both your GitHub repository link and the live Vercel link, plus the included NOTES.md. Future pushes to main normally trigger a new production deployment.

Docs: [Next.js installation](https://nextjs.org/docs/app/getting-started/installation) · [Next.js deployment](https://nextjs.org/docs/app/getting-started/deploying) · [Vercel Git deployment](https://vercel.com/docs/git)

Map geometry: OpenFreeMap / OpenMapTiles, © OpenStreetMap contributors ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/)). The original map attribution is retained in the UI and Data guide. Inter is distributed under the SIL Open Font License (see public/fonts/OFL.txt).
# gridpulse
