'use client';

interface IndicatorPanelProps {
  title: string;
  indicators: any;
  onIndicatorsChange: (indicators: any) => void;
}

export default function IndicatorPanel({ title, indicators, onIndicatorsChange }: IndicatorPanelProps) {
  const toggleIndicator = (key: string) => {
    onIndicatorsChange({
      ...indicators,
      [key]: { ...indicators[key], enabled: !indicators[key].enabled }
    });
  };

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <h3 className="text-xl font-bold text-white mb-4">📊 {title}</h3>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {Object.entries(indicators).map(([key, value]: [string, any]) => (
          <button
            key={key}
            onClick={() => toggleIndicator(key)}
            className={`px-4 py-3 rounded-lg font-medium transition-all ${
              value.enabled
                ? 'bg-green-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            {key.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  );
}
