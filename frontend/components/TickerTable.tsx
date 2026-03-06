'use client'

import React, { useMemo } from 'react'
import { RangeAnalysis } from '@/lib/types'
import { useDashboardStore } from '@/lib/store'
import { ChevronRight } from 'lucide-react'

interface TickerTableProps {
  tickers: RangeAnalysis[]
  onSelectTicker: (symbol: string) => void
}

export const TickerTable = React.memo(function TickerTable({
  tickers,
  onSelectTicker,
}: TickerTableProps) {
  const { sortBy, method } = useDashboardStore()

  const sortedTickers = useMemo(() => {
    const sorted = [...tickers]
    
    if (sortBy === 'duration') {
      sorted.sort((a, b) => {
        const daysA = a.bollinger?.duration_days ?? a.atr?.duration_days ?? 0
        const daysB = b.bollinger?.duration_days ?? b.atr?.duration_days ?? 0
        return daysB - daysA
      })
    } else if (sortBy === 'width') {
      sorted.sort((a, b) => {
        const widthA = a.bollinger?.bb_width_pct ?? 0
        const widthB = b.bollinger?.bb_width_pct ?? 0
        return widthB - widthA
      })
    } else if (sortBy === 'atr') {
      sorted.sort((a, b) => {
        const atrA = a.atr?.atr_pct ?? 0
        const atrB = b.atr?.atr_pct ?? 0
        return atrB - atrA
      })
    }
    
    return sorted
  }, [tickers, sortBy])

  const getMethodColor = (ticker: RangeAnalysis) => {
    const hasBollinger = ticker.bollinger?.is_ranging
    const hasATR = ticker.atr?.is_ranging
    
    if (hasBollinger && hasATR) return 'bg-zinc-800 text-zinc-300'
    if (hasBollinger) return 'bg-emerald-900 text-emerald-200'
    if (hasATR) return 'bg-amber-900 text-amber-200'
    return 'bg-zinc-800 text-zinc-300'
  }

  const getMethodLabel = (ticker: RangeAnalysis) => {
    const hasBollinger = ticker.bollinger?.is_ranging
    const hasATR = ticker.atr?.is_ranging
    
    if (hasBollinger && hasATR) return 'Both'
    if (hasBollinger) return 'BB'
    if (hasATR) return 'ATR'
    return 'N/A'
  }

  const displayTickers = sortedTickers.slice(0, 20)

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-12 gap-4 px-4 py-3 border-b border-zinc-700 text-xs font-mono text-zinc-400 sticky top-0 bg-[#0a0e27]">
        <div className="col-span-2">Symbol</div>
        <div className="col-span-2">Days</div>
        <div className="col-span-2">Method</div>
        <div className="col-span-3">Price</div>
        <div className="col-span-2 text-right">Range %</div>
      </div>

      <div className="space-y-1 overflow-y-auto max-h-96">
        {displayTickers.map((ticker) => (
          <button
            key={ticker.symbol}
            onClick={() => onSelectTicker(ticker.symbol)}
            className="w-full grid grid-cols-12 gap-4 px-4 py-2 hover:bg-zinc-900 transition-colors border-l-2 border-l-transparent hover:border-l-[#1e88e5] cursor-pointer text-sm font-mono"
          >
            <div className="col-span-2 text-left font-bold text-white">
              {ticker.symbol}
            </div>
            <div className="col-span-2 text-zinc-300">
              {ticker.bollinger?.duration_days || ticker.atr?.duration_days || '-'}
            </div>
            <div className="col-span-2">
              <span className={`px-2 py-1 rounded text-xs font-bold ${getMethodColor(ticker)}`}>
                {getMethodLabel(ticker)}
              </span>
            </div>
            <div className="col-span-3 text-right text-zinc-300">
              ${ticker.bollinger?.current_price.toFixed(4) || ticker.atr?.current_price.toFixed(4) || '-'}
            </div>
            <div className="col-span-2 text-right">
              <span className="text-emerald-400">
                {ticker.bollinger?.bb_width_pct.toFixed(1) || ticker.atr?.atr_pct.toFixed(1) || '-'}%
              </span>
            </div>
          </button>
        ))}
      </div>

      {tickers.length > 20 && (
        <div className="px-4 py-2 text-xs text-zinc-500 text-center border-t border-zinc-800">
          Showing {displayTickers.length} of {tickers.length} tickers
        </div>
      )}
    </div>
  )
})
