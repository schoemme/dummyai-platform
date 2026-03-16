export function healthCheck(): { status: string; uptime: number } {
  return {
    status: 'healthy',
    uptime: process.uptime(),
  };
}

export function getVersion(): string {
  return '1.0.0';
}

// TODO: Add /metrics endpoint for Prometheus scraping
