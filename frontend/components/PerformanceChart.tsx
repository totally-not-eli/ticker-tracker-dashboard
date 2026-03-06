'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import { createChart, ColorType, IChartApi, LineData, Time, LineSeries } from 'lightweight-charts'
import { useDashboardStore } from '@/lib/store'
import { api } from '@/lib/api'

const MAJORS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT']
const L1_BLOCKCHAINS = [
  'ETHUSDT', 'SOLUSDT', 'AVAXUSDT', 'NEARUSDT', 'ATOMUSDT', 'DOTUSDT', 'ADAUSDT'
]
const L2S = [
  'ARBUSDT', 'OPUSDT', 'MATICUSDT', 'ZKUSDT', 'STRKUSDT'
]

interface KlinePoint {
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

interface PerformanceChartProps {
  data: Array<{
    symbol: string
    klines: KlinePoint[]
  }>
}

/** Convert kline close prices to cumulative % change from the first data point */
function toCumulativePctChange(klines: KlinePoint[]): LineData[] {
  if (klines.length === 0) return []
  const basePrice = klines[0].close
  if (basePrice === 0) return []

  return klines.map(k => ({
    time: k.time as Time,
    value: ((k.close - basePrice) / basePrice) * 100,
  }))
}

const MAJOR_COLORS: Record<string, string> = {
  BTCUSDT: '#f7931a',
  ETHUSDT: '#627eea',
  BNBUSDT: '#f3ba2f',
  SOLUSDT: '#14f195',
}

const PerformanceChart: React.FC<PerformanceChartProps> = ({ data }) => {
  const majorsChartRef = useRef<HTMLDivElement>(null)
  const allTickersChartRef = useRef<HTMLDivElement>(null)
  const majorsApiRef = useRef<IChartApi | null>(null)
  const allTickersApiRef = useRef<IChartApi | null>(null)

  const { groupVisibility, setGroupVisibility, resetPerformanceSelections } = useDashboardStore()
  const [showAllTickers, setShowAllTickers] = useState(false)
  const [allTickersData, setAllTickersData] = useState<Array<{ symbol: string; klines: KlinePoint[] }>>([])
  const [loadingAllTickers, setLoadingAllTickers] = useState(false)

  // Fetch all tickers data when expanded
  const fetchAllTickersData = useCallback(async () => {
    setLoadingAllTickers(true)
    try {
      // Collect symbols from all visible groups
      const symbols = new Set<string>()
      if (groupVisibility.majors) MAJORS.forEach(s => symbols.add(s))
      if (groupVisibility.l1) L1_BLOCKCHAINS.forEach(s => symbols.add(s))
      if (groupVisibility.l2) L2S.forEach(s => symbols.add(s))

      // For "other" we'd need the full ticker list - skip for now or fetch top by volume
      const symbolList = Array.from(symbols)
      if (symbolList.length === 0) {
        setAllTickersData([])
        return
      }

      const response = await api.fetchPerformanceHistory(symbolList, 'D', 365)
      const perfData = Object.entries(response.symbols).map(([symbol, klines]) => ({
        symbol,
        klines: (klines as string[][])
          .map((k) => ({
            time: Math.floor(Number(k[0]) / 1000),
            open: Number(k[1]),
            high: Number(k[2]),
            low: Number(k[3]),
            close: Number(k[4]),
            volume: Number(k[5]),
          }))
          .sort((a, b) => a.time - b.time),
      }))
      setAllTickersData(perfData)
    } catch (error) {
      console.error('Failed to fetch all tickers performance:', error)
    } finally {
      setLoadingAllTickers(false)
    }
  }, [groupVisibility])

  // Fetch when "Show Details" is clicked or group visibility changes
  useEffect(() => {
    if (showAllTickers) {
      fetchAllTickersData()
    }
  }, [showAllTickers, fetchAllTickersData])

  // Create majors chart
  useEffect(() => {
    if (!majorsChartRef.current || data.length === 0) return

    const chart = createChart(majorsChartRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a1a' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#2a2a2a' },
        horzLines: { color: '#2a2a2a' },
      },
      width: majorsChartRef.current.clientWidth,
      height: 400,
      rightPriceScale: {
        borderColor: '#2a2a2a',
      },
      timeScale: {
        borderColor: '#2a2a2a',
        timeVisible: false,
      },
    })
    majorsApiRef.current = chart

