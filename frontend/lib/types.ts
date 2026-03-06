// API Response Types
export interface Ticker {
  symbol: string
  price: number
  volume_24h: number
  price_change_24h?: number
  updated_at: string
}

export interface BollingerBandAnalysis {
  is_ranging: boolean
  duration_days: number
  bb_width_pct: number
  upper_band: number
  middle_band: number
  lower_band: number
  current_price: number
}

export interface ATRAnalysis {
  is_ranging: boolean
  duration_days: number
  atr_pct: number
  atr_value: number
  current_price: number
}

export interface RangeAnalysis {
  symbol: string
  bollinger: BollingerBandAnalysis
  atr: ATRAnalysis
  timestamp: string
}

export interface ZScoreData {
  symbol: string
  daily: number
  weekly: number
  monthly: number
  quarterly: number
  current_price: number
  timestamp: string
}

export interface TickerAnalysis {
  symbol: string
  current_price: number
  range_analysis: RangeAnalysis
  zscore_analysis: ZScoreData
  timestamp: string
}

export interface TickerListResponse {
  tickers: Ticker[]
  total_count: number
  timestamp: string
}

export interface RangeTickerResponse {
  tickers: RangeAnalysis[]
  total_count: number
  sort_by: string
  method: string
  timestamp: string
}

export interface ZScoreResponse {
  tickers: ZScoreData[]
  total_count: number
  timeframe: string
  timestamp: string
}

export interface PerformanceHistoryResponse {
  symbols: Record<string, string[][]>  // symbol -> [[timestamp, open, high, low, close, volume, turnover], ...]
  interval: string
  timestamp: string
}

// Local state types
export type SortBy = 'duration' | 'width' | 'atr'
export type Method = 'all' | 'bollinger' | 'atr'
export type Timeframe = 'daily' | 'weekly' | 'monthly' | 'quarterly'
