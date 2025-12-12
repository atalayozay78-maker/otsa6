
'use client'

import { useState, useEffect } from 'react'
import { Play, Zap, Terminal } from 'lucide-react'
import { Button } from 'ui.tsx'
import { Progress } from 'ui.tsx'

interface BottomPanelProps {
  progress: number
  isRunning: boolean
  logs: string[]
  onStartBacktest: () => void
  onStartOptimization: () => void
}

export function BottomPanel({ 
  progress, 
  isRunning, 
  logs, 
  onStartBacktest, 
  onStartOptimization 
}: BottomPanelProps) {
  const [mounted, setMounted] = useState(false)
  const [currentTime, setCurrentTime] = useState('')

  useEffect(() => {
    setMounted(true)
    setCurrentTime(new Date().toLocaleTimeString('tr-TR'))
  }, [logs])

  return (
    <div className="h-40 border-t border-slate-700 bg-slate-800 flex flex-col">
      {/* İlerleme ve Butonlar */}
      <div className="flex items-center justify-between p-4 border-b border-slate-700">
        <div className="flex-1 mr-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-300">
              {isRunning ? 'İşlem Devam Ediyor...' : 'Hazır'}
            </span>
            <span className="text-sm text-slate-400">{progress}%</span>
          </div>
          <Progress 
            value={progress} 
            className="w-full h-2"
          />
        </div>

        <div className="flex space-x-3">
          <Button
            onClick={onStartBacktest}
            disabled={isRunning}
            className="bg-green-600 hover:bg-green-700 text-white px-6"
          >
            <Play className="h-4 w-4 mr-2" />
            Backtest Çalıştır
          </Button>
          <Button
            onClick={onStartOptimization}
            disabled={isRunning}
            className="bg-yellow-600 hover:bg-yellow-700 text-black px-6"
          >
            <Zap className="h-4 w-4 mr-2" />
            Optimizasyonu Başlat
          </Button>
        </div>
      </div>

      {/* Log Alanı */}
      <div className="flex-1 p-4">
        <div className="flex items-center space-x-2 mb-2">
          <Terminal className="h-4 w-4 text-slate-400" />
          <span className="text-sm text-slate-400">Sistem Logları</span>
        </div>
        
        <div className="bg-slate-900 rounded p-3 h-16 overflow-y-auto font-mono text-xs">
          {mounted ? logs.map((log, index) => (
            <div key={index} className="text-green-400 mb-1">
              <span className="text-slate-500">
                [{currentTime}]
              </span>{' '}
              {log}
            </div>
          )) : null}
        </div>
      </div>
    </div>
  )
}



