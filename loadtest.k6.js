// Usage: k6 run -e BASE_URL=http://<alb-dns> loadtest.k6.js
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '1m', target: 20 },
    { duration: '5m', target: 100 },
    { duration: '1m', target: 0 },
  ],
};

const BASE = __ENV.BASE_URL || 'http://localhost';

export default function () {
  const res = http.get(`${BASE}/api/work?duration=300`);
  check(res, { 'status 200': (r) => r.status === 200 });
  sleep(0.2);
}
