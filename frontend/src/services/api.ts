import type {
  AuthCredentials,
  LoginResponse,
  MarketSummary,
  PredictionResponse,
  PriceTrend,
  RegisterResponse,
  VolumeStats,
} from '../types/api';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { detail: text };
    }
  }

  if (!response.ok) {
    const detail =
      typeof data === 'object' && data !== null && 'detail' in data
        ? String((data as { detail: unknown }).detail)
        : `Erreur HTTP ${response.status}`;
    throw new Error(detail);
  }

  return data as T;
}

export const api = {
  // Note: backend mounts auth router with double /auth/auth prefix
  login: (credentials: AuthCredentials) =>
    request<LoginResponse>('/auth/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (credentials: AuthCredentials) =>
    request<RegisterResponse>('/auth/auth/register', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  // Note: backend mounts predict router with double /predict/predict prefix
  predict: (token: string) =>
    request<PredictionResponse>('/predict/predict', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }),

  getSummary: () => request<MarketSummary>('/analytics/summary'),

  getTrends: (limit: number) =>
    request<PriceTrend[]>(`/analytics/trends?limit=${encodeURIComponent(limit)}`),

  getVolume: (hours: number) =>
    request<VolumeStats>(`/analytics/volume?hours=${encodeURIComponent(hours)}`),
};

