# Trip Ledger
Static page (`index.html`, `styles.css`, `app.js`) + one serverless function (`api/trip.js`). Data is stored in Upstash Redis so everyone sees all trips.

## Roles
- **Viewers (anyone with the link):** View-only access to all current and backdated trips, totals, and Excel export.
- **Admin / Owner (Vishal Sannake):** Signs in via **Admin login** using `EDIT_PIN` to add/edit/delete trips, members, and expenditures.

## Setup on Vercel
1. Push this folder to GitHub and import it in Vercel (framework preset: Other).
2. In the project: Storage (or Marketplace) > Upstash Redis > Create (free plan) > connect to this project. This adds the database env vars automatically.
3. Settings > Environment Variables: add `EDIT_PIN` (secret PIN for Vishal Sannake). **Required** to unlock admin editing.
4. Redeploy.

Excel export includes live spreadsheet formulas for totals, pending amounts, balance, and refund per member.
