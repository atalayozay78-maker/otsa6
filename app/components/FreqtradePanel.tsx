'use client';

import { useState } from 'react';

interface FreqtradePanelProps {
  results: any[];
  config: any;
  entryIndicators?: any;
  exitIndicators?: any;
}

export default function FreqtradePanel({ results, config, entryIndicators, exitIndicators }: FreqtradePanelProps) {
  const [output, setOutput] = useState('');
  const [backtestRunning, setBacktestRunning] = useState(false);
  const [backtestResults, setBacktestResults] = useState<any>(null);

  const runBacktest = async () => {
    if (!results || results.length === 0) return;
    
    setBacktestRunning(true);
    setOutput('🔄 Backtest başlatılıyor...');
    
    try {
      const result = results[0];
      
      console.log('📤 Sending to Freqtrade:', {
        coin: result.coin,
        strategy: result.best_params,
        entryIndicators,
        exitIndicators,
      });
      
      const response = await fetch('/api/freqtrade/backtest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          coin: result.coin,
          strategy: result.best_params,
          timeframe: config.timeframe || '1h',
          startDate: config.startDate || '2024-01-01',
          endDate: config.endDate || '2025-12-01',
          entryIndicators: entryIndicators || {},
          exitIndicators: exitIndicators || {},
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        setBacktestResults(data.results);
        setOutput('✅ Backtest tamamlandı!');
      } else {
        setOutput(`❌ Hata: ${data.error}`);
      }
    } catch (error: any) {
      setOutput(`❌ Backtest hatası: ${error.message}`);
    } finally {
      setBacktestRunning(false);
    }
  };

  if (!results || results.length === 0) {
    return null;
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-center gap-3 mb-4">
        <span className="text-2xl">🤖</span>
        <h2 className="text-xl font-bold text-white">Freqtrade Backtest</h2>
      </div>

      <p className="text-gray-300 mb-4">
        Optimizer sonuçlarını Freqtrade ile test et (aynı mantık: 1/2 çoğunluk)
      </p>

      <button
        onClick={runBacktest}
        disabled={backtestRunning}
        className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 disabled:bg-gray-600 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
      >
        <span>{backtestRunning ? '⏳' : '📊'}</span>
        <span>{backtestRunning ? 'Running...' : 'Run Freqtrade Backtest'}</span>
      </button>

      {output && (
        <div className="mt-4 p-4 bg-gray-900 rounded-lg">
          <p className="text-sm text-green-400 mb-3">{output}</p>
          
          {backtestResults && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-gray-800 p-3 rounded">
                  <p className="text-xs text-gray-400">Total Return</p>
                  <p className="text-lg font-bold text-green-400">
                    {backtestResults.total_return?.toFixed(2)}%
                  </p>
                </div>
                <div className="bg-gray-800 p-3 rounded">
                  <p className="text-xs text-gray-400">Win Rate</p>
                  <p className="text-lg font-bold text-blue-400">
                    {backtestResults.win_rate?.toFixed(2)}%
                  </p>
                </div>
                <div className="bg-gray-800 p-3 rounded">
                  <p className="text-xs text-gray-400">Total Trades</p>
                  <p className="text-lg font-bold text-purple-400">
                    {backtestResults.total_trades}
                  </p>
                </div>
              </div>
              
              {backtestResults.sharpe_ratio && (
                <div className="bg-gray-800 p-3 rounded">
                  <p className="text-xs text-gray-400 mb-2">Sharpe Ratio</p>
                  <p className="text-lg font-bold text-yellow-400">
                    {backtestResults.sharpe_ratio?.toFixed(2)}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
