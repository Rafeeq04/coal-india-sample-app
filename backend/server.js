'use strict';

const express = require('express');
const cors = require('cors');
const os = require('os');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const HOST = '0.0.0.0';
const MAX_WORK_MS = parseInt(process.env.MAX_WORK_MS, 10) || 5000;
const DEFAULT_WORK_MS = 200;

// INSTANCE_NAME lets you show the EC2 hostname when running inside a container.
const HOSTNAME = process.env.INSTANCE_NAME || os.hostname();

let requestCount = 0; // per-process (per-instance) counter

function getServerIp() {
  if (process.env.SERVER_IP) return process.env.SERVER_IP;
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family === 'IPv4' && !a.internal) return a.address;
    }
  }
  return null;
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true); // behind ALB
app.use(cors());

// Request logging with timestamps + request counter (health checks are not counted).
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  const isHealth = req.path === '/api/health';
  if (!isHealth) requestCount += 1;
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms ip=${req.ip}`
    );
  });
  next();
});

// Every JSON response carries the hostname.
function send(res, payload, status = 200) {
  res.status(status).json({ hostname: HOSTNAME, ...payload });
}

app.get('/api/health', (req, res) => {
  send(res, { status: 'healthy', timestamp: new Date().toISOString(), uptimeSeconds: Math.round(process.uptime()) });
});

app.get('/api/info', (req, res) => {
  const mem = process.memoryUsage();
  send(res, {
    status: 'healthy',
    serverIp: getServerIp(),
    timestamp: new Date().toISOString(),
    requestCount,
    process: {
      pid: process.pid,
      nodeVersion: process.version,
      platform: process.platform,
      uptimeSeconds: Math.round(process.uptime()),
      memoryRssMB: Math.round(mem.rss / 1024 / 1024),
      cpuCount: os.cpus().length,
      loadAvg: os.loadavg(),
    },
  });
});

app.get('/api/work', (req, res) => {
  const raw = req.query.duration === undefined ? DEFAULT_WORK_MS : Number(req.query.duration);
  if (!Number.isFinite(raw) || raw < 0) {
    return send(res, { error: 'duration must be a non-negative number (milliseconds)' }, 400);
  }
  const duration = Math.min(Math.floor(raw), MAX_WORK_MS);

  // Busy loop to burn CPU for `duration` ms.
  const start = Date.now();
  let x = 0;
  while (Date.now() - start < duration) {
    for (let i = 0; i < 100000; i++) x += Math.sqrt(i) * Math.sin(i);
  }

  send(res, {
    requestedDurationMs: raw,
    appliedDurationMs: duration,
    maxDurationMs: MAX_WORK_MS,
    processingTimeMs: Date.now() - start,
    requestCount,
    timestamp: new Date().toISOString(),
    checksum: Number(x.toFixed(2)),
  });
});

app.use('/api', (req, res) => send(res, { error: 'Not found' }, 404));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ERROR`, err);
  send(res, { error: 'Internal server error' }, 500);
});

const server = app.listen(PORT, HOST, () => {
  console.log(`[${new Date().toISOString()}] Coal India backend on ${HOST}:${PORT} host=${HOSTNAME}`);
});

function shutdown(signal) {
  console.log(`[${new Date().toISOString()}] ${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
