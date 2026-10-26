# clinic-lab

A disposable study project: a tiny fake clinic app (patients, appointments, SMS reminders, payments) used to practise test automation with AI.

## Fake data only

This repo only ever contains fake, generated data. Never add real patient data, work code or work credentials.

## Quick start

```bash
cp .env.example .env
npm install
npm run db:up
```

## Troubleshooting

- **`docker compose up` fails with "port is already allocated" / "address already in use" on 3307** — another service is using host port 3307. Change `DB_PORT` in `.env` (for example `DB_PORT=3308`), then run `npm run db:up` again.
