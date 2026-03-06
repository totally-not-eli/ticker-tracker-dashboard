'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/Header'
import { TickerTable } from '@/components/TickerTable'
import { ZScoreMatrix } from '@/components/ZScoreMatrix'
import { ZScoreHeatmap } from '@/components/ZScoreHeatmap'
import { LiveTicker } from '@/components/LiveTicker'
import PerformanceChart from '@/components/PerformanceChart'
import { useDashboardStore } from '@/lib/store'
import { api } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'

export default function Dashboard() {
  const router = useRouter()
  const {
    tickers,
    rangingTickers,
    zscores,
    performanceData,
    loadingTickers,
    loadingRanging,
    loadingZScores,
    sortBy,
    method,
    currentTimeframe,
    isConnected,
    setTickers,
    setRangingTickers,
    setZScores,
    setPerformanceData,
    setLoadingTickers,
    setLoadingRanging,
    setLoadingZScores,
    setSortBy,
    setMethod,
    setCurrentTimeframe,
    setIsConnected,
    setLastUpdate,
  } = useDashboardStore()

  const [initialLoad, setInitialLoad] = useState(true)

  // Fetch performance data (1 year of daily klines for majors)
  useEffect(() => {
    const MAJORS = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'SOLUSDT']

    const fetchPerformance = async () => {
      try {
        const data = await api.fetchPerformanceHistory(MAJORS, 'D', 365)
        const perfData = Object.entries(data.symbols).map(([symbol, klines]) => ({
          symbol,
          klines: klines
            .map((k: string[]) => ({
              time: Math.floor(Number(k[0]) / 1000),
              open: Number(k[1]),
              high: Number(k[2]),
              low: Number(k[3]),
              close: Number(k[4]),
              volume: Number(k[5]),
            }))
            .sort((a, b) => a.time - b.time),
        }))
        setPerformanceData(perfData)
      } catch (error) {
        console.error('Failed to fetch performance data:', error)
      }
    }

    if (initialLoad) {
      fetchPerformance()
    }
  }, [initialLoad, setPerformanceData])

  // Fetch ticker list
  useEffect(() => {
    const fetchTickers = async () => {
      try {
        setLoadingTickers(true)
        const data = await api.fetchTickerList()
        setTickers(data.tickers)
      } catch (error) {
        console.error('Failed to fetch tickers:', error)
      } finally {
        setLoadingTickers(false)
      }
    }

    if (initialLoad) {
      fetchTickers()
      const interval = setInterval(fetchTickers, 30000)
      return () => clearInterval(interval)
    }
  }, [initialLoad, setTickers, setLoadingTickers])

  // Fetch ranging tickers
  useEffect(() => {
    const fetchRanging = async () => {
      try {
        setLoadingRanging(true)
        const data = await api.fetchTickerRanging(sortBy, method)
        setRangingTickers(data.tickers)
        setLastUpdate(new Date())
      } catch (error) {
        console.error('Failed to fetch ranging tickers:', error)
      } finally {
        setLoadingRanging(false)
      }
    }

    if (initialLoad) {
      fetchRanging()
      const interval = setInterval(fetchRanging, 30000)
      return () => clearInterval(interval)
    }
  }, [initialLoad, sortBy, method, setRangingTickers, setLoadingRanging, setLastUpdate])

  // Fetch Z-scores
  useEffect(() => {
    const fetchZScores = async () => {
      try {
        setLoadingZScores(true)
        const data = await api.fetchZScores(currentTimeframe)
        setZScores(data.tickers)
        setLastUpdate(new Date())
      } catch (error) {
        console.error('Failed to fetch Z-scores:', error)
      } finally {
        setLoadingZScores(false)
      }
    }

    if (initialLoad) {
      fetchZScores()
      const interval = setInterval(fetchZScores, 30000)
      return () => clearInterval(interval)
    }
  }, [initialLoad, currentTimeframe, setZScores, setLoadingZScores, setLastUpdate])

  // Initialize data once
  useEffect(() => {
    if (initialLoad) {
      setInitialLoad(false)
      setIsConnected(true)
    }
  }, [initialLoad, setIsConnected])

  // Handle ticker selection
  const handleSelectTicker = (symbol: string) => {
    router.push(`/ticker/${symbol}`)
  }

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <Header />

      <main className="max-w-full overflow-x-auto">
        {/* Performance Comparison Charts */}
        {performanceData.length > 0 && (
          <div className="p-6 border-b border-zinc-800">
            <PerformanceChart data={performanceData} />
          </div>
        )}

        {/* Top panels: Ranging Tickers + Z-Score Leaders */}
        <div className="grid grid-cols-2 gap-0 border-b border-zinc-800">
          {/* Panel 1: Ranging Tickers */}
          <div className="border-r border-zinc-800 p-6 min-h-96">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-white font-mono mb-3">RANGING TICKERS</h2>
              
              {/* Controls */}
              <div className="flex flex-col gap-2 text-xs font-mono">
                <div className="space-y-1">
                  <label className="text-zinc-400">Sort By:</label>
                  <div className="flex gap-2">
                    {(['duration', 'width', 'atr'] as const).map((option) => (
                      <button
                        key={option}
                        onClick={() => setSortBy(option)}
                        className={`px-3 py-1 rounded transition-colors ${
                          sortBy === option
                            ? 'bg-[#1e88e5] text-white'
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        {option.charAt(0).toUpperCase() + option.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-zinc-400">Method:</label>
                  <div className="flex gap-2">
                    {(['all', 'bollinger', 'atr'] as const).map((option) => (
                      <button
                        key={option}
                        onClick={() => setMethod(option)}
                        className={`px-3 py-1 rounded transition-colors text-xs ${
                          method === option
                            ? 'bg-[#1e88e5] text-white'
                            : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                        }`}
                      >
                        {option === 'bollinger' ? 'BB' : option === 'atr' ? 'ATR' : 'All'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {loadingRanging ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" />
              </div>
            ) : rangingTickers.length > 0 ? (
              <TickerTable tickers={rangingTickers} onSelectTicker={handleSelectTicker} />
            ) : (
              <div className="text-zinc-400 text-sm">No ranging tickers found</div>
            )}
          </div>

          {/* Panel 2: Z-Score Leaders */}
          <div className="p-6 min-h-96">
            <div className="mb-4">
              <h2 className="text-lg font-bold text-white font-mono mb-3">Z-SCORE LEADERS</h2>
              
              {/* Timeframe tabs */}
              <div className="flex gap-2 text-xs font-mono">
                {(['daily', 'weekly', 'monthly', 'quarterly'] as const).map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setCurrentTimeframe(tf)}
                    className={`px-3 py-1 rounded transition-colors ${
                      currentTimeframe === tf
                        ? 'bg-[#1e88e5] text-white'
                        : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700'
                    }`}
                  >
                    {tf.charAt(0).toUpperCase() + tf.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {loadingZScores ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" />
              </div>
            ) : zscores.length > 0 ? (
              <ZScoreMatrix
                zscores={zscores}
                selectedTimeframe={currentTimeframe}
                onSelectTicker={handleSelectTicker}
              />
            ) : (
              <div className="text-zinc-400 text-sm">No Z-score data available</div>
            )}
          </div>
        </div>

        {/* Panel 3: Full Z-Score Heatmap */}
        <div className="p-6 border-b border-zinc-800">
          <h2 className="text-lg font-bold text-white font-mono mb-4">Z-SCORE HEATMAP</h2>
          
          {loadingZScores ? (
            <div className="flex items-center justify-center h-96">
              <Loader2 className="w-6 h-6 text-zinc-400 animate-spin" />
            </div>
          ) : zscores.length > 0 ? (
            <ZScoreHeatmap zscores={zscores} onSelectTicker={handleSelectTicker} />
          ) : (
            <div className="text-zinc-400 text-sm">No Z-score data available</div>
          )}
        </div>

        {/* Panel 4: Live Ticker Feed */}
        {tickers.length > 0 && <LiveTicker tickers={tickers} />}
      </main>
    </div>
  )
}
