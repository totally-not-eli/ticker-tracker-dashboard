'use client'

import React, { useMemo } from 'react'
import { ZScoreData, Timeframe } from '@/lib/types'

interface ZScoreMatrixProps {
  zscores: ZScoreData[]
  selectedTimeframe: Timeframe
  onSelectTicker: (symbol: string) => void
}

export const ZScoreMatrix = React.memo(function ZScoreMatrix({
  zscores,
  selectedTimeframe,
  onSelectTicker,
}: ZScoreMatrixProps) {
  const topScores = useMemo(() => {
    const sorted = [...zscores]
    
    const scoreKey = selectedTimeframe as keyof ZScoreData
    sorted.sort((a, b) => Math.abs(b[scoreKey] as number) - Math.abs(a[scoreKey] as number))
    
    return sorted.slice(0, 15)
  }, [zscores, selectedTimeframe])

  const getZScoreColor = (zscore: number) => {
    const abs = Math.abs(zscore)
    
    if (abs > 2.5) return 'bg-red-950 text-red-200'
    if (abs > 1.5) return 'bg-amber-950 text-amber-200'
    if (abs < -1.5) return 'bg-emerald-950 text-emerald-200'
    if (abs < -2.5) return 'bg-green-950 text-green-200'
    return 'bg-zinc-800 text-zinc-300'
  }

  const getZScoreSignColor = (zscore: number) => {
    if (zscore > 0) return 'text-red-400'
    if (zscore < 0) return 'text-green-400'
    return 'text-zinc-400'
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-7 gap-2 text-xs font-mono text-zinc-400 px-3">
        <div className="col-span-2 font-bold">Symbol</div>
        <div className="col-span-1 text-right">Daily</div>
        <div className="col-span-1 text-right">Weekly</div>
        <div className="col-span-1 text-right">Monthly</div>
        <div className="col-span-1 text-right">Quarterly</div>
        <div className="col-span-1 text-right">Price</div>
      </div>

      <div className="space-y-1 overflow-y-auto max-h-80">
        {topScores.map((score) => (
          <button
            key={score.symbol}
            onClick={() => onSelectTicker(score.symbol)}
            className="w-full grid grid-cols-7 gap-2 px-3 py-2 hover:bg-zinc-900 transition-colors border-l-2 border-l-transparent hover:border-l-[#1e88e5]"
          >
            <div className="col-span-2 text-left font-bold text-white text-sm">
              {score.symbol}
            </div>
            <div className={`col-span-1 text-right text-sm font-mono ${getZScoreSignColor(score.daily)}`}>
              {score.daily > 0 ? '+' : ''}{score.daily.toFixed(2)}
            </div>
            <div className={`col-span-1 text-right text-sm font-mono ${getZScoreSignColor(score.weekly)}`}>
              {score.weekly > 0 ? '+' : ''}{score.weekly.toFixed(2)}
            </div>
            <div className={`col-span-1 text-right text-sm font-mono ${getZScoreSignColor(score.monthly)}`}>
              {score.monthly > 0 ? '+' : ''}{score.monthly.toFixed(2)}
            </div>
            <div className={`col-span-1 text-right text-sm font-mono ${getZScoreSignColor(score.quarterly)}`}>
              {score.quarterly > 0 ? '+' : ''}{score.quarterly.toFixed(2)}
            </div>
            <div className="col-span-1 text-right text-zinc-300 text-sm">
              ${score.current_price.toFixed(4)}
            </div>
          </button>
        ))}
      </div>
    </div>
  )
})
