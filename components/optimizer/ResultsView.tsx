"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from "recharts";

export default function ResultsView({ results, isRunning }: any) {
  if (isRunning) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-400">
        ⏳ Optimizasyon çalışıyor…
      </div>
    );
  }

  if (!results) {
    return (
      <div className="w-full h-full flex items-center justify-center text-slate-500">
        Henüz sonuç yok.
      </div>
    );
  }

  // 🔥 DÜZELTİLDİ: bestReturn mutlak değer
  const bestReturn = Number(results?.bestReturn ?? 0).toFixed(2);
  const bestWinRate = Number(results?.bestWinRate ?? 0);
  const bestSharpe = Number(results?.bestSharpe ?? 0);

  let chartData: any[] = [];

  if (Array.isArray(results?.results)) {
    chartData = results.results.map((r: any, i: number) => ({
      iteration: i + 1,
      return: Number(r.return ?? 0),
    }));
  }

  return (
    <div className="space-y-6">
      <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
        <h2 className="text-xl font-bold text-yellow-300 mb-2">
          En İyi Sonuç
        </h2>
        <p className="text-4xl font-bold text-green-400">
          ${bestReturn}
        </p>
        <div className="mt-3 flex gap-4 text-sm">
          <span className="text-slate-300">
            Win Rate: <span className="text-blue-400 font-semibold">{(bestWinRate * 100).toFixed(1)}%</span>
          </span>
          <span className="text-slate-300">
            Sharpe: <span className="text-purple-400 font-semibold">{bestSharpe.toFixed(2)}</span>
          </span>
        </div>
      </div>

      <div className="bg-slate-800 p-5 rounded-xl border border-slate-700">
        <h3 className="text-lg font-semibold text-blue-300 mb-4">
          Optimizasyon Performans Grafiği
        </h3>

        {chartData.length === 0 ? (
          <div className="text-slate-500 text-sm">
            Grafik verisi yok.
          </div>
        ) : (
          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid
                  stroke="#334155"
                  strokeDasharray="3 3"
                />
                <XAxis dataKey="iteration" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #475569" }}
                  labelStyle={{ color: "#e2e8f0" }}
                />
                <Line
                  dataKey="return"
                  type="monotone"
                  stroke="#38bdf8"
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}