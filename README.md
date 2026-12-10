# DriveNest

Peer to peer car hire for Zimbabwe. Renters book cars, bakkies and minibuses from checked hosts, self drive or with a driver, priced per day in USD or ZiG. Payment goes from renter to host directly.

Rebuilt from scratch in November 2026. The old PHP version is in `~/Desktop/DriveNest` and was left untouched.

## Run it locally

```bash
corepack pnpm install
cp .env.example .env            # fill APP_SECRET and CRON_SECRET
docker start drivenest-pg       # Postgres 17 on 127.0.0.1:55436
corepack pnpm db:deploy
ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="a long password" corepack pnpm admin:create
corepack pnpm db:seed-demo      # optional, local only: demo host, renter and 4 cars
corepack pnpm dev               # http://localhost:3400
```

## Checks

```bash
corepack pnpm typecheck
corepack pnpm test       # unit tests
corepack pnpm test:e2e   # builds, then runs the browser tests on port 3401 against a throwaway database
```

See `docs/DEVELOPER_GUIDE.md` for how it fits together and `docs/SECURITY.md` for the security model.
