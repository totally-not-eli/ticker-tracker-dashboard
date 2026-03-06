'use client'

import { useEffect, useState } from 'react'

export default function Home() {
  const [tickers, setTickers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchTickers = async () => {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_BASE_URL}/tickers/ranging?days=7`
        )
        const data = await response.json()
        setTickers(data.tickers)
      } catch (error) {
        console.error('Failed to fetch tickers:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchTickers()
  }, [])

  return (
    <div className="min-h-screen bg-zinc-900">
      <nav className="border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center">
          <h1 className="text-2xl font-bold text-white">Ticker Tracker Dashboard</h1>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-2 gap-8">
          {/* Range Tracker */}
          <div className="bg-zinc-800 rounded-lg p-6 border border-zinc-700">
            <h2 className="text-xl font-semibold text-white mb-4">Ranging Tickers</h2>
            {loading ? (
              <p className="text-zinc-400">Loading...</p>
            ) : tickers.length === 0 ? (
              <p className="text-zinc-400">No ranging tickers found</p>
            ) : (
              <div className="space-y-3">
                {tickers.map((ticker: any) => (
                  <div key={ticker.symbol} className="bg-zinc-700 p-3 rounded">
                    <p className="text-white font-mono">{ticker.symbol}</p>
                    <p className="text-sm text-zinc-300">Ranging for {ticker.days} days</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Z-Score Analysis */}
          <div className="bg-zinc-800 rounded-lg p-6 border border-zinc-700">
            <h2 className="text-xl font-semibold text-white mb-4">Z-Score Analysis (vs BTC)</h2>
            <p className="text-zinc-400">Coming soon...</p>
          </div>
        </div>
      </main>
    </div>
  )
}
