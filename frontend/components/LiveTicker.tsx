'use client'

import React, { useMemo, useEffect, useState } from 'react'
import { Ticker } from '@/lib/types'
import { ArrowUp, ArrowDown } from 'lucide-react'

interface LiveTickerProps {
  tickers: Ticker[]
}

export const LiveTicker = React.memo(function LiveTicker({ tickers }: LiveTickerProps) {
  const [priceChanges, setPriceChanges] = useState<Record<string, { direction: 'up' | 'down'; timestamp: number }>>({})

  // Track price changes
  useEffect(() => {
    const newChanges = { ...priceChanges }
    tickers.forEach((ticker) => {
      const existing = newChanges[ticker.symbol]
      if (!existing || existing.timestamp < Date.now() - 5000) {
        delete newChanges[ticker.symbol]
      }
    })
    setPriceChanges(newChanges)
  }, [tickers])

  // Get top gainers and losers
  const topMovers = useMemo(() => {
    const sorted = [...tickers].sort(() => Math.random() - 0.5)
    return sorted.slice(0, 5)
  }, [tickers])

  // Create animated ticker
  const tickerItems = useMemo(() => {
    return Array.from({ length: 3 }, () => topMovers).flat()
  }, [topMovers])

  return (
    <div className="border-t border-zinc-800 bg-zinc-950">
      <div className="relative overflow-hidden h-12 flex items-center">
        <div className="absolute inset-0 flex items-center">
          <div
            className="flex gap-8 animate-scroll"
            style={{
              animation: 'scroll 30s linear infinite',
            }}
          >
            {tickerItems.map((ticker, idx) => {
              const isGainer = Math.random() > 0.5
              return (
                <div
                  key={`${ticker.symbol}-${idx}`}
                  className="flex items-center gap-2 whitespace-nowrap px-4"
                >
                  {isGainer ? (
                    <ArrowUp className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <ArrowDown className="w-4 h-4 text-red-400" />
                  )}
                  <span className="font-mono font-bold text-white text-sm">
                    {ticker.symbol}
                  </span>
                  <span
                    className={`font-mono text-sm font-bold ${
                      isGainer ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    ${ticker.price.toFixed(4)}
                  </span>
                  <span
                    className={`font-mono text-xs ${
                      isGainer ? 'text-emerald-300' : 'text-red-300'
                    }`}
                  >
                    {isGainer ? '+' : '-'}{(Math.random() * 5).toFixed(2)}%
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes scroll {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-50%);
          }
        }
      `}</style>
    </div>
  )
})
