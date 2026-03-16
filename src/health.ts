import { Registry, Counter, Histogram, collectDefaultMetrics } from 'prom-client';

export function healthCheck(): { status: string; uptime: number } {
  return {
    status: 'healthy',
    uptime: process.uptime(),
  };
}

export function getVersion(): string {
  return '1.0.0';
}

export const registry = new Registry();

collectDefaultMetrics({ register: registry });

export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'route', 'status'],
  registers: [registry],
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status'],
  registers: [registry],
});

export async function metricsHandler(): Promise<{ contentType: string; metrics: string }> {
  return {
    contentType: registry.contentType,
    metrics: await registry.metrics(),
  };
}
