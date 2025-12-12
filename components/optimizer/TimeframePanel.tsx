"use client";

export default function TimeframePanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  const timeframes = ["1m", "5m", "15m", "30m", "1h", "4h", "1d"];

  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        ⏱️ Timeframe & Date
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Trading Timeframe</label>
          <div className="grid grid-cols-4 gap-2">
            {timeframes.map((tf) => (
              <button
                key={tf}
                onClick={() => updateConfig("timeframe", tf)}
                className={`px-3 py-2 rounded-lg font-bold transition-all ${
                  config.timeframe === tf
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Higher Timeframe (Filter)</label>
          <select
            value={config.higherTimeframe}
            onChange={(e) => updateConfig("higherTimeframe", e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white"
          >
            {timeframes.map((tf) => (
              <option key={tf} value={tf}>
                {tf}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm text-slate-400 mb-2">Start Date</label>
            <input
              type="date"
              value={config.startDate}
              onChange={(e) => updateConfig("startDate", e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-2">End Date</label>
            <input
              type="date"
              value={config.endDate}
              onChange={(e) => updateConfig("endDate", e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
