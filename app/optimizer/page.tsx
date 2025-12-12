"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";

import Header from "@/components/optimizer/Header";
import { OptimizationModal } from "@/components/optimizer/optimization-modal";
import CoinPanel from "@/components/optimizer/CoinPanel";
import { StrategyPanel } from "@/components/optimizer/strategy-panel";

import ResultsPanel from "@/components/optimizer/ResultsPanel";
import LogPanel from "@/components/optimizer/LogPanel";

export default function TradingDashboard() {
  const [selectedCoins, setSelectedCoins] = useState(["BTCUSDT"]);
  const [backtestResults, setBacktestResults] = useState(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [hasApiKeys, setHasApiKeys] = useState(false);

  const [isOptimizationOpen, setIsOptimizationOpen] = useState(false);
  const [optimizationResult, setOptimizationResult] = useState(null);

  const [strategyConfig, setStrategyConfig] = useState({
    timeframe: "1h",
    iterations: 60,
    cpu: 6,
    method: "bayesian",
    sourceMode: "csv",
    csvPath: "engine/data/cache/BTCUSDT_1h.csv",
    start: "2025-08-03",
    end: "2025-12-01"
  });

  useEffect(() => {
    const saved = localStorage.getItem("api_connected");
    if (saved === "true") setHasApiKeys(true);
  }, []);

  const saveTopStrategies = (data: any, symbol: string) => {
    if (!data.results || !Array.isArray(data.results)) return;

    const top5 = data.results.slice(0, 5).map((result: any, index: number) => ({
      id: `${Date.now()}_${index}`,
      name: `Strategy #${index + 1} - ${symbol}`,
      symbol: symbol,
      params: result.params,
      score: result.score,
      return: result.return,
      winRate: result.winRate,
      trades: result.trades,
      drawdown: result.drawdown,
      sharpe: result.sharpe,
      createdAt: new Date().toISOString()
    }));

    const existing = localStorage.getItem("saved_strategies");
    const strategies = existing ? JSON.parse(existing) : [];
    const updated = [...strategies, ...top5];
    
    localStorage.setItem("saved_strategies", JSON.stringify(updated));
    setLogs(prev => [...prev, `💾 Top 5 strateji Strategies sayfasına kaydedildi!`]);
  };


  const handleCoinSelect = (coins: string[]) => {
    setSelectedCoins(coins);
  };
  const handleStartOptimization = async () => {
    if (selectedCoins.length === 0) {
      toast.error("Lütfen en az bir coin seçin!");
      return;
    }

    setIsRunning(true);
    setProgress(0);
    setLogs(prev => [...prev, "🚀 Optimizasyon başlatılıyor..."]);

    try {
      const symbol = selectedCoins[0];
      
      setLogs(prev => [...prev, `📊 Coin: ${symbol}`]);
      setLogs(prev => [...prev, `⏱️ Timeframe: ${strategyConfig.timeframe}`]);
      setLogs(prev => [...prev, `🔄 İterasyon: ${strategyConfig.iterations}`]);
      
      // ✅ BACKEND URL'İ AL
      const backendUrl = localStorage.getItem("uft_backend_url") || "http://localhost:8000";
      
      setLogs(prev => [...prev, `🔗 Backend: ${backendUrl}`]);
      
      // ✅ DOĞRUDAN BACKEND'E İSTEK AT
      const response = await fetch(`${backendUrl}/optimize`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        mode: "cors",
        body: JSON.stringify({
          symbol,
          timeframe: strategyConfig.timeframe,
          iterations: strategyConfig.iterations,
          cpu: strategyConfig.cpu,
          method: strategyConfig.method,
          source_mode: "auto",
          csv_path: `engine/data/cache/${symbol}_${strategyConfig.timeframe}.csv`,
          start_date: strategyConfig.start,
          end_date: strategyConfig.end
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.detail || `API Error: ${response.status}`);
      }

      const data = await response.json();
      
      console.log("✅ Optimizasyon tamamlandı:", data);
      
      setBacktestResults(data);
      setOptimizationResult(data);
      setProgress(100);
      setLogs(prev => [...prev, "✅ Optimizasyon tamamlandı!"]);
      setLogs(prev => [...prev, `💰 En İyi Getiri: ${data.best_return?.toFixed(2)}%`]);
      setLogs(prev => [...prev, `📈 Win Rate: ${(data.best_win_rate * 100)?.toFixed(1)}%`]);
      setLogs(prev => [...prev, `📊 Toplam Sonuç: ${data.results?.length || 0}`]);
      
      // 🔥 TOP 5 STRATEJİLERİ KAYDET
      saveTopStrategies(data, symbol);
      
      setIsOptimizationOpen(true);
      
      toast.success("Optimizasyon başarılı!");

    } catch (error: any) {
      toast.error(error.message || "Optimizasyon sırasında hata oluştu!");
      console.error("❌ Optimization error:", error);
      setLogs(prev => [...prev, `❌ Hata: ${error.message}`]);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-950 text-white">
      <Header hasApiKeys={hasApiKeys} />

      <div className="flex-1 overflow-hidden flex">
        {/* LEFT SIDEBAR - Strategy Config */}
        <div className="w-80 border-r border-slate-800 overflow-y-auto">
          <div className="p-4">
            <StrategyPanel onConfigChange={setStrategyConfig} />
          </div>
        </div>

        {/* MAIN CONTENT */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">🎯 Optimizer Dashboard</h1>
            <p className="text-slate-400">
              Seçili Coin: <span className="text-blue-400 font-bold">{selectedCoins[0] || "Seçilmedi"}</span>
            </p>
          </div>

          {/* Results Panel */}
          <ResultsPanel results={backtestResults} />

          {/* Start Button */}
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <button
              onClick={handleStartOptimization}
              disabled={isRunning || selectedCoins.length === 0}
              className="w-full bg-blue-500 px-8 py-4 rounded-lg text-lg font-bold hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isRunning ? "⏳ Optimizasyon Çalışıyor..." : "🚀 Optimizasyon Başlat"}
            </button>

            {isRunning && (
              <div className="mt-4">
                <div className="w-full bg-slate-700 rounded-full h-4">
                  <div 
                    className="bg-blue-500 h-4 rounded-full transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <p className="text-center mt-2 text-slate-400">{progress}%</p>
              </div>
            )}
          </div>

          {/* Logs */}
          <div className="bg-slate-800 rounded-lg p-6 border border-slate-700">
            <h2 className="text-xl font-bold mb-4">📋 Logs</h2>
            <LogPanel logs={logs} />
          </div>
        </div>

        {/* RIGHT SIDEBAR - Coin Selection */}
        <div className="w-80 border-l border-slate-800 overflow-y-auto">
          <CoinPanel onSelect={setSelectedCoins} />
        </div>
      </div>

      <OptimizationModal
        isOpen={isOptimizationOpen}
        onClose={() => setIsOptimizationOpen(false)}
        result={optimizationResult}
        symbol={selectedCoins[0]}
      />
    </div>
  );
}
