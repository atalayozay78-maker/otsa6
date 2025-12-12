"use client";

export default function PositionPanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        📊 Position Settings
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Position Type</label>
          <div className="grid grid-cols-3 gap-2">
            {["long", "short", "both"].map((type) => (
              <button
                key={type}
                onClick={() => updateConfig("positionType", type)}
                className={`px-3 py-2 rounded-lg font-bold transition-all capitalize ${
                  config.positionType === type
                    ? "bg-green-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {type === "long" && "📈"}
                {type === "short" && "📉"}
                {type === "both" && "🔄"}
                {" " + type}
              </button>
            ))}
          </div>
        </div>

        {config.marketType === "futures" && (
          <>
            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Leverage: {config.leverage}x
              </label>
              <input
                type="range"
                min={config.leverageMin}
                max={config.leverageMax}
                value={config.leverage}
                onChange={(e) => updateConfig("leverage", parseInt(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-slate-400 mb-2">Min Leverage</label>
                <input
                  type="number"
                  value={config.leverageMin}
                  onChange={(e) => updateConfig("leverageMin", parseInt(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-2">Max Leverage</label>
                <input
                  type="number"
                  value={config.leverageMax}
                  onChange={(e) => updateConfig("leverageMax", parseInt(e.target.value))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>
          </>
        )}

        <div>
          <label className="block text-sm text-slate-400 mb-2">Position Sizing</label>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button
              onClick={() => updateConfig("positionSizeType", "balanced")}
              className={`px-3 py-2 rounded-lg font-bold transition-all ${
                config.positionSizeType === "balanced"
                  ? "bg-purple-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              % Balanced
            </button>
            <button
              onClick={() => updateConfig("positionSizeType", "fixed")}
              className={`px-3 py-2 rounded-lg font-bold transition-all ${
                config.positionSizeType === "fixed"
                  ? "bg-purple-600 text-white"
                  : "bg-slate-800 text-slate-400 hover:bg-slate-700"
              }`}
            >
              Fixed USDT
            </button>
          </div>

          {config.positionSizeType === "balanced" ? (
            <div>
              <label className="block text-sm text-slate-400 mb-2">
                Balance % ({config.balancedPercent}%)
              </label>
              <input
                type="range"
                min="1"
                max="100"
                value={config.balancedPercent}
                onChange={(e) => updateConfig("balancedPercent", parseInt(e.target.value))}
                className="w-full"
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm text-slate-400 mb-2">Fixed Amount (USDT)</label>
              <input
                type="number"
                value={config.fixedUsdt}
                onChange={(e) => updateConfig("fixedUsdt", parseFloat(e.target.value))}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
