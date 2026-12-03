# Coal India – Sample Application

Infrastructure scaling demo for AWS ALB traffic distribution and EC2 Auto Scaling.
React + Vite frontend, Node.js + Express backend, no database.

```
coal-india/
├── backend/    Express API (server.js, Dockerfile)
├── frontend/   React + Vite UI (served by nginx, which proxies /api to the backend)
├── docker-compose.yml
├── .env.example
└── loadtest.k6.js
```

## API

| Endpoint | Description |
|---|---|
| `GET /api/health` | Health status (use for ALB health check) |
| `GET /api/info` | Hostname, IP, timestamp, process info, request counter |
| `GET /api/work?duration=200` | Burns CPU for `duration` ms (capped by `MAX_WORK_MS`, default 5000) |

Every response includes `hostname`. The request counter is per process and does not count `/api/health` calls, so ALB health checks don't inflate it. Each request is logged with a timestamp.

## Run locally (no Docker)

```bash
cd backend && npm install && npm start          # http://localhost:3000
cd frontend && npm install && npm run dev       # http://localhost:5173 (proxies /api)
```

## Deploy on Ubuntu EC2 (Docker)

```bash
sudo apt-get update && sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker $USER && newgrp docker

git clone <your-repo-url> coal-india && cd coal-india
cp .env.example .env
echo "INSTANCE_NAME=$(hostname)" >> .env       # show EC2 hostname, not container ID
echo "SERVER_IP=$(hostname -I | awk '{print $1}')" >> .env
docker compose up -d --build
curl localhost/api/health
```

Remove the blank `INSTANCE_NAME=` / `SERVER_IP=` lines from `.env` if duplicated (the last value wins in most cases, but keep it clean).

The app listens on port 80 (nginx). nginx serves the UI and forwards `/api/*` to the backend container, so the browser only needs one origin: the ALB DNS.

For an Auto Scaling Group, put the commands above in the Launch Template user data (after building an AMI with Docker and the repo, or clone at boot).

## ALB setup

1. Security groups: ALB allows inbound 80 from the internet; EC2 allows inbound 80 only from the ALB security group.
2. Target Group: protocol HTTP, port 80, health check path `/api/health`, success code 200.
3. Create an internet-facing ALB with an HTTP:80 listener forwarding to the target group.
4. Register the EC2 instances (or attach the target group to the ASG).
5. Open `http://<alb-dns>` and click **Generate Traffic**. The results show which hostnames handled the requests.

## Load test and Auto Scaling demo

1. Create an ASG with a target tracking policy, for example average CPU at 50%.
2. Run k6 from your machine (or another instance):

```bash
k6 run -e BASE_URL=http://<alb-dns> loadtest.k6.js
```

Or without k6:

```bash
for i in $(seq 1 200); do curl -s "http://<alb-dns>/api/work?duration=1000" > /dev/null & done; wait
```

3. Watch CPU in CloudWatch and new instances in the ASG Activity tab. New hostnames appear in the Generate Traffic results once they pass health checks.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | 3000 | Backend port |
| `MAX_WORK_MS` | 5000 | Upper limit for `/api/work` duration |
| `INSTANCE_NAME` | container hostname | Hostname shown in responses |
| `SERVER_IP` | auto-detected | IP shown in responses |
| `VITE_API_URL` | empty (same origin) | API base URL, baked in at frontend build time |
| `FRONTEND_PORT` | 80 | Host port for the frontend |

Notes:
- `/api/work` runs a synchronous busy loop, so a busy instance may be slow to answer health checks. Keep durations modest, or set the ALB health check timeout/threshold generously.
- Change `VITE_API_URL` only if the API lives on a different origin. Then rebuild: `docker compose build frontend`.
