"use client";

export default function EntryIndicatorPanel({ config, updateConfig }: any) {
  if (!config) return null;
  
  const indicators = [
    { key: "rsi", name: "RSI", icon: "📊" },
    { key: "macd", name: "MACD", icon: "📈" },
    { key: "bb", name: "Bollinger Bands", icon: "📉" },
    { key: "ema", name: "EMA", icon: "〰️" },
    { key: "sma", name: "SMA", icon: "➰" },
    { key: "stoch", name: "Stochastic", icon: "🎲" },
    { key: "adx", name: "ADX", icon: "💪" },
    { key: "atr", name: "ATR", icon: "📏" },
    { key: "obv", name: "OBV", icon: "📦" },
    { key: "vwap", name: "VWAP", icon: "⚖️" },
    { key: "ichimoku", name: "Ichimoku", icon: "☁️" },
    { key: "supertrend", name: "SuperTrend", icon: "🚀" },
  ];

  const toggleIndicator = (key: string) => {
    updateConfig("entryIndicators", {
      ...config.entryIndicators,
      [key]: {
        enabled: !config.entryIndicators[key]?.enabled,
      },
    });
  };

  const selectedCount = Object.keys(config.entryIndicators || {}).filter(
    (k) => config.entryIndicators[k]?.enabled
  ).length;

  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🎯 Entry Indicators
        <span className="ml-auto text-sm bg-green-600 px-3 py-1 rounded-full">
          {selectedCount} selected
        </span>
      </h3>
      <div className="grid grid-cols-2 gap-3 max-h-96 overflow-y-auto">
        {indicators.map((ind) => (
          <button
            key={ind.key}
            onClick={() => toggleIndicator(ind.key)}
            className={`p-4 rounded-lg border-2 transition-all ${
              config.entryIndicators?.[ind.key]?.enabled
                ? "bg-green-600 border-green-500 text-white"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600"
            }`}
          >
            <div className="text-2xl mb-1">{ind.icon}</div>
            <div className="text-sm font-bold">{ind.name}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
