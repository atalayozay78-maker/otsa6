'use client';

interface CoinPanelProps {
  selectedCoins: string[];
  onCoinsChange: (coins: string[]) => void;
}

const POPULAR_COINS = [
  'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'XRPUSDT', 'ADAUSDT',
  'DOGEUSDT', 'SOLUSDT', 'DOTUSDT', 'MATICUSDT', 'LTCUSDT',
  'AVAXUSDT', 'LINKUSDT', 'UNIUSDT', 'ATOMUSDT', 'ETCUSDT'
];

export default function CoinPanel({ selectedCoins, onCoinsChange }: CoinPanelProps) {
  const toggleCoin = (coin: string) => {
    if (selectedCoins.includes(coin)) {
      onCoinsChange(selectedCoins.filter(c => c !== coin));
    } else {
      onCoinsChange([...selectedCoins, coin]);
    }
  };

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <h3 className="text-xl font-bold text-white mb-4">🪙 Select Coins</h3>
      <div className="grid grid-cols-2 gap-2">
        {POPULAR_COINS.map(coin => (
          <button
            key={coin}
            onClick={() => toggleCoin(coin)}
            className={`px-4 py-2 rounded-lg font-medium transition-all ${
              selectedCoins.includes(coin)
                ? 'bg-blue-600 text-white'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
            }`}
          >
            {coin.replace('USDT', '')}
          </button>
        ))}
      </div>
      <div className="mt-4 text-sm text-gray-400">
        Selected: {selectedCoins.length} coins
      </div>
    </div>
  );
}
