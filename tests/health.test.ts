import { Registry, Counter, Histogram, collectDefaultMetrics } from 'prom-client';

// Create a fresh registry and metrics for each test to avoid
// "metric already registered" errors from the module-level singleton.
function createTestRegistry() {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry });

  const httpRequestsTotal = new Counter({
    name: 'http_requests_total',
    help: 'Total number of HTTP requests',
    labelNames: ['method', 'route', 'status'] as const,
    registers: [registry],
  });

  const httpRequestDuration = new Histogram({
    name: 'http_request_duration_seconds',
    help: 'Duration of HTTP requests in seconds',
    labelNames: ['method', 'route', 'status'] as const,
    registers: [registry],
  });

  async function metricsHandler(): Promise<{ contentType: string; metrics: string }> {
    return {
      contentType: registry.contentType,
      metrics: await registry.metrics(),
    };
  }

  return { registry, httpRequestsTotal, httpRequestDuration, metricsHandler };
}

describe('metricsHandler', () => {
  let registry: Registry;
  let httpRequestsTotal: Counter;
  let httpRequestDuration: Histogram;
  let metricsHandler: () => Promise<{ contentType: string; metrics: string }>;

  beforeEach(() => {
    const ctx = createTestRegistry();
    registry = ctx.registry;
    httpRequestsTotal = ctx.httpRequestsTotal;
    httpRequestDuration = ctx.httpRequestDuration;
    metricsHandler = ctx.metricsHandler;
  });

  afterEach(() => {
    registry.clear();
  });

  it('should return an object with contentType and metrics properties', async () => {
    const result = await metricsHandler();
    expect(result).toHaveProperty('contentType');
    expect(result).toHaveProperty('metrics');
    expect(typeof result.contentType).toBe('string');
    expect(typeof result.metrics).toBe('string');
  });

  it('should contain http_requests_total metric name in output', async () => {
    const result = await metricsHandler();
    expect(result.metrics).toContain('http_requests_total');
  });

  it('should reflect counter increment in metrics output', async () => {
    httpRequestsTotal.inc({ method: 'GET', route: '/api', status: '200' });
    const result = await metricsHandler();
    expect(result.metrics).toContain('http_requests_total');
    expect(result.metrics).toMatch(/http_requests_total\{.*method="GET".*\}\s+1/);
  });

  it('should reflect histogram observation in metrics output', async () => {
    httpRequestDuration.observe({ method: 'GET', route: '/api', status: '200' }, 0.5);
    const result = await metricsHandler();
    expect(result.metrics).toContain('http_request_duration_seconds');
    expect(result.metrics).toContain('http_request_duration_seconds_count');
    expect(result.metrics).toContain('http_request_duration_seconds_sum');
    expect(result.metrics).toContain('http_request_duration_seconds_bucket');
  });

  it('should include default metrics in output', async () => {
    const result = await metricsHandler();
    // Default metrics include process_cpu or nodejs_ prefixed metrics
    const hasDefaultMetrics =
      result.metrics.includes('process_cpu') || result.metrics.includes('nodejs_');
    expect(hasDefaultMetrics).toBe(true);
  });

  it('should return a valid Prometheus content type', async () => {
    const result = await metricsHandler();
    // prom-client v15 uses OpenMetrics content type by default,
    // but it should contain a recognizable content type string
    expect(
      result.contentType.includes('text/plain') ||
        result.contentType.includes('application/openmetrics-text')
    ).toBe(true);
  });
});

describe('module exports', () => {
  // Test that the module-level exports work correctly
  it('should export metricsHandler from health module', async () => {
    const health = await import('../src/health');
    expect(typeof health.metricsHandler).toBe('function');
  });

  it('should export registry, httpRequestsTotal, and httpRequestDuration', async () => {
    const health = await import('../src/health');
    expect(health.registry).toBeDefined();
    expect(health.httpRequestsTotal).toBeDefined();
    expect(health.httpRequestDuration).toBeDefined();
  });

  it('should export healthCheck and getVersion', async () => {
    const health = await import('../src/health');
    expect(health.healthCheck()).toHaveProperty('status', 'healthy');
    expect(health.getVersion()).toBe('1.0.0');
  });
});
