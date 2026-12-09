export interface AuthCredentials {
  username: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

export interface RegisterResponse {
  message: string;
  username: string;
}

export type TradingSignal = 'BUY' | 'SELL' | 'NEUTRAL';

export interface PredictionResponse {
  status: 'success' | 'error';
  current_price?: number;
  prediction?: number;
  variation_dollar?: number;
  variation_pct?: number;
  signal?: TradingSignal;
  timestamp?: string;
  detail?: string;
}

export interface MarketSummary {
  symbol: string;
  current_price: number;
  price_change_24h: number;
  price_change_percent: number;
  volume_24h: number;
  last_update: string;
}

export interface PriceTrend {
  timestamp: string;
  close_price: number;
}

export interface VolumeStats {
  total_volume: number;
  avg_volume: number;
  max_volume: number;
}

