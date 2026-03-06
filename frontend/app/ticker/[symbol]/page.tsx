'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { TickerAnalysis } from '@/lib/types'
import { Header } from '@/components/Header'
import { PriceChart } from '@/components/PriceChart'
import { ArrowLeft, Loader2 } from 'lucide-react'

export default function TickerDetailPage() {
  const params = useParams()
  const router = useRouter()
  const symbol = params.symbol as string

  const [analysis, setAnalysis] = useState<TickerAnalysis | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchAnalysis = async () => {
      try {
        setLoading(true)
        const data = await api.fetchAnalysis(symbol)
        setAnalysis(data)
        setError(null)
      } catch (err) {
        console.error('Failed to fetch analysis:', err)
        setError('Failed to load ticker data. Please try again.')
      } finally {
        setLoading(false)
      }
    }

    if (symbol) {
      fetchAnalysis()
      const interval = setInterval(fetchAnalysis, 30000)
      return () => clearInterval(interval)
    }
  }, [symbol])

  return (
    <div className="min-h-screen bg-[#0a0e27]">
      <Header />

      <main className="max-w-6xl mx-auto px-6 py-8">
        {/* Header with back button */}
        <div className="mb-8 flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-[#1e88e5] hover:text-[#2196f3] transition-colors font-mono text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <Loader2 className="w-8 h-8 text-zinc-400 animate-spin" />
          </div>
        ) : error ? (
          <div className="bg-red-950 border border-red-800 rounded p-6 text-red-200">
            {error}
          </div>
        ) : analysis ? (
          <>
            {/* Ticker header */}
            <div className="mb-8 border-b border-zinc-800 pb-6">
              <div className="flex items-end justify-between mb-4">
                <div>
                  <h1 className="text-4xl font-bold text-white font-mono mb-2">
                    {analysis.symbol}
                  </h1>
                  <p className="text-2xl font-mono text-[#1e88e5]">
                    ${analysis.current_price.toFixed(4)}
                  </p>
                </div>
              </div>

              {/* Key metrics grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {/* Bollinger Bands */}
                <div className="bg-zinc-900 border border-zinc-800 rounded p-4">
                  <h3 className="text-xs font-mono text-zinc-400 mb-2">BOLLINGER BANDS</h3>
                  <div className="space-y-1 text-sm font-mono">
                    <div className="text-white">
                      Ranging: <span className={analysis.range_analysis.bollinger.is_ranging ? 'text-emerald-400' : 'text-red-400'}>
                        {analysis.range_analysis.bollinger.is_ranging ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="text-zinc-300">Duration: {analysis.range_analysis.bollinger.duration_days}d</div>
                    <div className="text-zinc-300">Width: {analysis.range_analysis.bollinger.bb_width_pct.toFixed(2)}%</div>
                  </div>
                </div>

                {/* ATR */}
                <div className="bg-zinc-900 border border-zinc-800 rounded p-4">
                  <h3 className="text-xs font-mono text-zinc-400 mb-2">ATR ANALYSIS</h3>
                  <div className="space-y-1 text-sm font-mono">
                    <div className="text-white">
                      Ranging: <span className={analysis.range_analysis.atr.is_ranging ? 'text-emerald-400' : 'text-red-400'}>
                        {analysis.range_analysis.atr.is_ranging ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="text-zinc-300">Duration: {analysis.range_analysis.atr.duration_days}d</div>
                    <div className="text-zinc-300">ATR: {analysis.range_analysis.atr.atr_pct.toFixed(2)}%</div>
                  </div>
                </div>

                {/* Z-Score Daily */}
                <div className="bg-zinc-900 border border-zinc-800 rounded p-4">
                  <h3 className="text-xs font-mono text-zinc-400 mb-2">Z-SCORE DAILY</h3>
                  <div className={`text-2xl font-bold font-mono ${
                    analysis.zscore_analysis.daily > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {analysis.zscore_analysis.daily > 0 ? '+' : ''}{analysis.zscore_analysis.daily.toFixed(2)}
                  </div>
                </div>

                {/* Z-Score Weekly */}
                <div className="bg-zinc-900 border border-zinc-800 rounded p-4">
                  <h3 className="text-xs font-mono text-zinc-400 mb-2">Z-SCORE WEEKLY</h3>
                  <div className={`text-2xl font-bold font-mono ${
                    analysis.zscore_analysis.weekly > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {analysis.zscore_analysis.weekly > 0 ? '+' : ''}{analysis.zscore_analysis.weekly.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            {/* Charts section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <div className="border border-zinc-800 rounded overflow-hidden">
                <PriceChart ticker={analysis.range_analysis} type="bollinger" />
              </div>
              <div className="border border-zinc-800 rounded overflow-hidden">
                <PriceChart ticker={analysis.range_analysis} type="atr" />
              </div>
            </div>

            {/* All Z-Scores */}
            <div className="bg-zinc-900 border border-zinc-800 rounded p-6">
              <h2 className="text-lg font-bold text-white font-mono mb-4">ALL TIMEFRAMES</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                <div>
                  <div className="text-xs font-mono text-zinc-400 mb-2">DAILY</div>
                  <div className={`text-3xl font-bold font-mono ${
                    analysis.zscore_analysis.daily > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {analysis.zscore_analysis.daily > 0 ? '+' : ''}{analysis.zscore_analysis.daily.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-mono text-zinc-400 mb-2">WEEKLY</div>
                  <div className={`text-3xl font-bold font-mono ${
                    analysis.zscore_analysis.weekly > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {analysis.zscore_analysis.weekly > 0 ? '+' : ''}{analysis.zscore_analysis.weekly.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-mono text-zinc-400 mb-2">MONTHLY</div>
                  <div className={`text-3xl font-bold font-mono ${
                    analysis.zscore_analysis.monthly > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {analysis.zscore_analysis.monthly > 0 ? '+' : ''}{analysis.zscore_analysis.monthly.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-mono text-zinc-400 mb-2">QUARTERLY</div>
                  <div className={`text-3xl font-bold font-mono ${
                    analysis.zscore_analysis.quarterly > 0 ? 'text-red-400' : 'text-emerald-400'
                  }`}>
                    {analysis.zscore_analysis.quarterly > 0 ? '+' : ''}{analysis.zscore_analysis.quarterly.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </main>
    </div>
  )
}
