'use strict';

const express = require('express');
const cors = require('cors');

const PORT = parseInt(process.env.PORT, 10) || 3000;
const HOST = '0.0.0.0';
const DEFAULT_WORK_MS = 500;
const MAX_WORK_MS = 2000;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true); // behind ALB
app.use(cors());

// Request logging with timestamps (server-side logs only; health checks skipped).
app.use((req, res, next) => {
  if (req.path === '/api/health') return next();
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} ${res.statusCode} ${ms.toFixed(1)}ms`);
  });
  next();
});

app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.get('/api/work', (req, res) => {
  const raw = req.query.duration === undefined ? DEFAULT_WORK_MS : Number(req.query.duration);
  if (!Number.isFinite(raw) || raw < 0) {
    return res.status(400).json({ error: 'duration must be a non-negative number (milliseconds)' });
  }
  const duration = Math.min(Math.floor(raw), MAX_WORK_MS);

  // CPU-bound busy loop for `duration` ms.
  const start = Date.now();
  let x = 0;
  while (Date.now() - start < duration) {
    for (let i = 0; i < 100000; i++) x += Math.sqrt(i) * Math.sin(i);
  }
  if (x === Infinity) console.log(x); // keeps the loop from being optimized away

  res.status(200).json({ status: 'success', durationMs: duration });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(`[${new Date().toISOString()}] ERROR`, err);
  res.status(500).json({ error: 'Internal server error' });
});

const server = app.listen(PORT, HOST, () => {
  console.log(`[${new Date().toISOString()}] Coal India backend listening on ${HOST}:${PORT}`);
});

function shutdown(signal) {
  console.log(`[${new Date().toISOString()}] ${signal} received, shutting down`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
