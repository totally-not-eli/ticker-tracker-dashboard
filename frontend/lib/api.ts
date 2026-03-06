import {
  TickerListResponse,
  RangeTickerResponse,
  ZScoreResponse,
  TickerAnalysis,
  PerformanceHistoryResponse,
  SortBy,
  Method,
  Timeframe,
} from './types'

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000/api/v1'
const WS_BASE_URL = process.env.NEXT_PUBLIC_WS_BASE_URL || 'ws://localhost:8000'

export const api = {
  /**
   * Fetch all available tickers with current prices
   */
  async fetchTickerList(): Promise<TickerListResponse> {
    const response = await fetch(`${API_BASE_URL}/tickers/list`)
    if (!response.ok) throw new Error(`Failed to fetch ticker list: ${response.statusText}`)
    return response.json()
  },

  /**
   * Fetch ranging tickers with range analysis
   */
  async fetchTickerRanging(
    sortBy: SortBy = 'duration',
    method: Method = 'all'
  ): Promise<RangeTickerResponse> {
    const response = await fetch(
      `${API_BASE_URL}/tickers/ranging?sort_by=${sortBy}&method=${method}`
    )
    if (!response.ok) throw new Error(`Failed to fetch ranging tickers: ${response.statusText}`)
    return response.json()
  },

  /**
   * Fetch Z-score analysis for all tickers
   */
  async fetchZScores(timeframe: Timeframe = 'daily'): Promise<ZScoreResponse> {
    const response = await fetch(`${API_BASE_URL}/tickers/zscore?timeframe=${timeframe}`)
    if (!response.ok) throw new Error(`Failed to fetch Z-scores: ${response.statusText}`)
    return response.json()
  },

  /**
   * Fetch detailed analysis for a single ticker
   */
  async fetchAnalysis(symbol: string): Promise<TickerAnalysis> {
    const response = await fetch(`${API_BASE_URL}/tickers/analysis/${symbol}`)
    if (!response.ok) throw new Error(`Failed to fetch analysis for ${symbol}: ${response.statusText}`)
    return response.json()
  },

  /**
   * Fetch historical kline data for performance charts
   */
  async fetchPerformanceHistory(
    symbols: string[],
    interval: string = 'D',
    limit: number = 365,
  ): Promise<PerformanceHistoryResponse> {
    const response = await fetch(
      `${API_BASE_URL}/tickers/performance?symbols=${symbols.join(',')}&interval=${interval}&limit=${limit}`
    )
    if (!response.ok) throw new Error(`Failed to fetch performance data: ${response.statusText}`)
    return response.json()
  },

  /**
   * Subscribe to WebSocket for real-time ticker updates
   */
  subscribeToWebSocket(callback: (data: any) => void): WebSocket {
    const ws = new WebSocket(`${WS_BASE_URL}/ws/tickers`)
    
    ws.onopen = () => {
      console.log('WebSocket connected')
    }
    
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        callback(data)
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error)
      }
    }
    
    ws.onerror = (error) => {
      console.error('WebSocket error:', error)
    }
    
    ws.onclose = () => {
      console.log('WebSocket disconnected')
      // Attempt to reconnect after 3 seconds
      setTimeout(() => {
        this.subscribeToWebSocket(callback)
      }, 3000)
    }
    
    return ws
  },
}
