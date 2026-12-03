import { useCallback, useEffect, useState } from 'react';

// Empty value = same origin (nginx / ALB routes /api to the backend).
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const BATCH_SIZE = 20;
const WORK_DURATION_MS = 200;

async function timedFetch(path) {
  const t0 = performance.now();
  const res = await fetch(`${API_URL}${path}`, { cache: 'no-store' });
  const data = await res.json().catch(() => ({}));
  const responseTimeMs = Math.round(performance.now() - t0);
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.data = data;
    err.responseTimeMs = responseTimeMs;
    throw err;
  }
  return { data, responseTimeMs };
}

export default function App() {
  const [health, setHealth] = useState(null); // 'Healthy' | 'Unhealthy'
  const [info, setInfo] = useState(null);
  const [responseTime, setResponseTime] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const [traffic, setTraffic] = useState([]);
  const [generating, setGenerating] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const h = await timedFetch('/api/health');
      setHealth(h.data.status === 'healthy' ? 'Healthy' : 'Unhealthy');
      const i = await timedFetch('/api/info');
      setInfo(i.data);
      setResponseTime(i.responseTimeMs);
    } catch (e) {
      setHealth('Unhealthy');
      setError(e.message || 'Unable to reach backend');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const generateTraffic = async () => {
    setGenerating(true);
    setTraffic([]);
    const calls = Array.from({ length: BATCH_SIZE }, async (_, n) => {
      try {
        const { data, responseTimeMs } = await timedFetch(`/api/work?duration=${WORK_DURATION_MS}`);
        return { n: n + 1, ok: true, hostname: data.hostname, count: data.requestCount, processing: data.processingTimeMs, responseTimeMs };
      } catch (e) {
        return { n: n + 1, ok: false, hostname: e.data?.hostname || '—', error: e.message, responseTimeMs: e.responseTimeMs };
      }
    });
    const results = await Promise.all(calls);
    setTraffic(results);
    setGenerating(false);
    refresh();
  };

  const perHost = traffic.reduce((acc, r) => {
    if (r.ok) acc[r.hostname] = (acc[r.hostname] || 0) + 1;
    return acc;
  }, {});
  const failures = traffic.filter((r) => !r.ok).length;

  return (
    <div className="page">
      <header className="header">
        <h1>Coal India</h1>
        <p>Sample Application – Infrastructure Scaling Demonstration</p>
      </header>

      <main className="container">
        <section className="welcome card">
          <h2>Welcome to Coal India Sample Application</h2>
          <span className={`badge ${health === 'Healthy' ? 'ok' : health ? 'bad' : ''}`}>
            {health ? `● ${health}` : '● Checking…'}
          </span>
        </section>

        {error && <div className="alert">Backend error: {error}</div>}

        <section className="grid">
          <Stat label="Backend Hostname" value={info?.hostname} />
          <Stat label="Backend IP Address" value={info?.serverIp || 'N/A'} />
          <Stat label="Server Timestamp" value={info ? new Date(info.timestamp).toLocaleString() : null} />
          <Stat label="API Response Time" value={responseTime != null ? `${responseTime} ms` : null} />
          <Stat label="Requests Handled (this instance)" value={info?.requestCount} />
        </section>

        <section className="actions">
          <button className="btn primary" onClick={generateTraffic} disabled={generating}>
            {generating ? 'Generating…' : 'Generate Traffic'}
          </button>
          <button className="btn" onClick={refresh} disabled={loading}>
            {loading ? 'Refreshing…' : 'Refresh Server Information'}
          </button>
        </section>

        {traffic.length > 0 && (
          <section className="card">
            <h3>Traffic Results</h3>
            <p className="muted">
              {BATCH_SIZE} requests to /api/work?duration={WORK_DURATION_MS} · {failures} failed
            </p>
            <div className="chips">
              {Object.entries(perHost).map(([h, c]) => (
                <span className="chip" key={h}>{h}: {c}</span>
              ))}
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>#</th><th>Handled by</th><th>Instance req. count</th><th>Processing</th><th>Round trip</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {traffic.map((r) => (
                    <tr key={r.n}>
                      <td>{r.n}</td>
                      <td>{r.hostname}</td>
                      <td>{r.ok ? r.count : '—'}</td>
                      <td>{r.ok ? `${r.processing} ms` : '—'}</td>
                      <td>{r.responseTimeMs != null ? `${r.responseTimeMs} ms` : '—'}</td>
                      <td className={r.ok ? 'ok-text' : 'bad-text'}>{r.ok ? 'OK' : r.error}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <footer className="footer">Coal India · Sample Application</footer>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card stat">
      <div className="label">{label}</div>
      <div className="value">{value ?? '—'}</div>
    </div>
  );
}
