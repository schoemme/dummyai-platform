import { register, Counter, Histogram, collectDefaultMetrics } from 'prom-client';

collectDefaultMetrics();

export const requestCounter = new Counter({
  name: 'http_requests_total',
  help: 'Total HTTP requests',
  labelNames: ['method', 'route', 'status'],
});

export const requestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'route'],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5],
});

export function healthCheck(): { status: string; uptime: number } {
  return { status: 'healthy', uptime: process.uptime() };
}

export function getVersion(): string {
  return '1.0.0';
}

export async function getMetrics(): Promise<string> {
  return register.metrics();
}