    data.forEach((item) => {
      const lineData = toCumulativePctChange(item.klines)
      if (lineData.length === 0) return

      const lineSeries = chart.addSeries(LineSeries, {
        color: MAJOR_COLORS[item.symbol] || '#888',
        lineWidth: 2,
        title: item.symbol.replace('USDT', ''),
      })
      lineSeries.setData(lineData)
    })

    chart.timeScale().fitContent()

    const handleResize = () => {
      if (majorsChartRef.current) {
        chart.applyOptions({ width: majorsChartRef.current.clientWidth })
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [data])

  // Create all tickers chart
  useEffect(() => {
    if (!allTickersChartRef.current || allTickersData.length === 0 || !showAllTickers) return

    const chart = createChart(allTickersChartRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a1a' },
        textColor: '#d1d5db',
      },
      grid: {
        vertLines: { color: '#2a2a2a' },
        horzLines: { color: '#2a2a2a' },
      },
      width: allTickersChartRef.current.clientWidth,
      height: 400,
      rightPriceScale: {
        borderColor: '#2a2a2a',
      },
      timeScale: {
        borderColor: '#2a2a2a',
        timeVisible: false,
      },
    })
    allTickersApiRef.current = chart

    allTickersData.forEach((item, idx) => {
      const lineData = toCumulativePctChange(item.klines)
      if (lineData.length === 0) return

      // Use major color if available, otherwise generate one
      const hue = (idx * 360) / allTickersData.length
      const color = MAJOR_COLORS[item.symbol] || `hsl(${hue}, 70%, 50%)`

      const lineSeries = chart.addSeries(LineSeries, {
        color,
        lineWidth: MAJORS.includes(item.symbol) ? 2 : 1,
        title: item.symbol.replace('USDT', ''),
      })
      lineSeries.setData(lineData)
    })

    chart.timeScale().fitContent()

    const handleResize = () => {
      if (allTickersChartRef.current) {
        chart.applyOptions({ width: allTickersChartRef.current.clientWidth })
      }
    }
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      chart.remove()
    }
  }, [allTickersData, showAllTickers])

  // Categorize for group counts
  const groupCounts = React.useMemo(() => ({
    majors: MAJORS.length,
    l1: L1_BLOCKCHAINS.length,
    l2: L2S.length,
    other: 0,
  }), [])

  return (
    <div className="w-full space-y-6">
      {/* Majors Chart */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-1">Performance - Majors</h3>
        <p className="text-sm text-gray-400 mb-4">BTC, ETH, BNB, SOL - 1Y cumulative % change</p>
        <div ref={majorsChartRef} style={{ width: '100%', height: '400px' }} />
      </div>

      {/* All Tickers Chart */}
      <div className="bg-gray-800 rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Performance - Comparison</h3>
          <button
            onClick={() => setShowAllTickers(!showAllTickers)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded transition"
          >
            {showAllTickers ? 'Hide' : 'Show'} Details
          </button>
        </div>

        {showAllTickers && (
          <>
            {/* Group Toggles */}
            <div className="mb-4 space-y-3">
              <div className="flex gap-4 flex-wrap">
                {Object.entries(groupVisibility).map(([group, visible]) => (
                  <label key={group} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={visible}
                      onChange={(e) =>
                        setGroupVisibility(group as keyof typeof groupVisibility, e.target.checked)
                      }
                      className="w-4 h-4"
                    />
                    <span className="text-sm text-gray-300 capitalize">
                      {group} ({groupCounts[group as keyof typeof groupCounts] || 0})
                    </span>
                  </label>
                ))}
              </div>

              <button
                onClick={resetPerformanceSelections}
                className="px-3 py-1 text-sm bg-gray-700 hover:bg-gray-600 text-white rounded transition"
              >
                Reset to Defaults
              </button>
            </div>

            {loadingAllTickers ? (
              <div className="flex items-center justify-center h-[400px] text-gray-400">
                Loading historical data...
              </div>
            ) : (
              <div ref={allTickersChartRef} style={{ width: '100%', height: '400px' }} />
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default PerformanceChart
