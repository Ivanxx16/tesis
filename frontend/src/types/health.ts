export interface HealthResponse {
  ok: boolean;
  service: string;
  database: 'connected' | 'disconnected';
  timestamp: string;
}
