'use client'

import React from 'react'
import { LineChart, Line, ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { RangeAnalysis } from '@/lib/types'

interface PriceChartProps {
  ticker: RangeAnalysis
  type: 'bollinger' | 'atr'
}

export const PriceChart = React.memo(function PriceChart({ ticker, type }: PriceChartProps) {
  if (type === 'bollinger' && !ticker.bollinger) {
    return (
      <div className="h-64 flex items-center justify-center text-zinc-400">
        No Bollinger Band data available
      </div>
    )
  }

  if (type === 'atr' && !ticker.atr) {
    return (
      <div className="h-64 flex items-center justify-center text-zinc-400">
        No ATR data available
      </div>
    )
  }

  const bb = ticker.bollinger
  const atr = ticker.atr

  // Create mock chart data for demonstration
  const data = Array.from({ length: 30 }, (_, i) => {
    const currentPrice = type === 'bollinger' ? bb!.current_price : atr!.current_price
    const variance = (Math.random() - 0.5) * currentPrice * 0.02
    
    if (type === 'bollinger') {
      const progress = i / 30
      return {
        day: i + 1,
        price: currentPrice + variance,
        upper: bb!.upper_band - (progress * (bb!.upper_band - currentPrice) * 0.3),
        middle: bb!.middle_band,
        lower: bb!.lower_band + (progress * (currentPrice - bb!.lower_band) * 0.3),
      }
    } else {
      const progress = i / 30
      return {
        day: i + 1,
        price: currentPrice + variance,
        upper: currentPrice + (atr!.atr_value * 2) - (progress * atr!.atr_value * 0.1),
        middle: currentPrice,
        lower: currentPrice - (atr!.atr_value * 2) + (progress * atr!.atr_value * 0.1),
      }
    }
  })

  return (
    <div className="w-full h-80 bg-zinc-900 rounded border border-zinc-800 p-4">
      <div className="mb-4">
        <h3 className="text-sm font-mono font-bold text-white">
          {type === 'bollinger' ? 'Bollinger Bands' : 'ATR Analysis'}
        </h3>
        {type === 'bollinger' && bb && (
          <div className="grid grid-cols-3 gap-2 text-xs font-mono text-zinc-400 mt-2">
            <div>Width: {bb.bb_width_pct.toFixed(2)}%</div>
            <div>Ranging: {bb.is_ranging ? 'Yes' : 'No'}</div>
            <div>Days: {bb.duration_days}</div>
          </div>
        )}
        {type === 'atr' && atr && (
          <div className="grid grid-cols-3 gap-2 text-xs font-mono text-zinc-400 mt-2">
            <div>ATR: {atr.atr_pct.toFixed(2)}%</div>
            <div>Ranging: {atr.is_ranging ? 'Yes' : 'No'}</div>
            <div>Days: {atr.duration_days}</div>
          </div>
        )}
      </div>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
          <XAxis
            dataKey="day"
            stroke="#71717a"
            style={{ fontSize: '12px' }}
            tick={{ fill: '#a1a1aa' }}
          />
          <YAxis
            stroke="#71717a"
            style={{ fontSize: '12px' }}
            tick={{ fill: '#a1a1aa' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#18181b',
              border: '1px solid #27272a',
              borderRadius: '4px',
              color: '#ffffff',
              fontFamily: 'monospace',
              fontSize: '12px',
            }}
            cursor={{ stroke: '#1e88e5', strokeDasharray: '4 4' }}
          />
          <Line
            type="monotone"
            dataKey="upper"
            stroke="#f44336"
            dot={false}
            isAnimationActive={false}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <Line
            type="monotone"
            dataKey="price"
            stroke="#1e88e5"
            dot={false}
            isAnimationActive={false}
            strokeWidth={2}
          />
          <Line
            type="monotone"
            dataKey="lower"
            stroke="#4caf50"
            dot={false}
            isAnimationActive={false}
            strokeWidth={1}
            strokeDasharray="4 4"
          />
          <Line
            type="monotone"
            dataKey="middle"
            stroke="#757575"
            dot={false}
            isAnimationActive={false}
            strokeWidth={1}
            strokeDasharray="2 2"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
})
