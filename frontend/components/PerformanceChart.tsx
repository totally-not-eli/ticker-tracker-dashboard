'use client'

import React, { useEffect, useRef, useState } from 'react'
import { createChart, ColorType, IChartApi, LineData, Time, LineSeries } from 'lightweight-charts'
import { useDashboardStore } from '@/lib/store'

const MAJORS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT']
const L1_BLOCKCHAINS = [
  'ETHUSDT', 'SOLUSDT', 'AVAXUSDT', 'NEARUSDT', 'ATOMUSDT', 'DOTUSD', 'ADAUSDT'
]
const L2S = [
  'ARBITRUM', 'OPTIMISM', 'POLYGON', 'ZKUSDT', 'STARKUSDT', 'SCROLLUSDT'
]

interface PerformanceChartProps {
  data: Array<{
    symbol: string
    change24hPct: number
    timestamp: Date
  }>
}

const PerformanceChart: React.FC<PerformanceChartProps> = ({ data }) => {
  const majorsChartRef = useRef<HTMLDivElement>(null)
  const allTickersChartRef = useRef<HTMLDivElement>(null)
  const majorsApiRef = useRef<IChartApi | null>(null)
  const allTickersApiRef = useRef<IChartApi | null>(null)
  
  const { groupVisibility, setGroupVisibility, selectedTickersInGroups, resetPerformanceSelections } = useDashboardStore()
  const [showAllTickers, setShowAllTickers] = useState(false)

  // Categorize tickers
  const categorized = React.useMemo(() => {
    const byGroup: Record<string, Set<string>> = {
      majors: new Set(MAJORS),
      l1: new Set(L1_BLOCKCHAINS),
      l2: new Set(L2S),
      other: new Set(),
    }
    
    // Find all unique symbols in data
    const allSymbols = new Set(data.map(d => d.symbol))
    
    // Put uncategorized symbols in 'other'
    allSymbols.forEach(symbol => {
      if (!byGroup.majors.has(symbol) && !byGroup.l1.has(symbol) && !byGroup.l2.has(symbol)) {
        byGroup.other.add(symbol)
      }
    })
    
    return byGroup
  }, [data])

  // Create majors chart
  useEffect(() => {
    if (!majorsChartRef.current || data.length === 0) return

    const chart = createChart(majorsChartRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a1a' },
        textColor: '#d1d5db',
      },
      width: majorsChartRef.current.clientWidth,
      height: 400,
    })
    majorsApiRef.current = chart

    const colors = {
      BTCUSDT: '#f7931a',
      ETHUSDT: '#627eea',
      BNBUSDT: '#f3ba2f',
      SOLUSDT: '#14f195',
    }

    // Create line series for each major ticker
    MAJORS.forEach((symbol, idx) => {
      const majorData = data.filter(d => d.symbol === symbol)
      if (majorData.length === 0) return

      const lineData: LineData[] = majorData.map(d => ({
        time: Math.floor(d.timestamp.getTime() / 1000) as Time,
        value: d.change24hPct,
      }))

      const lineSeries = chart.addSeries(LineSeries, {
        color: colors[symbol as keyof typeof colors] || '#888',
        lineWidth: 2,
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
    if (!allTickersChartRef.current || data.length === 0 || !showAllTickers) return

    const chart = createChart(allTickersChartRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a1a' },
        textColor: '#d1d5db',
      },
      width: allTickersChartRef.current.clientWidth,
      height: 400,
    })
    allTickersApiRef.current = chart

    // Filter visible tickers based on group visibility
    const visibleTickers = new Set<string>()
    Object.entries(categorized).forEach(([group, symbols]) => {
      if (groupVisibility[group as keyof typeof groupVisibility]) {
        symbols.forEach(symbol => visibleTickers.add(symbol))
      }
    })

    // Add line series for each visible ticker
    const baseColor = 100
    let colorIdx = 0
    visibleTickers.forEach((symbol) => {
      const symbolData = data.filter(d => d.symbol === symbol)
      if (symbolData.length === 0) return

      const lineData: LineData[] = symbolData.map(d => ({
        time: Math.floor(d.timestamp.getTime() / 1000) as Time,
        value: d.change24hPct,
      }))

      // Generate color based on index
      const hue = (colorIdx * 360) / visibleTickers.size
      const color = `hsl(${hue}, 70%, 50%)`

      const lineSeries = chart.addSeries(LineSeries, {
        color,
        lineWidth: 1,
        title: symbol,
      })
      lineSeries.setData(lineData)
      colorIdx++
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
  }, [data, showAllTickers, groupVisibility, categorized])

  return (
    <div className="w-full space-y-6">
      {/* Majors Chart */}
      <div className="bg-gray-800 rounded-lg p-6">
        <h3 className="text-xl font-semibold text-white mb-4">Performance - Majors</h3>
        <p className="text-sm text-gray-400 mb-4">BTC, ETH, BNB, SOL - 24h % change</p>
        <div ref={majorsChartRef} style={{ width: '100%', height: '400px' }} />
      </div>

      {/* All Tickers Chart */}
      <div className="bg-gray-800 rounded-lg p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-semibold text-white">Performance - All Tickers</h3>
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
                      {group} ({categorized[group]?.size || 0})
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

            <div ref={allTickersChartRef} style={{ width: '100%', height: '400px' }} />
          </>
        )}
      </div>
    </div>
  )
}

export default PerformanceChart
