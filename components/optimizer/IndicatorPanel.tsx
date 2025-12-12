"use client";

interface IndicatorPanelProps {
  indicators: any;
  setIndicators: (indicators: any) => void;
}

export default function IndicatorPanel({ indicators, setIndicators }: IndicatorPanelProps) {
  const availableIndicators = [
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
    setIndicators({
      ...indicators,
      [key]: {
        enabled: !indicators[key]?.enabled,
      },
    });
  };

  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4">📊 Indicators</h3>
      <div className="grid grid-cols-2 gap-3">
        {availableIndicators.map((ind) => (
          <button
            key={ind.key}
            onClick={() => toggleIndicator(ind.key)}
            className={`p-4 rounded-lg border-2 transition-all ${
              indicators[ind.key]?.enabled
                ? "bg-blue-600 border-blue-500 text-white"
                : "bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600"
            }`}
          >
            <div className="text-2xl mb-1">{ind.icon}</div>
            <div className="text-sm font-bold">{ind.name}</div>
          </button>
        ))}
      </div>
      <div className="mt-4 text-sm text-slate-400">
        {Object.keys(indicators).filter((k) => indicators[k]?.enabled).length} indicators selected
      </div>
    </div>
  );
}
