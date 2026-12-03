# Coal India – Sample Application

A corporate demo website (React + Vite) with a Node.js + Express backend used for AWS ALB and Auto Scaling load-testing demos. No database, no authentication.

```
coal-india/
├── backend/    Express API (server.js, Dockerfile)
├── frontend/   React + Vite website (served by nginx, which proxies /api to the backend)
├── docker-compose.yml
├── .env.example
└── loadtest.k6.js
```

## API

| Endpoint | Description |
|---|---|
| `GET /api/health` | Lightweight health check, returns 200 (use for the ALB health check) |
| `GET /api/work?duration=500` | Burns CPU for `duration` ms. Default 500, maximum 2000. |

Responses contain no hostnames, IPs or instance information. Requests (except health checks) are logged with timestamps to stdout.

## Run locally (no Docker)

```bash
cd backend && npm install && npm start          # http://localhost:3000
cd frontend && npm install && npm run dev       # http://localhost:5173 (proxies /api)
```

## Run with Docker

```bash
cp .env.example .env
docker compose up -d --build
curl localhost/api/health
```

nginx serves the website on port 80 and forwards `/api/*` to the backend container, so the ALB DNS is the only address needed.

## ALB and Auto Scaling

- Target Group: HTTP port 80, health check path `/api/health`, success code 200.
- ASG: target tracking on average CPU (use about 40% on 2 vCPU instances, because one Node process uses at most one core).
- Health check grace period: 300 seconds or more (the first boot builds the images).

## Load test

```bash
k6 run -e BASE_URL=http://<alb-dns> loadtest.k6.js
```

The `/api/work` busy loop runs on the Node main thread, so keep user counts moderate to avoid health check timeouts.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 3000 | Backend port |
| `VITE_API_URL` | empty (same origin) | API base URL, baked in at frontend build time |
| `FRONTEND_PORT` | 80 | Host port for the frontend |
