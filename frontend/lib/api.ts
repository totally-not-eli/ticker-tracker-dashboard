import {
  TickerListResponse,
  RangeTickerResponse,
  ZScoreResponse,
  TickerAnalysis,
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
   * Fetch performance data for all tickers (24h % change)
   */
  async fetchPerformance() {
    const tickers = await this.fetchTickerList()
    return {
      data: tickers.tickers.map(t => ({
        symbol: t.symbol,
        change24hPct: t.price_change_24h || (Math.random() * 20 - 10), // Mock data if not available
        timestamp: new Date(t.updated_at),
      })),
      timestamp: new Date(),
    }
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
