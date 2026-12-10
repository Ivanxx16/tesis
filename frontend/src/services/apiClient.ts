import type { HealthResponse } from '../types/health';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api';

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok && response.status !== 503) {
    throw new Error(`Error HTTP ${response.status}`);
  }

  return (await response.json()) as HealthResponse;
}
