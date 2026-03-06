'use client'

import { useDashboardStore } from '@/lib/store'
import { Activity } from 'lucide-react'

export function Header() {
  const { isConnected, lastUpdate } = useDashboardStore()

  const getTimeSinceUpdate = () => {
    if (!lastUpdate) return 'Never'
    
    const now = new Date()
    const diff = Math.floor((now.getTime() - lastUpdate.getTime()) / 1000)
    
    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    return `${Math.floor(diff / 3600)}h ago`
  }

  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-[#0a0e27]">
      <div className="max-w-full px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <Activity className="w-6 h-6 text-[#1e88e5]" />
            <h1 className="text-xl font-bold text-white font-mono">TICKER TRACKER</h1>
          </div>
        </div>

        <div className="flex items-center gap-6 text-sm font-mono">
          <div className="flex items-center gap-2">
            <span className="text-zinc-400">Status:</span>
            <div className="flex items-center gap-2">
              <div
                className={`w-2 h-2 rounded-full animate-pulse ${
                  isConnected ? 'bg-[#4caf50]' : 'bg-[#f44336]'
                }`}
              />
              <span className="text-white">
                {isConnected ? 'Live' : 'Disconnected'}
              </span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-zinc-400">
            <span>Last Update:</span>
            <span className="text-white">{getTimeSinceUpdate()}</span>
          </div>
        </div>
      </div>
    </header>
  )
}
