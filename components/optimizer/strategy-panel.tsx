"use client";

interface StrategyPanelProps {
  config: any;
  updateConfig: (key: string, value: any) => void;
}

export function StrategyPanel({ config, updateConfig }: StrategyPanelProps) {
  if (!config) return null;
  
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🎯 Strategy Configuration
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Strategy Type</label>
          <div className="grid grid-cols-3 gap-2">
            {["trend", "mean_reversion", "breakout"].map((type) => (
              <button
                key={type}
                onClick={() => updateConfig("strategyType", type)}
                className={`px-3 py-2 rounded-lg font-bold transition-all capitalize ${
                  config.strategyType === type
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {type.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">
            Entry Conditions
          </label>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={config.useRSI || false}
                onChange={(e) => updateConfig("useRSI", e.target.checked)}
                className="w-4 h-4"
              />
              Use RSI
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={config.useMACD || false}
                onChange={(e) => updateConfig("useMACD", e.target.checked)}
                className="w-4 h-4"
              />
              Use MACD
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={config.useBB || false}
                onChange={(e) => updateConfig("useBB", e.target.checked)}
                className="w-4 h-4"
              />
              Use Bollinger Bands
            </label>
          </div>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">
            Exit Strategy
          </label>
          <div className="grid grid-cols-2 gap-2">
            {["fixed", "trailing", "indicator"].map((type) => (
              <button
                key={type}
                onClick={() => updateConfig("exitStrategy", type)}
                className={`px-3 py-2 rounded-lg font-bold text-sm transition-all capitalize ${
                  config.exitStrategy === type
                    ? "bg-purple-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-slate-800 rounded-lg p-4 text-sm text-slate-400">
          <p className="font-bold text-white mb-2">ℹ️ Strategy Info:</p>
          {config.strategyType === "trend" && (
            <p>📈 Trend following - Follows market momentum</p>
          )}
          {config.strategyType === "mean_reversion" && (
            <p>📊 Mean reversion - Trades oversold/overbought levels</p>
          )}
          {config.strategyType === "breakout" && (
            <p>🚀 Breakout - Trades price breakouts from ranges</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default StrategyPanel;
