"use client";

export default function FilterPanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🔍 Filters & Costs
      </h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between bg-slate-800 rounded-lg p-3">
          <span className="text-sm">Multi-Timeframe Filter</span>
          <input
            type="checkbox"
            checked={config.multiTimeframeFilter}
            onChange={(e) => updateConfig("multiTimeframeFilter", e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        <div className="flex items-center justify-between bg-slate-800 rounded-lg p-3">
          <span className="text-sm">Volume Filter</span>
          <input
            type="checkbox"
            checked={config.volumeFilter}
            onChange={(e) => updateConfig("volumeFilter", e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        {config.volumeFilter && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">Min Volume (USDT)</label>
            <input
              type="number"
              value={config.minVolume}
              onChange={(e) => updateConfig("minVolume", parseFloat(e.target.value))}
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
            />
          </div>
        )}

        <div className="flex items-center justify-between bg-slate-800 rounded-lg p-3">
          <span className="text-sm">Correlation Filter</span>
          <input
            type="checkbox"
            checked={config.correlationFilter}
            onChange={(e) => updateConfig("correlationFilter", e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        {config.correlationFilter && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">
              Max Correlation ({config.maxCorrelation})
            </label>
            <input
              type="range"
              min="0.1"
              max="1"
              step="0.1"
              value={config.maxCorrelation}
              onChange={(e) => updateConfig("maxCorrelation", parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        )}

        <div>
          <label className="block text-sm text-slate-400 mb-2">Slippage (%)</label>
          <input
            type="number"
            step="0.01"
            value={config.slippage}
            onChange={(e) => updateConfig("slippage", parseFloat(e.target.value))}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Commission (%)</label>
          <input
            type="number"
            step="0.01"
            value={config.commission}
            onChange={(e) => updateConfig("commission", parseFloat(e.target.value))}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
          />
        </div>
      </div>
    </div>
  );
}
