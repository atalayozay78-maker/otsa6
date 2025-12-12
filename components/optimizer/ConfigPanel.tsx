"use client";

interface ConfigPanelProps {
  config: any;
  setConfig: (config: any) => void;
}

export default function ConfigPanel({ config, setConfig }: ConfigPanelProps) {
  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4">⚙️ Configuration</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-slate-400 mb-2">Initial Balance</label>
          <input
            type="number"
            value={config.initial_balance}
            onChange={(e) => setConfig({ ...config, initial_balance: parseFloat(e.target.value) })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Leverage</label>
          <input
            type="number"
            value={config.leverage}
            onChange={(e) => setConfig({ ...config, leverage: parseInt(e.target.value) })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
          />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Market Type</label>
          <select
            value={config.market_type}
            onChange={(e) => setConfig({ ...config, market_type: e.target.value })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
          >
            <option value="spot">Spot</option>
            <option value="futures">Futures</option>
          </select>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Optimization Method</label>
          <select
            value={config.optimization_method}
            onChange={(e) => setConfig({ ...config, optimization_method: e.target.value })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
          >
            <option value="optuna">Optuna (Bayesian)</option>
            <option value="grid">Grid Search</option>
            <option value="random">Random Search</option>
          </select>
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-2">Number of Trials</label>
          <input
            type="number"
            value={config.n_trials}
            onChange={(e) => setConfig({ ...config, n_trials: parseInt(e.target.value) })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-2 text-white"
          />
        </div>
      </div>
    </div>
  );
}
