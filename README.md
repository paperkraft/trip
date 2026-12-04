# Trip Ledger
Static page (`index.html`, `styles.css`, `app.js`) + one serverless function (`api/trip.js`) + Vercel route rewrite (`vercel.json`). Data is stored in Upstash Redis.

## Routes & Roles
- **Viewer (`/`):** Clean view-only dashboard showing only **upcoming** trips (`trip.date >= today`), totals, and Excel export. No admin login UI or backdated trips are exposed.
- **Admin / Owner (`/admin`, Vishal Sannake):** Dedicated admin login route protected by `EDIT_PIN` to view **all** trips (upcoming & backdated) and add/edit/delete trips, members, and expenditures.

## Setup on Vercel
1. Push this folder to GitHub and import it in Vercel (framework preset: Other).
2. In the project: Storage (or Marketplace) > Upstash Redis > Create (free plan) > connect to this project. This adds the database env vars automatically.
3. Settings > Environment Variables: add `EDIT_PIN` (secret PIN for Vishal Sannake). **Required** to unlock `/admin`.
4. Optional: add `MAPBOX_TOKEN` (Mapbox `pk.*` public token) to use Mapbox Light (`mapbox/light-v11`) map tiles; otherwise CartoDB Positron Light is used automatically.
5. Redeploy.

Excel export includes live spreadsheet formulas for totals, pending amounts, balance, and refund per member.
