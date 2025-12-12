"use client";

import { useState, useEffect } from "react";
import { Copy, Download, Trash2 } from "lucide-react";

interface SavedStrategy {
  id: string;
  name: string;
  coin: string;
  timeframe: string;
  params: any;
  performance: {
    return: number;
    winRate: number;
    trades: number;
  };
  pinescript: string;
  createdAt: string;
}

export default function PineScriptPage() {
  const [savedStrategies, setSavedStrategies] = useState<SavedStrategy[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState<SavedStrategy | null>(null);

  useEffect(() => {
    // localStorage'dan kayıtlı stratejileri yükle
    const saved = localStorage.getItem('savedStrategies');
    if (saved) {
      setSavedStrategies(JSON.parse(saved));
    }
  }, []);

  const generatePineScript = (strategy: SavedStrategy) => {
    const p = strategy.params;
    
    return `//@version=5
strategy("${strategy.name}", overlay=true, initial_capital=1000, default_qty_type=strategy.percent_of_equity, default_qty_value=100)

// ============================================
// 📊 PARAMETERS
// ============================================
stopLoss = ${p.stop_loss || 2.5}
takeProfit = ${p.take_profit || 8.5}
trailingStop = ${p.trailing_stop_activation || 3.0}
trailingOffset = ${p.trailing_stop_offset || 1.0}

// RSI
rsiPeriod = ${p.rsi_period || 14}
rsiOversold = ${p.rsi_oversold || 30}
rsiOverbought = ${p.rsi_overbought || 70}

// MACD
macdFast = ${p.macd_fast || 12}
macdSlow = ${p.macd_slow || 26}
macdSignal = ${p.macd_signal || 9}

// EMA
emaPeriod = ${p.ema_period || 20}

// ============================================
// 📈 INDICATORS
// ============================================
rsi = ta.rsi(close, rsiPeriod)
[macdLine, signalLine, _] = ta.macd(close, macdFast, macdSlow, macdSignal)
ema = ta.ema(close, emaPeriod)

// ============================================
// 🎯 ENTRY CONDITIONS
// ============================================
longCondition = rsi < rsiOversold and macdLine > signalLine and close > ema
shortCondition = rsi > rsiOverbought and macdLine < signalLine and close < ema

// ============================================
// 📊 STRATEGY EXECUTION
// ============================================
if (longCondition)
    strategy.entry("Long", strategy.long)
    
if (shortCondition)
    strategy.entry("Short", strategy.short)

// ============================================
// 🛑 EXIT CONDITIONS
// ============================================
// Stop Loss & Take Profit
if (strategy.position_size > 0)
    strategy.exit("Exit Long", "Long", stop=strategy.position_avg_price * (1 - stopLoss/100), limit=strategy.position_avg_price * (1 + takeProfit/100), trail_offset=strategy.position_avg_price * (trailingOffset/100))

if (strategy.position_size < 0)
    strategy.exit("Exit Short", "Short", stop=strategy.position_avg_price * (1 + stopLoss/100), limit=strategy.position_avg_price * (1 - takeProfit/100), trail_offset=strategy.position_avg_price * (trailingOffset/100))

// ============================================
// 📊 PLOT
// ============================================
plot(ema, "EMA", color=color.yellow, linewidth=2)
hline(rsiOversold, "RSI Oversold", color=color.green, linestyle=hline.style_dashed)
hline(rsiOverbought, "RSI Overbought", color=color.red, linestyle=hline.style_dashed)

// ============================================
// 📈 PERFORMANCE
// ============================================
// Backtest: ${strategy.coin} ${strategy.timeframe}
// Return: ${strategy.performance.return}%
// Win Rate: ${strategy.performance.winRate}%
// Trades: ${strategy.performance.trades}
// ============================================
`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("✅ PineScript kopyalandı!");
  };

  const downloadPineScript = (strategy: SavedStrategy) => {
    const script = generatePineScript(strategy);
    const blob = new Blob([script], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${strategy.name.replace(/\s+/g, '_')}.pine`;
    a.click();
  };

  const deleteStrategy = (id: string) => {
    const updated = savedStrategies.filter(s => s.id !== id);
    setSavedStrategies(updated);
    localStorage.setItem('savedStrategies', JSON.stringify(updated));
    if (selectedStrategy?.id === id) {
      setSelectedStrategy(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-6 bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
          📊 PineScript Generator
        </h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Saved Strategies List */}
          <div className="lg:col-span-1 bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
            <h2 className="text-xl font-bold mb-4">💾 Saved Strategies</h2>
            
            {savedStrategies.length === 0 ? (
              <div className="text-center text-slate-400 py-8">
                <p>No saved strategies yet.</p>
                <p className="text-sm mt-2">Optimize and save from Advanced Optimizer!</p>
              </div>
            ) : (
              <div className="space-y-2">
                {savedStrategies.map((strategy) => (
                  <div
                    key={strategy.id}
                    onClick={() => setSelectedStrategy(strategy)}
                    className={`p-3 rounded-lg cursor-pointer transition-all ${
                      selectedStrategy?.id === strategy.id
                        ? 'bg-blue-600/20 border border-blue-500'
                        : 'bg-slate-800/50 hover:bg-slate-800 border border-slate-700'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h3 className="font-bold">{strategy.name}</h3>
                        <p className="text-xs text-slate-400">{strategy.coin} • {strategy.timeframe}</p>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteStrategy(strategy.id);
                        }}
                        className="text-red-400 hover:text-red-300"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Return:</span>
                        <span className="text-green-400 font-bold">{strategy.performance.return}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Win Rate:</span>
                        <span>{strategy.performance.winRate}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Trades:</span>
                        <span>{strategy.performance.trades}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* PineScript Code */}
          <div className="lg:col-span-2 bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
            {selectedStrategy ? (
              <>
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-bold">{selectedStrategy.name}</h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => copyToClipboard(generatePineScript(selectedStrategy))}
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg flex items-center gap-2 text-sm"
                    >
                      <Copy size={16} />
                      Copy
                    </button>
                    <button
                      onClick={() => downloadPineScript(selectedStrategy)}
                      className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg flex items-center gap-2 text-sm"
                    >
                      <Download size={16} />
                      Download
                    </button>
                  </div>
                </div>

                <pre className="bg-black/50 rounded-lg p-4 overflow-x-auto text-sm font-mono border border-slate-700 max-h-[calc(100vh-250px)] overflow-y-auto">
                  {generatePineScript(selectedStrategy)}
                </pre>
              </>
            ) : (
              <div className="text-center text-slate-400 py-20">
                <p className="text-lg">Select a strategy to view PineScript</p>
                <p className="text-sm mt-2">👈 Choose from saved strategies</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
