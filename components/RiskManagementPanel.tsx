'use client';

interface RiskManagementPanelProps {
  config: any;
  onConfigChange: (config: any) => void;
}

export default function RiskManagementPanel({ config, onConfigChange }: RiskManagementPanelProps) {
  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <h3 className="text-xl font-bold text-white mb-4">🛡️ Risk Management</h3>
      
      <div className="space-y-4">
        <div>
          <label className="text-gray-400 text-sm">Stop Loss %</label>
          <input
            type="number"
            value={config.stopLossPercent}
            onChange={(e) => onConfigChange({ ...config, stopLossPercent: parseFloat(e.target.value) })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
            step="0.5"
          />
        </div>

        <div>
          <label className="text-gray-400 text-sm">Take Profit %</label>
          <input
            type="number"
            value={config.takeProfitPercent}
            onChange={(e) => onConfigChange({ ...config, takeProfitPercent: parseFloat(e.target.value) })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
            step="0.5"
          />
        </div>

        <div>
          <label className="text-gray-400 text-sm">Leverage</label>
          <input
            type="number"
            value={config.leverage}
            onChange={(e) => onConfigChange({ ...config, leverage: parseInt(e.target.value) })}
            className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
            min="1"
            max="20"
          />
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={config.trailingStop}
            onChange={(e) => onConfigChange({ ...config, trailingStop: e.target.checked })}
            className="w-5 h-5"
          />
          <label className="text-gray-400">Trailing Stop</label>
        </div>

        {config.trailingStop && (
          <div>
            <label className="text-gray-400 text-sm">Trailing %</label>
            <input
              type="number"
              value={config.trailingPercent}
              onChange={(e) => onConfigChange({ ...config, trailingPercent: parseFloat(e.target.value) })}
              className="w-full bg-gray-800 text-white px-4 py-2 rounded-lg mt-1"
              step="0.1"
            />
          </div>
        )}
      </div>
    </div>
  );
}
