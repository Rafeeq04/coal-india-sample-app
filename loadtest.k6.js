// Usage: k6 run -e BASE_URL=http://<alb-dns> loadtest.k6.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 10 },   // warm up
    { duration: '10m', target: 30 },  // sustained load
    { duration: '1m', target: 0 },    // ramp down
  ],
};

const BASE = __ENV.BASE_URL || 'http://localhost';

export default function () {
  const res = http.get(`${BASE}/api/work?duration=500`, { timeout: '30s' });
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(0.2);
}
