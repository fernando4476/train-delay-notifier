# 🚆 Tokyo Train Delay Notifier

A full-stack web app that tracks live service disruptions on Tokyo's train lines and keeps a history of every delay it sees.

**🔗 Live demo:** https://train-delay-notifier.vercel.app
**🔗 API:** https://13-59-0-105.sslip.io/lines

![Screenshot](docs/screenshot.png)

---

## What it does

- Shows the live status of 20+ Tokyo lines (Tokyo Metro, Toei, Rinkai, Tsukuba Express, Tama Monorail), with disrupted lines listed first
- Translates Japanese status codes (遅延, 運転見合わせ, 一部見合わせ, …) into English
- Records every disruption with its start and end time, displayed in Tokyo time
- Refreshes automatically every 60 seconds, in both the backend poller and the frontend

## Architecture

```
                         ┌──────────────────── AWS EC2 (Ubuntu, Arm) ────────────────────┐
                         │                       Docker Compose                          │
Browser ──► Vercel ──HTTPS──► Caddy ──► FastAPI ──► PostgreSQL                           │
          (Next.js)      │  (auto TLS)     │                                             │
                         │                 └── background task polls ODPT every 60 s     │
                         └───────────────────────────────────────────────────────────────┘
```

| Layer | Tech |
|---|---|
| Frontend | Next.js (App Router), TypeScript, Tailwind CSS, hosted on Vercel |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | PostgreSQL 17 (SQLite fallback for quick local runs) |
| Infrastructure | Docker, Docker Compose, Caddy (reverse proxy + Let's Encrypt HTTPS), AWS EC2 (t4g.small), Elastic IP |
| Data source | [ODPT](https://www.odpt.org/) (Open Data Challenge for Public Transportation in Tokyo) API |

## API endpoints

| Endpoint | Returns |
|---|---|
| `GET /lines` | Every line with its current status and message |
| `GET /delays` | Only the lines that are currently disrupted |
| `GET /history` | The 20 most recent disruption events, with start and end times |

If the upstream ODPT API is unreachable, `/lines` and `/delays` return **503** instead of crashing.

## Design decisions

**Delays are stored as events, not snapshots.** Instead of saving every poll, the backend opens a `delay_event` row when a line becomes disrupted and closes it when the disruption clears. This keeps the table small and makes questions like "how long did this delay last?" a single query.

**`last_seen_at` keeps durations honest.** Originally, an event's end time was set when the poller *noticed* the delay was gone. If the server was down for hours, delays looked hours longer than they really were. Now every poll updates `last_seen_at`, and an event's `ended_at` is set to the last time it was actually seen. I added the column to the live Postgres database with a manual migration (`ALTER TABLE` plus a backfill `UPDATE`).

**All times are stored in UTC.** The first version stored local (Chicago) time, which broke as soon as the server ran somewhere else. The database now stores timezone-aware UTC, and the frontend converts to `Asia/Tokyo` for display.

**Locked-down networking.** The EC2 security group allows SSH only from my IP and opens only ports 80 and 443 to the public. CORS on the API allows only the Vercel domain (and `localhost:3000` for development), and only `GET` requests.

**Secrets stay out of Git.** The ODPT token and production settings live in a `.env` file on each machine and are excluded by `.gitignore` and `.dockerignore`.

## Running locally

**Requirements:** Docker Desktop, Node.js, and a free [ODPT developer token](https://developer.odpt.org/).

1. Clone the repo and create a `.env` file in the project root:
   ```
   ODPT_TOKEN=your_token_here
   ```
2. Start the backend and database:
   ```
   docker compose up --build
   ```
   The API is now at http://localhost:8000/lines.
3. In a second terminal, start the frontend:
   ```
   cd frontend
   npm install
   npm run dev
   ```
   Open http://localhost:3000.

## Deploying (production)

On the server, add these lines to `.env`:
```
DOMAIN=your-domain-or-ip.sslip.io
CORS_ORIGINS=https://your-frontend.vercel.app,http://localhost:3000
```
Then start everything with the production override, which adds Caddy and restart policies:
```
docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```
Caddy obtains an HTTPS certificate automatically. The frontend deploys to Vercel with `NEXT_PUBLIC_API_URL` set to the API's HTTPS address, and it redeploys on every push to `main`.

## Project structure

```
train-delay-notifier/
├── backend/
│   ├── main.py               # FastAPI app, endpoints, background poller, CORS
│   ├── fetch_train_info.py   # ODPT client, parsing, status translations
│   ├── history.py            # Opens and closes delay events
│   ├── db.py                 # SQLAlchemy model and engine
│   └── Dockerfile
├── frontend/
│   └── app/page.tsx          # Dashboard UI
├── docker-compose.yml        # API + Postgres (local and production)
├── docker-compose.prod.yml   # Production additions: Caddy, restart policies
└── Caddyfile                 # Reverse proxy + automatic HTTPS
```

## Roadmap

- [ ] GitHub Actions CI (lint and build on every push)
- [ ] Automatic deploys to EC2 from CI
- [ ] English translations for more status codes
- [ ] Per-line statistics (average disruptions per day, longest delays)
- [ ] Notifications (email or LINE) when a chosen line is disrupted

## What I learned

This was my first project taking an app from a local script all the way to a production deployment. Along the way I worked through CORS, Docker networking, database migrations on live data, timezone bugs, cloud firewall rules, and TLS certificates. Each of those was a real problem I hit and debugged, not a tutorial step.