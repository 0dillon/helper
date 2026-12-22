# Helper

A mobile-first web app where people post a bill, or something they want to buy, with the reason they need help. Sponsors go through the requests as a deck of cards:

- **Left** skips the request
- **Up** funds part of it
- **Right** pays the rest in full

After giving, a sponsor can open a chat so the person can thank them, or stay anonymous.

**Payments are a demo. No real money moves.**

## Run it

You need Node.js 22 or newer. There are no accounts or keys to set up.

```
npm install
npm run seed
npm run build
npm start
```

Open http://localhost:3000. `npm run seed` is optional. It adds made-up people and requests, and writes their sign-in details to `data/demo-accounts.txt`.

For development, use `npm run dev`.

## Commands

| Command | What it does |
|---|---|
| `npm test` | Runs the tests, including several processes funding one request at once |
| `npm run lint` | Checks code style |
| `npm run typecheck` | Checks types |
| `npm run make-admin -- name@example.com` | Lets an existing account review reports |

## How it works

- **App:** Next.js, TypeScript, Tailwind CSS and Motion
- **Data:** SQLite, in `data/helper.db`. Pictures are in `data/uploads`. To start again, stop the app and delete `data`.
- **Money:** stored as whole kobo. Every contribution goes through `fundRequest` in `src/lib/payments.ts`, inside one database transaction, so a request can't be overfunded.
- **Accounts:** email and password, with scrypt hashes and server-side sessions
- **Chat:** server-sent events. Live updates work within one server process, so run a single instance.
- **Safety:** three reports from different people hide a request until an admin decides

## Hosting

The `Dockerfile` builds the app. The host must provide permanent storage mounted at `/data`, and HTTPS in front that sets `X-Forwarded-Proto`.

## Before using real money

- Add a payment provider that confirms each charge before `fundRequest` records it, and clear the demo contributions.
- Get the provider's written approval for this kind of app.
- Add email verification and password reset. Neither exists yet.
- Decide how bills and people are checked. Requests currently go live without review.
