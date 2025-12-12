'use client';

interface OptimizationPanelProps {
  config: any;
  onConfigChange: (config: any) => void;
}

export default function OptimizationPanel({ config, onConfigChange }: OptimizationPanelProps) {
  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <h3 className="text-xl font-bold text-white mb-4">⚙️ Optimization Settings</h3>
      
      <div className="space-y-4">
        <div>
          <label className="text-gray-400 text-sm">Method</label>
          <select
            value={config.optimizationMethod}
            onChange={(e) => onConfigChange({ ...config, optimizationMethod: e.target.value })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
          >
            <option value="optuna">Optuna (AI)</option>
            <option value="grid">Grid Search</option>
            <option value="random">Random Search</option>
          </select>
        </div>

        <div>
          <label className="text-gray-400 text-sm">Trials</label>
          <input
            type="number"
            value={config.nTrials}
            onChange={(e) => onConfigChange({ ...config, nTrials: parseInt(e.target.value) })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
            min="10"
            max="500"
            step="10"
          />
        </div>

        <div>
          <label className="text-gray-400 text-sm">Timeframe</label>
          <select
            value={config.timeframe}
            onChange={(e) => onConfigChange({ ...config, timeframe: e.target.value })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
          >
            <option value="1m">1 Minute</option>
            <option value="5m">5 Minutes</option>
            <option value="15m">15 Minutes</option>
            <option value="1h">1 Hour</option>
            <option value="4h">4 Hours</option>
            <option value="1d">1 Day</option>
          </select>
        </div>

        <div>
          <label className="text-gray-400 text-sm">Start Date</label>
          <input
            type="date"
            value={config.startDate}
            onChange={(e) => onConfigChange({ ...config, startDate: e.target.value })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
          />
        </div>

        <div>
          <label className="text-gray-400 text-sm">End Date</label>
          <input
            type="date"
            value={config.endDate}
            onChange={(e) => onConfigChange({ ...config, endDate: e.target.value })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
          />
        </div>

        <div>
          <label className="text-gray-400 text-sm">Initial Balance</label>
          <input
            type="number"
            value={config.initialBalance}
            onChange={(e) => onConfigChange({ ...config, initialBalance: parseFloat(e.target.value) })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
            step="1000"
          />
        </div>
      </div>
    </div>
  );
}
