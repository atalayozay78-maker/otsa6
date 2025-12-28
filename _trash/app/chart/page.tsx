"use client";

import { useState, useEffect } from "react";
import CustomChart from "@/components/chart/CustomChart";
import { Search, Calendar } from "lucide-react";
import { useSearchParams } from "next/navigation";

const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"];

export default function ChartPage() {
  const searchParams = useSearchParams();
  
  // URL'den parametreleri al
  const urlSymbol = searchParams.get('symbol');
  const urlInterval = searchParams.get('interval');
  const urlStartDate = searchParams.get('startDate');
  const urlEndDate = searchParams.get('endDate');
  const urlTrades = searchParams.get('trades');
  
  const [selectedCoin, setSelectedCoin] = useState(urlSymbol || "BTCUSDT");
  const [selectedTimeframe, setSelectedTimeframe] = useState(urlInterval || "1h");
  const [searchQuery, setSearchQuery] = useState("");
  const [allCoins, setAllCoins] = useState<string[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  
  // Tarih aralığı
  const [startDate, setStartDate] = useState(urlStartDate || "2024-12-06");
  const [endDate, setEndDate] = useState(urlEndDate || new Date().toISOString().split('T')[0]);
  
  // localStorage'dan veri al
  useEffect(() => {
    const chartData = localStorage.getItem('chartData');
    if (chartData) {
      try {
        const data = JSON.parse(chartData);
        setSelectedCoin(data.symbol || urlSymbol || "BTCUSDT");
        setSelectedTimeframe(data.interval || urlInterval || "1h");
        setStartDate(data.startDate || urlStartDate || "2024-12-06");
        setEndDate(data.endDate || urlEndDate || new Date().toISOString().split('T')[0]);
        setTrades(data.trades || []);
        console.log("📊 Chart data loaded from localStorage:", data);
        // Kullanıldıktan sonra temizle
        localStorage.removeItem('chartData');
      } catch (e) {
        console.error("❌ Failed to parse chart data:", e);
      }
    } else if (urlTrades) {
      // Fallback: URL'den al (eski yöntem)
      try {
        const parsedTrades = JSON.parse(urlTrades);
        setTrades(parsedTrades);
        console.log("📊 Trades loaded from URL:", parsedTrades);
      } catch (e) {
        console.error("❌ Failed to parse trades:", e);
      }
    }
  }, [urlTrades, urlSymbol, urlInterval, urlStartDate, urlEndDate]);

  useEffect(() => {
    fetch("/api/binance/symbols")
      .then((res) => res.json())
      .then((data) => {
        if (data.symbols) {
          setAllCoins(data.symbols);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch coins:", err);
      });
  }, []);

  const filteredCoins = searchQuery
    ? allCoins.filter((c) => c.toLowerCase().includes(searchQuery.toLowerCase()))
    : allCoins;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      <div className="flex h-screen">
        {/* LEFT SIDEBAR */}
        <div className="w-80 bg-slate-900/50 backdrop-blur border-r border-slate-800 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              📊 Chart Pro
            </h2>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Coin Search */}
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-2 block">🔍 Coin Ara</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="BTC, ETH, BNB..."
                  className="w-full pl-10 pr-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Selected Coin Display */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-3">
              <label className="text-xs font-semibold text-slate-400 mb-1 block">Seçili Coin</label>
              <div className="text-lg font-bold text-green-400">{selectedCoin}</div>
            </div>

            {/* Date Range */}
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-2 block flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Tarih Aralığı
              </label>
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Başlangıç</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-500 mb-1 block">Bitiş</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-800/50 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Timeframe */}
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-2 block">⏱️ Timeframe</label>
              <div className="grid grid-cols-3 gap-1.5">
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    onClick={() => setSelectedTimeframe(tf)}
                    className={`py-1.5 px-2 rounded-lg text-sm font-medium transition-all ${
                      selectedTimeframe === tf
                        ? "bg-blue-600 text-white shadow-lg shadow-blue-600/30"
                        : "bg-slate-800/50 text-slate-300 hover:bg-slate-700"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>

            {/* Coin List */}
            <div>
              <label className="text-xs font-semibold text-slate-400 mb-2 block">
                🔥 Coinler ({filteredCoins.length})
              </label>
              <div className="space-y-1 max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-800/50">
                {filteredCoins.map((coin) => (
                  <button
                    key={coin}
                    onClick={() => setSelectedCoin(coin)}
                    className={`w-full text-left py-2 px-3 rounded-lg text-sm font-medium transition-all ${
                      selectedCoin === coin
                        ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg"
                        : "bg-slate-800/30 text-slate-300 hover:bg-slate-700/50"
                    }`}
                  >
                    {coin}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT - CHART */}
        <div className="flex-1 p-6">
          <div className="h-full bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl overflow-hidden">
            <CustomChart
              symbol={selectedCoin}
              interval={selectedTimeframe}
              startDate={startDate}
              endDate={endDate}
              trades={trades}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
