'use client'

import { create } from 'zustand'
import {
  RangeAnalysis,
  ZScoreData,
  Ticker,
  SortBy,
  Method,
  Timeframe,
} from './types'

interface DashboardStore {
  // Data
  tickers: Ticker[]
  rangingTickers: RangeAnalysis[]
  zscores: ZScoreData[]
  selectedSymbol: string | null
  
  // Loading states
  loadingTickers: boolean
  loadingRanging: boolean
  loadingZScores: boolean
  
  // Filters & sorting
  sortBy: SortBy
  method: Method
  currentTimeframe: Timeframe
  
  // WebSocket
  isConnected: boolean
  lastUpdate: Date | null
  
  // Actions
  setTickers: (tickers: Ticker[]) => void
  setRangingTickers: (tickers: RangeAnalysis[]) => void
  setZScores: (scores: ZScoreData[]) => void
  setSelectedSymbol: (symbol: string | null) => void
  
  setLoadingTickers: (loading: boolean) => void
  setLoadingRanging: (loading: boolean) => void
  setLoadingZScores: (loading: boolean) => void
  
  setSortBy: (sortBy: SortBy) => void
  setMethod: (method: Method) => void
  setCurrentTimeframe: (timeframe: Timeframe) => void
  
  setIsConnected: (connected: boolean) => void
  setLastUpdate: (date: Date) => void
  
  // Utility
  updateTicker: (symbol: string, price: number) => void
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  // Initial state
  tickers: [],
  rangingTickers: [],
  zscores: [],
  selectedSymbol: null,
  
  loadingTickers: false,
  loadingRanging: false,
  loadingZScores: false,
  
  sortBy: 'duration',
  method: 'all',
  currentTimeframe: 'daily',
  
  isConnected: false,
  lastUpdate: null,
  
  // Actions
  setTickers: (tickers) => set({ tickers }),
  setRangingTickers: (rangingTickers) => set({ rangingTickers }),
  setZScores: (zscores) => set({ zscores }),
  setSelectedSymbol: (selectedSymbol) => set({ selectedSymbol }),
  
  setLoadingTickers: (loadingTickers) => set({ loadingTickers }),
  setLoadingRanging: (loadingRanging) => set({ loadingRanging }),
  setLoadingZScores: (loadingZScores) => set({ loadingZScores }),
  
  setSortBy: (sortBy) => set({ sortBy }),
  setMethod: (method) => set({ method }),
  setCurrentTimeframe: (currentTimeframe) => set({ currentTimeframe }),
  
  setIsConnected: (isConnected) => set({ isConnected }),
  setLastUpdate: (lastUpdate) => set({ lastUpdate }),
  
  updateTicker: (symbol, price) =>
    set((state) => ({
      tickers: state.tickers.map((t) =>
        t.symbol === symbol ? { ...t, price } : t
      ),
      lastUpdate: new Date(),
    })),
}))
