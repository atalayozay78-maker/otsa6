"use client";

export default function MarketPanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🏪 Market Settings
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Market Type</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => updateConfig("marketType", "spot")}
              className={`px-4 py-3 rounded-lg font-bold transition-all ${
                config.marketType === "spot"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              💰 Spot
            </button>
            <button
              onClick={() => updateConfig("marketType", "futures")}
              className={`px-4 py-3 rounded-lg font-bold transition-all ${
                config.marketType === "futures"
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              🚀 Futures
            </button>
          </div>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Initial Balance (USDT)</label>
          <input
            type="number"
            value={config.initialBalance}
            onChange={(e) => updateConfig("initialBalance", parseFloat(e.target.value))}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white"
          />
        </div>
      </div>
    </div>
  );
}
