"use client";

export default function RiskPanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🛡️ Risk Management
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Stop Loss Type</label>
          <div className="grid grid-cols-3 gap-2">
            {["percent", "atr", "trailing"].map((type) => (
              <button
                key={type}
                onClick={() => updateConfig("stopLossType", type)}
                className={`px-3 py-2 rounded-lg font-bold transition-all capitalize ${
                  config.stopLossType === type
                    ? "bg-red-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        {config.stopLossType === "percent" && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">
              Stop Loss % ({config.stopLossPercent}%)
            </label>
            <input
              type="range"
              min="0.5"
              max="10"
              step="0.5"
              value={config.stopLossPercent}
              onChange={(e) => updateConfig("stopLossPercent", parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        )}

        {config.stopLossType === "atr" && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">
              ATR Multiplier ({config.stopLossAtr}x)
            </label>
            <input
              type="range"
              min="0.5"
              max="5"
              step="0.5"
              value={config.stopLossAtr}
              onChange={(e) => updateConfig("stopLossAtr", parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        )}

        <div className="flex items-center justify-between bg-slate-800 rounded-lg p-3">
          <span className="text-sm">Trailing Stop</span>
          <input
            type="checkbox"
            checked={config.trailingStop}
            onChange={(e) => updateConfig("trailingStop", e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        {config.trailingStop && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">
              Trailing % ({config.trailingPercent}%)
            </label>
            <input
              type="range"
              min="0.5"
              max="5"
              step="0.5"
              value={config.trailingPercent}
              onChange={(e) => updateConfig("trailingPercent", parseFloat(e.target.value))}
              className="w-full"
            />
          </div>
        )}

        <div>
          <label className="block text-sm text-slate-400 mb-2">
            Take Profit % ({config.takeProfitPercent}%)
          </label>
          <input
            type="range"
            min="1"
            max="20"
            step="1"
            value={config.takeProfitPercent}
            onChange={(e) => updateConfig("takeProfitPercent", parseFloat(e.target.value))}
            className="w-full"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">
            Risk/Reward Ratio (1:{config.riskRewardRatio})
          </label>
          <input
            type="range"
            min="1"
            max="5"
            step="0.5"
            value={config.riskRewardRatio}
            onChange={(e) => updateConfig("riskRewardRatio", parseFloat(e.target.value))}
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
