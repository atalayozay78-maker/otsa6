'use client';

import { X, TrendingUp, Award, BarChart3 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from 'recharts';

interface OptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  result: any;
  symbol: string;
}

export function OptimizationModal({ isOpen, onClose, result, symbol }: OptimizationModalProps) {
  console.log("🔥 OptimizationModal RENDER - isOpen:", isOpen, "result:", result);

  if (!isOpen || !result) {
    console.log("❌ Modal kapalı veya result yok");
    return null;
  }

  const safeResults = Array.isArray(result.results) ? result.results : [];
  const sorted = safeResults.filter((r) => typeof r.return === 'number');
  const top5 = sorted.sort((a: any, b: any) => b.return - a.return).slice(0, 5);

  const safeBestReturn = Number(result.best_return ?? 0);
  const safeBestWinRate = Number(result.best_win_rate ?? 0);
  const safeBestDrawdown = Number(result.best_drawdown ?? 0);
  const safeBestSharpe = Number(result.best_sharpe ?? 0);

  const chartData = sorted.map((r: any, idx: number) => ({
    iteration: idx + 1,
    return: Number(r.return ?? 0)
  }));

  console.log("✅ Modal render ediliyor - Top 5:", top5.length);

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80"
      onClick={onClose}
    >
      <div 
        className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-slate-900 text-white border border-slate-700 rounded-lg p-6"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* HEADER */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2">
            <Award className="h-6 w-6 text-yellow-500" />
            <h2 className="text-2xl font-bold">Optimizasyon Sonuçları — {symbol}</h2>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-slate-800 rounded-lg transition"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* BEST RESULT */}
        <div className="bg-gradient-to-r from-yellow-500/20 to-orange-500/20 p-6 rounded-lg border border-yellow-500/40 mb-6">
          <div className="flex items-center space-x-2 mb-4">
            <TrendingUp className="h-5 w-5 text-yellow-300" />
            <h3 className="text-lg font-semibold">En İyi Sonuç</h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div>
              <p className="text-sm text-slate-300">Getiri</p>
              <p className="text-3xl font-bold text-green-400">
                ${safeBestReturn.toFixed(2)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-300">Win Rate</p>
              <p className="text-3xl font-bold text-blue-400">
                {safeBestWinRate.toFixed(1)}%
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-300">Drawdown</p>
              <p className="text-3xl font-bold text-red-400">
                ${safeBestDrawdown.toFixed(2)}
              </p>
            </div>

            <div>
              <p className="text-sm text-slate-300">Sharpe Ratio</p>
              <p className="text-3xl font-bold text-purple-400">
                {safeBestSharpe.toFixed(2)}
              </p>
            </div>
          </div>

          {/* BEST PARAMS */}
          <div>
            <p className="text-sm text-slate-300 mb-2">En İyi Parametreler</p>
            {result.best_params ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {Object.entries(result.best_params).map(([key, value]) => (
                  <div key={key} className="flex justify-between text-sm bg-slate-800/50 p-2 rounded">
                    <span className="text-slate-400">{key}:</span>
                    <span className="font-semibold">{JSON.stringify(value)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-slate-500 text-sm">Parametre bulunamadı.</p>
            )}
          </div>
        </div>

        {/* TOP 5 RESULTS */}
        <div className="mb-6">
          <div className="flex items-center space-x-2 mb-3">
            <BarChart3 className="h-5 w-5 text-blue-400" />
            <h3 className="text-lg font-semibold">En İyi 5 Sonuç</h3>
          </div>

          {top5.length === 0 ? (
            <p className="text-slate-400 text-sm">Gösterilecek sonuç yok.</p>
          ) : (
            <div className="space-y-3">
              {top5.map((res: any, idx: number) => {
                const safeReturn = Number(res.return ?? 0);
                const safeWinRate = Number(res.winRate ?? 0);

                return (
                  <div
                    key={idx}
                    className="bg-slate-800 p-4 rounded-lg flex items-center justify-between border border-slate-700"
                  >
                    <div className="flex items-center space-x-4">
                      <div className="bg-slate-700 rounded-full w-8 h-8 flex items-center justify-center font-bold">
                        {idx + 1}
                      </div>

                      <div className="space-y-1">
                        <div className="flex space-x-4 text-sm">
                          <span className="text-slate-300">
                            WinRate: <span className="font-semibold text-white">{(safeWinRate * 100).toFixed(1)}%</span>
                          </span>
                          <span className="text-slate-300">
                            Trades: <span className="font-semibold text-white">{res.trades}</span>
                          </span>
                          <span className="text-slate-300">
                            Sharpe: <span className="font-semibold text-white">{Number(res.sharpe ?? 0).toFixed(2)}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div
                      className={`text-lg font-bold ${
                        safeReturn >= 0 ? 'text-green-400' : 'text-red-400'
                      }`}
                    >
                      {safeReturn >= 0 ? '+' : ''}${safeReturn.toFixed(2)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* PERFORMANCE CHART */}
        <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 mb-6">
          <h3 className="text-lg font-semibold text-blue-300 mb-4 flex items-center space-x-2">
            <BarChart3 className="h-5 w-5 text-blue-400" />
            <span>Optimizasyon Performans Grafiği</span>
          </h3>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="iteration" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #475569" }}
                  labelStyle={{ color: "#e2e8f0" }}
                  itemStyle={{ color: "#38bdf8" }}
                />
                <Line type="monotone" dataKey="return" stroke="#38bdf8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CLOSE BUTTON */}
        <button
          onClick={onClose}
          className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-3 rounded-lg transition"
        >
          Kapat
        </button>
      </div>
    </div>
  );
}