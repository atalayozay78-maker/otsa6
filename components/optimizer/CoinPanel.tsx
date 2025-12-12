"use client";

import { useState, useEffect } from "react";

export default function CoinPanel({ config, updateConfig }: any) {
  const [allCoins, setAllCoins] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filteredCoins, setFilteredCoins] = useState<string[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);

  useEffect(() => {
    fetch("https://api.binance.com/api/v3/exchangeInfo")
      .then((res) => res.json())
      .then((data) => {
        const usdtPairs = data.symbols
          .filter((s: any) => s.symbol.endsWith("USDT") && s.status === "TRADING")
          .map((s: any) => s.symbol)
          .sort();
        setAllCoins(usdtPairs);
        setFilteredCoins(usdtPairs.slice(0, 50));
      });
  }, []);

  useEffect(() => {
    if (searchQuery) {
      const filtered = allCoins
        .filter((coin) => coin.toLowerCase().includes(searchQuery.toLowerCase()))
        .slice(0, 50);
      setFilteredCoins(filtered);
    } else {
      setFilteredCoins(allCoins.slice(0, 50));
    }
  }, [searchQuery, allCoins]);

  const toggleCoin = (coin: string) => {
    const selectedCoins = config?.selectedCoins || [];
    if (selectedCoins.includes(coin)) {
      updateConfig("selectedCoins", selectedCoins.filter((c: string) => c !== coin));
    } else {
      updateConfig("selectedCoins", [...selectedCoins, coin]);
    }
  };

  const selectAll = () => {
    updateConfig("selectedCoins", filteredCoins);
    setShowDropdown(false);
  };

  const clearAll = () => {
    updateConfig("selectedCoins", []);
  };

  const popularCoins = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT", "ADAUSDT"];
  const selectedCoins = config?.selectedCoins || [];

  return (
    <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
      <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
        🪙 Coins
        <span className="ml-auto text-sm bg-blue-600 px-3 py-1 rounded-full">
          {selectedCoins.length} / {allCoins.length}
        </span>
      </h3>

      <div className="space-y-3">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setShowDropdown(true);
            }}
            onFocus={() => setShowDropdown(true)}
            placeholder="Search coins..."
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white"
          />

          {showDropdown && (
            <div className="absolute z-50 w-full mt-2 bg-slate-800 border border-slate-700 rounded-lg max-h-80 overflow-y-auto">
              <div className="sticky top-0 bg-slate-800 border-b border-slate-700 p-2 flex gap-2">
                <button
                  onClick={selectAll}
                  className="flex-1 px-3 py-2 bg-green-600 hover:bg-green-700 rounded text-sm font-bold"
                >
                  ✅ Select All ({filteredCoins.length})
                </button>
                <button
                  onClick={() => setShowDropdown(false)}
                  className="px-3 py-2 bg-slate-700 hover:bg-slate-600 rounded text-sm font-bold"
                >
                  ✖️
                </button>
              </div>
              {filteredCoins.map((coin) => (
                <button
                  key={coin}
                  onClick={() => toggleCoin(coin)}
                  className={`w-full text-left px-4 py-3 hover:bg-slate-700 transition-colors ${
                    selectedCoins.includes(coin) ? "bg-blue-600/30 font-bold" : ""
                  }`}
                >
                  {selectedCoins.includes(coin) && "✅ "}
                  {coin}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <button
            onClick={clearAll}
            className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg font-bold transition-all"
          >
            🗑️ Clear All
          </button>
        </div>

        <div>
          <p className="text-sm text-slate-400 mb-2">🔥 Popular Coins</p>
          <div className="grid grid-cols-3 gap-2">
            {popularCoins.map((coin) => (
              <button
                key={coin}
                onClick={() => toggleCoin(coin)}
                className={`px-3 py-2 rounded-lg font-bold transition-all text-xs ${
                  selectedCoins.includes(coin)
                    ? "bg-blue-600 text-white"
                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                }`}
              >
                {coin.replace("USDT", "")}
              </button>
            ))}
          </div>
        </div>

        {selectedCoins.length > 0 && (
          <div className="bg-slate-800 rounded-lg p-3 max-h-40 overflow-y-auto">
            <p className="text-sm text-slate-400 mb-2">Selected:</p>
            <div className="flex flex-wrap gap-2">
              {selectedCoins.map((coin: string) => (
                <span
                  key={coin}
                  onClick={() => toggleCoin(coin)}
                  className="px-2 py-1 bg-blue-600 rounded text-xs font-bold cursor-pointer hover:bg-red-600 transition-colors"
                >
                  {coin} ✖️
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
