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

interface KlinePoint {
  time: number  // unix timestamp in seconds
  open: number
  high: number
  low: number
  close: number
  volume: number
}

interface PerformanceData {
  symbol: string
  klines: KlinePoint[]
}

interface PerformanceGroup {
  name: string
  visible: boolean
  tickers: Set<string>
}

interface DashboardStore {
  // Data
  tickers: Ticker[]
  rangingTickers: RangeAnalysis[]
  zscores: ZScoreData[]
  selectedSymbol: string | null
  performanceData: PerformanceData[]
  
  // Loading states
  loadingTickers: boolean
  loadingRanging: boolean
  loadingZScores: boolean
  
  // Filters & sorting
  sortBy: SortBy
  method: Method
  currentTimeframe: Timeframe
  
  // Performance chart groups
  groupVisibility: {
    majors: boolean
    l1: boolean
    l2: boolean
    other: boolean
  }
  selectedTickersInGroups: Set<string>
  
  // WebSocket
  isConnected: boolean
  lastUpdate: Date | null
  
  // Actions
  setTickers: (tickers: Ticker[]) => void
  setRangingTickers: (tickers: RangeAnalysis[]) => void
  setZScores: (scores: ZScoreData[]) => void
  setSelectedSymbol: (symbol: string | null) => void
  setPerformanceData: (data: PerformanceData[]) => void
  
  setLoadingTickers: (loading: boolean) => void
  setLoadingRanging: (loading: boolean) => void
  setLoadingZScores: (loading: boolean) => void
  
  setSortBy: (sortBy: SortBy) => void
  setMethod: (method: Method) => void
  setCurrentTimeframe: (timeframe: Timeframe) => void
  
  setGroupVisibility: (group: 'majors' | 'l1' | 'l2' | 'other', visible: boolean) => void
  toggleSelectedTicker: (symbol: string) => void
  resetPerformanceSelections: () => void
  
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
  performanceData: [],
  
  loadingTickers: false,
  loadingRanging: false,
  loadingZScores: false,
  
  sortBy: 'duration',
  method: 'all',
  currentTimeframe: 'daily',
  
  groupVisibility: {
    majors: true,
    l1: true,
    l2: true,
    other: true,
  },
  selectedTickersInGroups: new Set(),
  
  isConnected: false,
  lastUpdate: null,
  
  // Actions
  setTickers: (tickers) => set({ tickers }),
  setRangingTickers: (rangingTickers) => set({ rangingTickers }),
  setZScores: (zscores) => set({ zscores }),
  setSelectedSymbol: (selectedSymbol) => set({ selectedSymbol }),
  setPerformanceData: (performanceData) => set({ performanceData }),
  
  setLoadingTickers: (loadingTickers) => set({ loadingTickers }),
  setLoadingRanging: (loadingRanging) => set({ loadingRanging }),
  setLoadingZScores: (loadingZScores) => set({ loadingZScores }),
  
  setSortBy: (sortBy) => set({ sortBy }),
  setMethod: (method) => set({ method }),
  setCurrentTimeframe: (currentTimeframe) => set({ currentTimeframe }),
  
  setGroupVisibility: (group, visible) =>
    set((state) => ({
      groupVisibility: {
        ...state.groupVisibility,
        [group]: visible,
      },
    })),
    
  toggleSelectedTicker: (symbol) =>
    set((state) => {
      const newSelected = new Set(state.selectedTickersInGroups)
      if (newSelected.has(symbol)) {
        newSelected.delete(symbol)
      } else {
        newSelected.add(symbol)
      }
      return { selectedTickersInGroups: newSelected }
    }),
    
  resetPerformanceSelections: () =>
    set({
      groupVisibility: {
        majors: true,
        l1: true,
        l2: true,
        other: true,
      },
      selectedTickersInGroups: new Set(),
    }),
  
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
