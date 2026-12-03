# Trip Ledger
Static page + one serverless function (`api/trip.js`). Data is stored in Upstash Redis so everyone sees the same trip.

## Setup on Vercel
1. Push this folder to GitHub and import it in Vercel (framework preset: Other).
2. In the project: Storage (or Marketplace) > Upstash Redis > Create (free plan) > connect to this project. This adds the database env vars automatically.
3. Settings > Environment Variables: add `EDIT_PIN` (any PIN). Anyone with the link can view; only people who enter the PIN can save. Leave it unset to allow anyone to edit.
4. Redeploy.

The first load saves your Balaji sample trip to the database. Excel import/export still works as a backup.
