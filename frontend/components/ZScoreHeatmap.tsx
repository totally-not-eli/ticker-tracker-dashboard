'use client'

import React, { useMemo, useState } from 'react'
import { ZScoreData, Timeframe } from '@/lib/types'

interface ZScoreHeatmapProps {
  zscores: ZScoreData[]
  onSelectTicker: (symbol: string) => void
}

export const ZScoreHeatmap = React.memo(function ZScoreHeatmap({
  zscores,
  onSelectTicker,
}: ZScoreHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<string | null>(null)

  const timeframes: Timeframe[] = ['daily', 'weekly', 'monthly', 'quarterly']

  const heatmapData = useMemo(() => {
    return zscores.map((ticker) => ({
      symbol: ticker.symbol,
      daily: ticker.daily,
      weekly: ticker.weekly,
      monthly: ticker.monthly,
      quarterly: ticker.quarterly,
    }))
  }, [zscores])

  const getHeatmapColor = (zscore: number) => {
    const abs = Math.abs(zscore)
    
    // Positive extremes = red (hot)
    if (zscore > 2.5) return '#7f1d1d' // Very hot red
    if (zscore > 1.5) return '#991b1b' // Hot red
    if (zscore > 0.5) return '#dc2626' // Medium red
    
    // Neutral
    if (Math.abs(zscore) <= 0.5) return '#3f3f46' // Gray
    
    // Negative extremes = green (cold)
    if (zscore < -2.5) return '#15803d' // Very cold green
    if (zscore < -1.5) return '#166534' // Cold green
    if (zscore < -0.5) return '#22c55e' // Medium green
    
    return '#3f3f46' // Gray
  }

  const getTextColor = (zscore: number) => {
    const abs = Math.abs(zscore)
    if (abs > 1.5) return 'text-white'
    return 'text-zinc-200'
  }

  const sortedTickers = useMemo(() => {
    return heatmapData.sort((a, b) => {
      const maxA = Math.max(Math.abs(a.daily), Math.abs(a.weekly), Math.abs(a.monthly), Math.abs(a.quarterly))
      const maxB = Math.max(Math.abs(b.daily), Math.abs(b.weekly), Math.abs(b.monthly), Math.abs(b.quarterly))
      return maxB - maxA
    })
  }, [heatmapData])

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className="min-w-max">
          {/* Header */}
          <div className="grid gap-0 mb-2" style={{ gridTemplateColumns: '120px repeat(4, 80px)' }}>
            <div className="p-2 font-mono text-xs font-bold text-zinc-400">Symbol</div>
            {timeframes.map((tf) => (
              <div key={tf} className="p-2 font-mono text-xs font-bold text-zinc-400 text-center">
                {tf.charAt(0).toUpperCase() + tf.slice(1)}
              </div>
            ))}
          </div>

          {/* Heatmap Grid */}
          <div className="space-y-1 max-h-[600px] overflow-y-auto">
            {sortedTickers.map((ticker) => (
              <div
                key={ticker.symbol}
                className="grid gap-0 hover:bg-zinc-900/50 transition-colors rounded px-1"
                style={{ gridTemplateColumns: '120px repeat(4, 80px)' }}
              >
                <button
                  onClick={() => onSelectTicker(ticker.symbol)}
                  className="p-2 text-left font-mono text-sm font-bold text-white hover:text-[#1e88e5] transition-colors"
                >
                  {ticker.symbol}
                </button>

                {timeframes.map((tf) => {
                  const zscoreKey = tf as keyof typeof ticker
                  const zscore = ticker[zscoreKey] as number
                  const cellId = `${ticker.symbol}-${tf}`

                  return (
                    <div
                      key={cellId}
                      onMouseEnter={() => setHoveredCell(cellId)}
                      onMouseLeave={() => setHoveredCell(null)}
                      className="relative"
                    >
                      <button
                        onClick={() => onSelectTicker(ticker.symbol)}
                        className="w-full p-2 rounded font-mono text-sm font-bold transition-all hover:ring-2 hover:ring-[#1e88e5]"
                        style={{
                          backgroundColor: getHeatmapColor(zscore),
                        }}
                      >
                        <span className={getTextColor(zscore)}>
                          {zscore > 0 ? '+' : ''}{zscore.toFixed(1)}
                        </span>
                      </button>

                      {hoveredCell === cellId && (
                        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-zinc-900 border border-zinc-700 rounded text-xs font-mono text-white whitespace-nowrap z-50">
                          <div>{ticker.symbol}</div>
                          <div className="text-zinc-400">{tf}</div>
                          <div className="text-[#1e88e5]">Z-Score: {zscore.toFixed(2)}</div>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 text-xs font-mono text-zinc-400 pt-4 border-t border-zinc-800">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#7f1d1d' }} />
          <span>Very Hot (+2.5)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#dc2626' }} />
          <span>Hot (+0.5)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#3f3f46' }} />
          <span>Neutral</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#22c55e' }} />
          <span>Cold (-0.5)</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded" style={{ backgroundColor: '#15803d' }} />
          <span>Very Cold (-2.5)</span>
        </div>
      </div>
    </div>
  )
})
