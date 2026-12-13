# Julia Pendlenton Store

A small full-stack sample storefront using Express, EJS, MongoDB, and server-side sessions. The catalog is seeded with sample products on startup. Visitors can browse/search products, manage a session cart, place a cash-on-delivery demo order, and view its confirmation and tracking status.

## Demo scope

This is an educational demonstration, not a production commerce system. Checkout creates a sample order record and tracking code; it does **not** charge a payment method, send email, arrange shipping, or promise fulfillment. Do not enter real payment details or use this to process real customer orders. Inventory is shown and checked at checkout but is not reserved or decremented. There is no admin or account system.

## Requirements and local setup

- Node.js 20+ and npm
- A MongoDB connection URI for a database you control

Run `npm install`, then set the required variables in your shell (the app does not load a `.env` file):

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB connection URI, including the database name. |
| `SESSION_SECRET` | Yes | Long, random secret for signing session cookies. Keep it private and stable between restarts. |
| `PORT` | No | HTTP port; defaults to `3000`. |
| `NODE_ENV` | No | Set to `production` behind HTTPS to enable secure session cookies. |

PowerShell example (replace values with your own local/demo settings; do not commit them):

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/julia_pendlenton_store'
$env:SESSION_SECRET = 'replace-with-a-long-random-secret'
$env:PORT = '3000'
npm start
```

Open `http://localhost:3000`. Sample catalog records are inserted once and existing products are left unchanged. MongoDB also stores sessions and demo orders.

## Commands

- `npm start` — start the app.
- `npm run dev` — restart automatically while developing.
- `npm test` — run cart behavior tests with Node's built-in test runner.

## Deployment configuration

The root `render.yaml` describes a free Render Node web service using `npm install` and `npm start`. When configuring the Blueprint, provide `MONGODB_URI` for a reachable MongoDB database and a private `SESSION_SECRET` in Render; both are marked `sync: false`, so the file contains no secret values. The Blueprint sets `NODE_ENV=production`; Render supplies `PORT`. The app has no health-check endpoint, so no `healthCheckPath` is configured. Use HTTPS so session cookies are sent securely. The YAML is deployment configuration only; it does not deploy the app. No paid services or payment integrations are included.
