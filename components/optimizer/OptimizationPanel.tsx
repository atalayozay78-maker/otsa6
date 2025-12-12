"use client";

export default function OptimizationPanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🤖 Optimization Method
      </h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Method</label>
          <div className="grid grid-cols-3 gap-2">
            {["optuna", "grid", "ai"].map((method) => (
              <button
                key={method}
                onClick={() => updateConfig("optimizationMethod", method)}
                className={`px-3 py-2 rounded-lg font-bold transition-all uppercase ${
                  config.optimizationMethod === method
                    ? "bg-purple-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {method === "optuna" && "🔬"}
                {method === "grid" && "📊"}
                {method === "ai" && "🤖"}
                {" " + method}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">
            Number of Trials ({config.nTrials})
          </label>
          <input
            type="range"
            min="10"
            max="1000"
            step="10"
            value={config.nTrials}
            onChange={(e) => updateConfig("nTrials", parseInt(e.target.value))}
            className="w-full"
          />
        </div>

        <div className="bg-slate-800 rounded-lg p-4 text-sm text-slate-400">
          <p className="font-bold text-white mb-2">ℹ️ Method Info:</p>
          {config.optimizationMethod === "optuna" && (
            <p>Bayesian optimization - Smart parameter search</p>
          )}
          {config.optimizationMethod === "grid" && (
            <p>Grid search - Tests all combinations</p>
          )}
          {config.optimizationMethod === "ai" && (
            <p>AI-based - Uses ML to suggest best parameters</p>
          )}
        </div>
      </div>
    </div>
  );
}
