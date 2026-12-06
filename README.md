# Lunar Frontier

Lunar Landing Site Selection & Risk Analysis System. The academic simulation includes eight workspaces for terrain exploration, candidate management, analysis, comparison, recommendations, history and scoring settings.

## Run the simulation

Use Node.js 20.19 or later on the 20.x line, or Node.js 22.12 or later. On Windows, run these commands in PowerShell from the project root.

```powershell
cd frontend
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite. The default workspace runs in the browser and stores changes in local storage. `npm.cmd run build` checks TypeScript and produces the static frontend in `frontend/dist`.

With the development server running in browser-local mode, run `npm.cmd run test:smoke` from `frontend` to check the project in Microsoft Edge. The smoke checks use fresh browser contexts.

## Connect Spring Boot and MySQL

Use JDK 21 or later and a MySQL database. Create a schema named `lunar_frontier` and give the configured database account permission to create and read or write the workspace table. Set `LUNAR_DB_USER` and `LUNAR_DB_PASSWORD` in the backend shell. Set `LUNAR_DB_URL` if the database address or schema differs from `jdbc:mysql://localhost:3306/lunar_frontier`.

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

Copy `frontend/.env.example` to `frontend/.env.local`, uncomment `VITE_API_BASE_URL=/api` and restart Vite. The Vite proxy forwards `/api` to `127.0.0.1:8080`. For a separately hosted frontend, set `VITE_API_BASE_URL` to the API’s full base URL and `LUNAR_ALLOWED_ORIGIN` to the frontend’s exact origin. The API serves a local research workspace and binds to loopback by default. It has no account authentication.

If port 8080 is busy, set `LUNAR_PORT` in the backend shell and set `LUNAR_API_PROXY_TARGET` to the matching URL in the frontend shell before starting Vite.

Use `.\mvnw.cmd spring-boot:run '-Dspring-boot.run.profiles=embedded'` for a temporary H2 database during local API development. The embedded database resets when the Java process exits.

The REST service uses `GET /api/workspace` to load the workspace and `PUT /api/workspace` to save a validated `{ data, version }` snapshot. The first empty response is `204`. A stale save receives `409` so competing changes can be reloaded before retrying. Browser-local and API-backed workspaces start independently with the supplied simulation data.

## Scoring and imagery

The model converts crater exposure, slope, available sunlight and the configurable hazard into 0–100 suitability values. Defaults weight those factors at 45%, 35%, 20% and 0% respectively. The weighted total is rounded once for display and classification. The initial candidate scores are 91%, 55% and 76% for Sites A, B and C. History stores the measurements and model settings used for each run.

The map uses the lunar south pole Shackleton mosaic credited to the LROC and ShadowCam teams, with imagery provided by NASA, KARI and ASU. The recommendation texture comes from the NASA Scientific Visualization Studio’s Shackleton rim image. The training grid, coordinates, hazard inputs and scores are simulated. [Shackleton mosaic](https://www.nasa.gov/missions/lro/nasa-moon-camera-mosaic-sheds-light-on-lunar-south-pole/) · [Shackleton rim imagery](https://science.nasa.gov/svs/shackletons-rim-through-the-eyes-of-lrolroc/)

The frontend adapts the published Magic UI Number Ticker and Aceternity Card Spotlight, Bento Grid and Sticky Scroll Reveal components. Dialog, tabs, tooltip and table styling is adapted from the shadcn/ui Radix registry. [Number Ticker](https://mcp.21st.dev/@dillionverma/components/number-ticker) · [Card Spotlight](https://21st.dev/aceternity/card-spotlight/default) · [Bento Grid](https://21st.dev/community/components/aceternity/bento-grid/default) · [Sticky Scroll Reveal](https://ui.aceternity.com/components/sticky-scroll-reveal) · [shadcn/ui registry](https://ui.shadcn.com/docs/components)
