"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import FreqtradePanel from "../components/FreqtradePanel";

export default function AdvancedOptimizerPage() {
  const router = useRouter();
  const [config, setConfig] = useState({
    marketType: "futures",
    selectedCoins: [] as string[],
    positionType: "both",
    leverage: 10,
    leverageMin: 1,
    leverageMax: 20,
    optimizeLeverage: true,
    timeframe: "1h",
    higherTimeframe: "4h",
    startDate: "2024-01-01",
    endDate: "2025-12-01",
    positionSizeType: "balanced",
    balancedPercent: 100,
    fixedUsdt: 1000,
    optimizePositionSize: true,
    
    // Entry Indicators with params
    entryIndicators: {
      rsi: { enabled: false, period: 14, oversold: 30, overbought: 70 },
      macd: { enabled: false, fast: 12, slow: 26, signal: 9 },
      bb: { enabled: false, period: 20, std: 2 },
      ema: { enabled: false, period: 20 },
      sma: { enabled: false, period: 50 },
      stoch: { enabled: false, k: 14, d: 3, smooth: 3 },
      adx: { enabled: false, period: 14, threshold: 25 },
      atr: { enabled: false, period: 14 },
      obv: { enabled: false },
      vwap: { enabled: false },
      ichimoku: { enabled: false, tenkan: 9, kijun: 26, senkou: 52 },
      supertrend: { enabled: false, period: 10, multiplier: 3 },
    },
    
    // Exit Indicators
    exitIndicators: {
      rsi: { enabled: false, period: 14, oversold: 30, overbought: 70 },
      macd: { enabled: false, fast: 12, slow: 26, signal: 9 },
      bb: { enabled: false, period: 20, std: 2 },
      ema: { enabled: false, period: 20 },
      sma: { enabled: false, period: 50 },
      stoch: { enabled: false, k: 14, d: 3, smooth: 3 },
      adx: { enabled: false, period: 14, threshold: 25 },
      atr: { enabled: false, period: 14 },
      obv: { enabled: false },
      vwap: { enabled: false },
      ichimoku: { enabled: false, tenkan: 9, kijun: 26, senkou: 52 },
      supertrend: { enabled: false, period: 10, multiplier: 3 },
    },
    
    // Risk Management
    stopLossType: "percent",
    stopLossPercent: 2,
    stopLossAtr: 1.5,
    trailingStop: true,
    trailingPercent: 1,
    trailingActivation: 2,
    takeProfitPercent: 5,
    riskRewardRatio: 2,
    
    // DCA
    dcaEnabled: false,
    dcaOrders: 3,
    dcaStepPercent: 2,
    dcaVolumeScale: 1.5,
    
    // Filters
    multiTimeframeFilter: true,
    volumeFilter: true,
    minVolume: 1000000,
    correlationFilter: true,
    maxCorrelation: 0.7,
    maxOpenPositions: 5,
    
    // Costs
    slippage: 0.1,
    commission: 0.1,
    
    // Optimization
    optimizationMethod: "optuna",
    nTrials: 100,
    
    initialBalance: 10000,
  });

  const [isOptimizing, setIsOptimizing] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [results, setResults] = useState<any[]>([]);
  const [showTradesTable, setShowTradesTable] = useState(false);
  const [showCoinDropdown, setShowCoinDropdown] = useState(false);
  const [allCoins, setAllCoins] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Fetch coins - NO CACHE
  useEffect(() => {
    fetch("https://api.binance.com/api/v3/exchangeInfo", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        const usdtPairs = data.symbols
          .filter((s: any) => s.symbol.endsWith("USDT") && s.status === "TRADING")
          .map((s: any) => s.symbol)
          .sort();
        setAllCoins(usdtPairs);
      })
      .catch((err) => {
        console.error("Failed to fetch coins:", err);
        // Fallback to popular coins
        setAllCoins([
          "BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT", "ADAUSDT", "DOGEUSDT",
          "MATICUSDT", "DOTUSDT", "AVAXUSDT", "LINKUSDT", "UNIUSDT", "ATOMUSDT", "LTCUSDT"
        ]);
      });
  }, []);

  const updateConfig = (key: string, value: any) => {
    const newConfig = { ...config, [key]: value };
    
    // Timeframe değişince HTF otomatik ayarla
    if (key === "timeframe") {
      const htfOptions: Record<string, string[]> = {
        "5m": ["15m", "1h", "4h"],
        "15m": ["1h", "4h", "1d"],
        "30m": ["1h", "4h", "1d"],
        "1h": ["4h", "1d", "1w"],
        "4h": ["1d", "1w"],
        "1d": ["1w"]
      };
      const options = htfOptions[value] || ["4h", "1d"];
      newConfig.higherTimeframe = options[0];
    }
    
    setConfig(newConfig);
  };

  const toggleCoin = (coin: string) => {
    if (config.selectedCoins.includes(coin)) {
      updateConfig("selectedCoins", config.selectedCoins.filter((c) => c !== coin));
    } else {
      updateConfig("selectedCoins", [...config.selectedCoins, coin]);
    }
  };

  const filteredCoins = searchQuery
    ? allCoins.filter((c) => c.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 50)
    : allCoins.slice(0, 50);

  const handleStartOptimization = async () => {
    if (config.selectedCoins.length === 0) {
      toast.error("En az 1 coin seç!");
      return;
    }

    const entryEnabled = Object.keys(config.entryIndicators).filter(
      (k) => (config.entryIndicators as any)[k]?.enabled
    );
    const exitEnabled = Object.keys(config.exitIndicators).filter(
      (k) => (config.exitIndicators as any)[k]?.enabled
    );

    if (entryEnabled.length === 0) {
      toast.error("En az 1 giriş indikatörü seç!");
      return;
    }

    if (exitEnabled.length === 0) {
      toast.error("En az 1 çıkış indikatörü seç!");
      return;
    }

    setIsOptimizing(true);
    setLogs([]);
    setResults([]);
    toast.info(`🚀 ${config.selectedCoins.length} coin için optimizasyon başlıyor...`);

    try {
      // Enabled indicator'ları topla
      const enabledIndicators: any = {};
      Object.entries(config.entryIndicators).forEach(([key, value]: [string, any]) => {
        if (value.enabled) {
          enabledIndicators[key] = value;
        }
      });
      
      const payload = {
        ...config,
        indicators: enabledIndicators,
      };
      
      console.log("📤 Sending payload:", payload);
      
      const response = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error("Optimization failed");

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (reader) {
        let sseBuffer = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          sseBuffer += decoder.decode(value, { stream: true });

          // SSE events are separated by a blank line
          let eventEnd = -1;
          while ((eventEnd = sseBuffer.indexOf("\n\n")) !== -1) {
            const rawEvent = sseBuffer.slice(0, eventEnd).trim();
            sseBuffer = sseBuffer.slice(eventEnd + 2);
            if (!rawEvent) continue;

            // Collect all "data:" lines (SSE spec allows multiple)
            const dataLines = rawEvent
              .split("\n")
              .filter((l) => l.startsWith("data:"))
              .map((l) => l.replace(/^data:\s?/, ""));

            if (dataLines.length === 0) continue;

            const dataStr = dataLines.join("\n");

            try {
              const data = JSON.parse(dataStr);

              if (data.type === "log" && data.message) {
                setLogs((prev) => [...prev, data.message]);
              }

              if (data.type === "result" && data.data) {
                setResults((prev) => {
                  const newResults = [...prev, data.data];
                  localStorage.setItem("lastOptimizerResults", JSON.stringify(newResults));
                  localStorage.setItem("lastOptimizerConfig", JSON.stringify(config));
                  return newResults;
                });
                console.log("📊 Result received:", data.data);
              }

              if (data.type === "done") {
                toast.success("✅ Optimizasyon tamamlandı!");
              }

              if (data.type === "error" && data.message) {
                setLogs((prev) => [...prev, `❌ ${data.message}`]);
                toast.error("❌ " + data.message);
              }

              // Backward compatibility
              if (data.log) setLogs((prev) => [...prev, data.log]);
              if (data.results && Array.isArray(data.results)) {
                setResults((prev) => {
                  const newResults = [...prev, ...data.results];
                  localStorage.setItem("lastOptimizerResults", JSON.stringify(newResults));
                  localStorage.setItem("lastOptimizerConfig", JSON.stringify(config));
                  return newResults;
                });
              }
            } catch (e) {
              console.warn("⚠️ SSE JSON parse failed:", dataStr.slice(0, 200));
            }
          }
        }
      }
    } catch (error: any) {
      toast.error("❌ Hata: " + error.message);
      setLogs((prev) => [...prev, `❌ Error: ${error.message}`]);
    } finally {
      setIsOptimizing(false);
    }
  };

  const popularCoins = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "SOLUSDT", "XRPUSDT"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white p-4">
      <div className="max-w-[1800px] mx-auto space-y-4">
        {/* HEADER */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              🚀 Advanced Optimizer Pro
            </h1>
            <p className="text-slate-400 mt-1">Professional multi-coin strategy optimization</p>
          </div>
          <button
            onClick={handleStartOptimization}
            disabled={isOptimizing || config.selectedCoins.length === 0}
            className="px-8 py-4 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 disabled:from-slate-700 disabled:to-slate-800 rounded-xl font-bold text-lg transition-all shadow-2xl hover:shadow-green-500/50 disabled:shadow-none hover:scale-105"
          >
            {isOptimizing ? "⏳ Optimizing..." : `🚀 Start (${config.selectedCoins.length})`}
          </button>
        </div>

        {/* MAIN GRID */}
        <div className="grid grid-cols-12 gap-4">
          {/* LEFT COLUMN - 3 cols */}
          <div className="col-span-3 space-y-4">
            {/* Market */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">🏪 Market</h3>
              <div className="grid grid-cols-2 gap-2">
                {["spot", "futures"].map((type) => (
                  <button
                    key={type}
                    onClick={() => updateConfig("marketType", type)}
                    className={`px-3 py-2 rounded-lg font-bold text-xs transition-all capitalize ${
                      config.marketType === type
                        ? "bg-blue-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
              <input
                type="number"
                value={config.initialBalance}
                onChange={(e) => updateConfig("initialBalance", parseFloat(e.target.value))}
                placeholder="Initial Balance"
                className="w-full mt-3 bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              />
            </div>

            {/* Coins - COMPACT */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm flex items-center justify-between">
                🪙 Coins
                <span className="text-xs bg-blue-600 px-2 py-1 rounded-full">
                  {config.selectedCoins.length} / {allCoins.length}
                </span>
              </h3>
              
              <div className="relative">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setShowCoinDropdown(true);
                  }}
                  onFocus={() => setShowCoinDropdown(true)}
                  placeholder="Search..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
                />

                {showCoinDropdown && (
                  <div className="absolute z-50 w-full mt-2 bg-slate-800 border border-slate-700 rounded-lg max-h-60 overflow-y-auto">
                    <div className="sticky top-0 bg-slate-800 border-b border-slate-700 p-2 flex gap-2">
                      <button
                        onClick={() => {
                          updateConfig("selectedCoins", filteredCoins);
                          setShowCoinDropdown(false);
                        }}
                        className="flex-1 px-2 py-1 bg-green-600 hover:bg-green-700 rounded text-xs font-bold"
                      >
                        ✅ All ({filteredCoins.length})
                      </button>
                      <button
                        onClick={() => setShowCoinDropdown(false)}
                        className="px-2 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-bold"
                      >
                        ✖️
                      </button>
                    </div>
                    {filteredCoins.map((coin) => (
                      <button
                        key={coin}
                        onClick={() => toggleCoin(coin)}
                        className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-700 transition-colors ${
                          config.selectedCoins.includes(coin) ? "bg-blue-600/30 font-bold" : ""
                        }`}
                      >
                        {config.selectedCoins.includes(coin) && "✅ "}
                        {coin}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1 mt-3">
                {popularCoins.map((coin) => (
                  <button
                    key={coin}
                    onClick={() => toggleCoin(coin)}
                    className={`px-2 py-1 rounded text-xs font-bold transition-all ${
                      config.selectedCoins.includes(coin)
                        ? "bg-blue-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {coin.replace("USDT", "")}
                  </button>
                ))}
              </div>

              {config.selectedCoins.length > 0 && (
                <div className="mt-3 bg-slate-800 rounded-lg p-2 max-h-24 overflow-y-auto">
                  <div className="flex flex-wrap gap-1">
                    {config.selectedCoins.map((coin) => (
                      <span
                        key={coin}
                        onClick={() => toggleCoin(coin)}
                        className="px-2 py-1 bg-blue-600 rounded text-xs font-bold cursor-pointer hover:bg-red-600 transition-colors"
                      >
                        {coin.replace("USDT", "")} ✖️
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Position */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">📊 Position</h3>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {["long", "short", "both"].map((type) => (
                  <button
                    key={type}
                    onClick={() => updateConfig("positionType", type)}
                    className={`px-2 py-2 rounded-lg font-bold text-xs transition-all capitalize ${
                      config.positionType === type
                        ? "bg-green-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {config.marketType === "futures" && (
                <>
                  <label className="text-xs text-slate-400">Leverage: {config.leverage}x</label>
                  <input
                    type="range"
                    min={config.leverageMin}
                    max={config.leverageMax}
                    value={config.leverage}
                    onChange={(e) => updateConfig("leverage", parseInt(e.target.value))}
                    className="w-full mt-1 mb-2"
                  />
                  <div className="grid grid-cols-2 gap-2 mb-2">
                    <input
                      type="number"
                      value={config.leverageMin}
                      onChange={(e) => updateConfig("leverageMin", parseInt(e.target.value))}
                      placeholder="Min"
                      className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                    />
                    <input
                      type="number"
                      value={config.leverageMax}
                      onChange={(e) => updateConfig("leverageMax", parseInt(e.target.value))}
                      placeholder="Max"
                      className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={config.optimizeLeverage}
                      onChange={(e) => updateConfig("optimizeLeverage", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Optimize Leverage
                  </label>
                </>
              )}

              <div className="grid grid-cols-2 gap-2 mt-3 mb-2">
                {["balanced", "fixed"].map((type) => (
                  <button
                    key={type}
                    onClick={() => updateConfig("positionSizeType", type)}
                    className={`px-2 py-1 rounded text-xs font-bold transition-all capitalize ${
                      config.positionSizeType === type
                        ? "bg-purple-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              {config.positionSizeType === "balanced" ? (
                <>
                  <label className="text-xs text-slate-400">Balance: {config.balancedPercent}%</label>
                  <input
                    type="range"
                    min="1"
                    max="100"
                    value={config.balancedPercent}
                    onChange={(e) => updateConfig("balancedPercent", parseInt(e.target.value))}
                    className="w-full mt-1"
                  />
                </>
              ) : (
                <input
                  type="number"
                  value={config.fixedUsdt}
                  onChange={(e) => updateConfig("fixedUsdt", parseFloat(e.target.value))}
                  placeholder="Fixed USDT"
                  className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-white"
                />
              )}
            </div>

            {/* Timeframe */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">⏱️ Timeframe</h3>
              <div className="grid grid-cols-4 gap-1 mb-3">
                {["1m", "5m", "15m", "30m", "1h", "4h", "1d"].map((tf) => (
                  <button
                    key={tf}
                    onClick={() => updateConfig("timeframe", tf)}
                    className={`px-2 py-1 rounded text-xs font-bold transition-all ${
                      config.timeframe === tf
                        ? "bg-blue-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
              <select
                value={config.higherTimeframe}
                onChange={(e) => updateConfig("higherTimeframe", e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-white mb-3"
              >
                {(() => {
                  const htfOptions = {
                    "5m": ["15m", "1h", "4h"],
                    "15m": ["1h", "4h", "1d"],
                    "30m": ["1h", "4h", "1d"],
                    "1h": ["4h", "1d", "1w"],
                    "4h": ["1d", "1w"],
                    "1d": ["1w"]
                  };
                  const options = htfOptions[config.timeframe] || ["4h", "1d"];
                  return options.map((tf) => (
                    <option key={tf} value={tf}>
                      Higher TF: {tf}
                    </option>
                  ));
                })()}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={config.startDate}
                  onChange={(e) => updateConfig("startDate", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                />
                <input
                  type="date"
                  value={config.endDate}
                  onChange={(e) => updateConfig("endDate", e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                />
              </div>
            </div>
          </div>

          {/* MIDDLE COLUMN - 6 cols */}
          <div className="col-span-6 space-y-4">
            {/* Entry Indicators - ACCORDION */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">
                🎯 Entry Indicators (
                {Object.keys(config.entryIndicators).filter((k) => (config.entryIndicators as any)[k]?.enabled).length}{" "}
                selected)
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {Object.keys(config.entryIndicators).map((key) => {
                  const ind = (config.entryIndicators as any)[key];
                  return (
                    <details key={key} className="bg-slate-800 rounded-lg">
                      <summary
                        className={`px-3 py-2 cursor-pointer font-bold text-xs rounded-lg transition-all ${
                          ind.enabled ? "bg-green-600 text-white" : "text-slate-400 hover:bg-slate-700"
                        }`}
                        onClick={(e) => {
                          e.preventDefault();
                          updateConfig("entryIndicators", {
                            ...config.entryIndicators,
                            [key]: { ...ind, enabled: !ind.enabled },
                          });
                        }}
                      >
                        {key.toUpperCase()}
                      </summary>
                      {ind.enabled && (
                        <div className="p-2 space-y-2">
                          {Object.keys(ind)
                            .filter((k) => k !== "enabled")
                            .map((param) => (
                              <div key={param}>
                                <label className="text-xs text-slate-400 capitalize">{param}</label>
                                <input
                                  type="number"
                                  value={ind[param]}
                                  onChange={(e) =>
                                    updateConfig("entryIndicators", {
                                      ...config.entryIndicators,
                                      [key]: { ...ind, [param]: parseFloat(e.target.value) },
                                    })
                                  }
                                  className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white"
                                />
                              </div>
                            ))}
                        </div>
                      )}
                    </details>
                  );
                })}
              </div>
            </div>

            {/* Exit Indicators */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">
                🚪 Exit Indicators (
                {Object.keys(config.exitIndicators).filter((k) => (config.exitIndicators as any)[k]?.enabled).length}{" "}
                selected)
              </h3>
              <div className="grid grid-cols-4 gap-2">
                {Object.keys(config.exitIndicators).map((key) => {
                  const ind = (config.exitIndicators as any)[key];
                  return (
                    <details key={key} className="bg-slate-800 rounded-lg">
                      <summary
                        className={`px-3 py-2 cursor-pointer font-bold text-xs rounded-lg transition-all ${
                          ind.enabled ? "bg-red-600 text-white" : "text-slate-400 hover:bg-slate-700"
                        }`}
                        onClick={(e) => {
                          e.preventDefault();
                          updateConfig("exitIndicators", {
                            ...config.exitIndicators,
                            [key]: { ...ind, enabled: !ind.enabled },
                          });
                        }}
                      >
                        {key.toUpperCase()}
                      </summary>
                      {ind.enabled && (
                        <div className="p-2 space-y-2">
                          {Object.keys(ind)
                            .filter((k) => k !== "enabled")
                            .map((param) => (
                              <div key={param}>
                                <label className="text-xs text-slate-400 capitalize">{param}</label>
                                <input
                                  type="number"
                                  value={ind[param]}
                                  onChange={(e) =>
                                    updateConfig("exitIndicators", {
                                      ...config.exitIndicators,
                                      [key]: { ...ind, [param]: parseFloat(e.target.value) },
                                    })
                                  }
                                  className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-xs text-white"
                                />
                              </div>
                            ))}
                        </div>
                      )}
                    </details>
                  );
                })}
              </div>
            </div>

            {/* Risk Management */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">🛡️ Risk Management</h3>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-xs text-slate-400 mb-2 block">Stop Loss Type</label>
                  <div className="grid grid-cols-3 gap-1">
                    {["percent", "atr", "trailing"].map((type) => (
                      <button
                        key={type}
                        onClick={() => updateConfig("stopLossType", type)}
                        className={`px-2 py-1 rounded text-xs font-bold transition-all capitalize ${
                          config.stopLossType === type
                            ? "bg-red-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                  {config.stopLossType === "percent" && (
                    <div className="mt-2">
                      <label className="text-xs text-slate-400">SL: {config.stopLossPercent}%</label>
                      <input
                        type="range"
                        min="0.5"
                        max="10"
                        step="0.5"
                        value={config.stopLossPercent}
                        onChange={(e) => updateConfig("stopLossPercent", parseFloat(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  )}
                  {config.stopLossType === "atr" && (
                    <div className="mt-2">
                      <label className="text-xs text-slate-400">ATR: {config.stopLossAtr}x</label>
                      <input
                        type="range"
                        min="0.5"
                        max="5"
                        step="0.5"
                        value={config.stopLossAtr}
                        onChange={(e) => updateConfig("stopLossAtr", parseFloat(e.target.value))}
                        className="w-full"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-2 block">Trailing Stop</label>
                  <label className="flex items-center gap-2 text-xs mb-2">
                    <input
                      type="checkbox"
                      checked={config.trailingStop}
                      onChange={(e) => updateConfig("trailingStop", e.target.checked)}
                      className="w-4 h-4"
                    />
                    Enable Trailing
                  </label>
                  {config.trailingStop && (
                    <>
                      <div>
                        <label className="text-xs text-slate-400">Trail: {config.trailingPercent}%</label>
                        <input
                          type="range"
                          min="0.5"
                          max="5"
                          step="0.5"
                          value={config.trailingPercent}
                          onChange={(e) => updateConfig("trailingPercent", parseFloat(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div className="mt-2">
                        <label className="text-xs text-slate-400">Activation: {config.trailingActivation}%</label>
                        <input
                          type="range"
                          min="0.5"
                          max="10"
                          step="0.5"
                          value={config.trailingActivation}
                          onChange={(e) => updateConfig("trailingActivation", parseFloat(e.target.value))}
                          className="w-full"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div>
                  <label className="text-xs text-slate-400 mb-2 block">Take Profit</label>
                  <div>
                    <label className="text-xs text-slate-400">TP: {config.takeProfitPercent}%</label>
                    <input
                      type="range"
                      min="1"
                      max="20"
                      step="1"
                      value={config.takeProfitPercent}
                      onChange={(e) => updateConfig("takeProfitPercent", parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div className="mt-2">
                    <label className="text-xs text-slate-400">R:R 1:{config.riskRewardRatio}</label>
                    <input
                      type="range"
                      min="1"
                      max="5"
                      step="0.5"
                      value={config.riskRewardRatio}
                      onChange={(e) => updateConfig("riskRewardRatio", parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* DCA */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm flex items-center gap-2">
                💰 DCA (Dollar Cost Averaging)
                <input
                  type="checkbox"
                  checked={config.dcaEnabled}
                  onChange={(e) => updateConfig("dcaEnabled", e.target.checked)}
                  className="w-4 h-4 ml-auto"
                />
              </h3>
              {config.dcaEnabled && (
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="text-xs text-slate-400">Orders: {config.dcaOrders}</label>
                    <input
                      type="range"
                      min="2"
                      max="10"
                      value={config.dcaOrders}
                      onChange={(e) => updateConfig("dcaOrders", parseInt(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Step: {config.dcaStepPercent}%</label>
                    <input
                      type="range"
                      min="0.5"
                      max="10"
                      step="0.5"
                      value={config.dcaStepPercent}
                      onChange={(e) => updateConfig("dcaStepPercent", parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Volume Scale: {config.dcaVolumeScale}x</label>
                    <input
                      type="range"
                      min="1"
                      max="3"
                      step="0.1"
                      value={config.dcaVolumeScale}
                      onChange={(e) => updateConfig("dcaVolumeScale", parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN - 3 cols */}
          <div className="col-span-3 space-y-4">
            {/* Filters */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">🔍 Filters</h3>
              <div className="space-y-2">
                <label className="flex items-center justify-between text-xs">
                  <span>Multi-Timeframe</span>
                  <input
                    type="checkbox"
                    checked={config.multiTimeframeFilter}
                    onChange={(e) => updateConfig("multiTimeframeFilter", e.target.checked)}
                    className="w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between text-xs">
                  <span>Volume Filter</span>
                  <input
                    type="checkbox"
                    checked={config.volumeFilter}
                    onChange={(e) => updateConfig("volumeFilter", e.target.checked)}
                    className="w-4 h-4"
                  />
                </label>
                {config.volumeFilter && (
                  <input
                    type="number"
                    value={config.minVolume}
                    onChange={(e) => updateConfig("minVolume", parseFloat(e.target.value))}
                    placeholder="Min Volume"
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                  />
                )}
                <label className="flex items-center justify-between text-xs">
                  <span>Correlation Filter</span>
                  <input
                    type="checkbox"
                    checked={config.correlationFilter}
                    onChange={(e) => updateConfig("correlationFilter", e.target.checked)}
                    className="w-4 h-4"
                  />
                </label>
                {config.correlationFilter && (
                  <div>
                    <label className="text-xs text-slate-400">Max Corr: {config.maxCorrelation}</label>
                    <input
                      type="range"
                      min="0.1"
                      max="1"
                      step="0.1"
                      value={config.maxCorrelation}
                      onChange={(e) => updateConfig("maxCorrelation", parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                )}
                <div>
                  <label className="text-xs text-slate-400">Max Open Positions: {config.maxOpenPositions}</label>
                  <input
                    type="range"
                    min="1"
                    max="20"
                    value={config.maxOpenPositions}
                    onChange={(e) => updateConfig("maxOpenPositions", parseInt(e.target.value))}
                    className="w-full"
                  />
                </div>
              </div>
            </div>

            {/* Costs */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">💸 Costs</h3>
              <div className="space-y-2">
                <div>
                  <label className="text-xs text-slate-400">Slippage: {config.slippage}%</label>
                  <input
                    type="number"
                    step="0.01"
                    value={config.slippage}
                    onChange={(e) => updateConfig("slippage", parseFloat(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Commission: {config.commission}%</label>
                  <input
                    type="number"
                    step="0.01"
                    value={config.commission}
                    onChange={(e) => updateConfig("commission", parseFloat(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-xs text-white"
                  />
                </div>
              </div>
            </div>

            {/* Optimization */}
            <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
              <h3 className="font-bold mb-3 text-sm">🤖 Optimization</h3>
              <div className="grid grid-cols-3 gap-2 mb-3">
                {["optuna", "grid", "ai"].map((method) => (
                  <button
                    key={method}
                    onClick={() => updateConfig("optimizationMethod", method)}
                    className={`px-2 py-2 rounded-lg font-bold text-xs transition-all uppercase ${
                      config.optimizationMethod === method
                        ? "bg-purple-600 text-white"
                        : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
              <div>
                <label className="text-xs text-slate-400">Trials: {config.nTrials}</label>
                <input
                  type="range"
                  min="10"
                  max="1000"
                  step="10"
                  value={config.nTrials}
                  onChange={(e) => updateConfig("nTrials", parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </div>

        {/* RESULTS */}
        {logs.length > 0 && (
          <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
            <h3 className="font-bold mb-3 text-sm">📋 Logs</h3>
            <div className="bg-black/50 rounded-lg p-3 max-h-60 overflow-y-auto font-mono text-xs space-y-0">
              {logs.map((log, i) => (
                <div key={i} className="text-slate-300">
                  {log}
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && (
          <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
            <h3 className="font-bold mb-3 text-sm">🏆 Results ({results.length} coins)</h3>
            <div className="grid grid-cols-4 gap-3">
              {results.map((result, i) => (
                <div
                  key={i}
                  className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-lg p-4 hover:border-blue-500 transition-all"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-bold text-sm">{result.coin}</span>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-bold ${
                        parseFloat(result.return) > 0
                          ? "bg-green-500/20 text-green-400"
                          : "bg-red-500/20 text-red-400"
                      }`}
                    >
                      {result.return}
                    </span>
                  </div>
                  <div className="space-y-0 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Win Rate:</span>
                      <span className="font-bold">{result.winRate}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Trades:</span>
                      <span className="font-bold">{result.trades}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Max DD:</span>
                      <span className="font-bold text-red-400">{result.maxDrawdown}</span>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sharpe:</span>
                      <span className="font-bold text-purple-400">{result.sharpeRatio || 0}</span>
                    </div>
                    </div>
                    {result.exitReasons && (
                      <div className="mt-3 pt-3 border-t border-slate-700">
                        <div className="text-xs text-slate-400 mb-2">Exit Reasons:</div>
                        <div className="space-y-0 text-xs">
                          {result.exitReasons.trailing_stop && (
                            <div className="flex justify-between">
                              <span className="text-green-400">🎯 Trailing Stop:</span>
                              <span className="font-bold">{result.exitReasons.trailing_stop}</span>
                            </div>
                          )}
                          {result.exitReasons.take_profit && (
                            <div className="flex justify-between">
                              <span className="text-blue-400">💰 Take Profit:</span>
                              <span className="font-bold">{result.exitReasons.take_profit}</span>
                            </div>
                          )}
                          {result.exitReasons.stop_loss && (
                            <div className="flex justify-between">
                              <span className="text-red-400">🛑 Stop Loss:</span>
                              <span className="font-bold">{result.exitReasons.stop_loss}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {result.best_params && (
                    <details className="mt-3">
                      <summary className="cursor-pointer text-blue-400 text-xs hover:text-blue-300">
                        📊 Parameters
                      </summary>
                      <pre className="mt-2 bg-black/30 rounded p-2 text-xs overflow-x-auto max-h-32 overflow-y-auto">
                  {result.trade_details && result.trade_details.length > 0 && (
                    <div className="mt-3">
                      <details className="text-xs">
                        <summary className="cursor-pointer text-blue-400 hover:text-blue-300">
                          📊 View {result.trade_details.length} Trades
                        </summary>
                        <div className="mt-2 max-h-60 overflow-y-auto">
                          <table className="w-full text-xs">
                            <thead className="sticky top-0 bg-slate-800">
                              <tr>
                                <th className="px-2 py-1 text-left">Type</th>
                                <th className="px-2 py-1 text-right">Entry</th>
                                <th className="px-2 py-1 text-right">Exit</th>
                                <th className="px-2 py-1 text-right">PnL%</th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.trade_details.map((trade: any, idx: number) => (
                                <tr key={idx} className="border-t border-slate-700">
                                  <td className="px-2 py-1">
                                    <span className={trade.type === 'LONG' ? 'text-green-400' : 'text-red-400'}>
                                      {trade.type}
                                    </span>
                                  </td>
                                  <td className="px-2 py-1 text-right">${trade.entry_price?.toFixed(4)}</td>
                                  <td className="px-2 py-1 text-right">${trade.exit_price?.toFixed(4)}</td>
                                  <td className={`px-2 py-1 text-right ${trade.pnl_pct > 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    {trade.pnl_pct?.toFixed(2)}%
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </details>
                    </div>
                  )}
                        {JSON.stringify(result.best_params, null, 2)}
                      </pre>
                    </details>
                  )}
                  
                  {/* Save Strategy Butonu */}
                  <button
                    onClick={() => {
                      const strategyName = prompt("Strategy name:", `${result.coin}_${config.timeframe}_${new Date().toISOString().split('T')[0]}`);
                      if (strategyName) {
                        const saved = localStorage.getItem('advantage_strategies');
                        const strategies = saved ? JSON.parse(saved) : [];
                        
                        const newStrategy = {
                          id: Date.now().toString(),
                          name: strategyName,
                          coin: result.coin,
                          timeframe: config.timeframe,
                          startDate: config.startDate,
                          endDate: config.endDate,
                          roi: result.return || 0,
                          winRate: result.winRate || 0,
                          trades: result.trades || 0,
                          maxDrawdown: result.maxDrawdown || 0,
                          sharpeRatio: result.sharpeRatio || 0,
                          longTrades: result.longTrades || 0,
                          shortTrades: result.shortTrades || 0,
                          higherTimeframe: config.higherTimeframe,
                          indicators: { entry: config.entryIndicators, exit: config.exitIndicators },
                          params: result.best_params,
                          leverage: result.best_params?.leverage || config.leverage || 1,
                          positionType: config.positionType || "BOTH",
                          savedAt: new Date().toISOString()
                        };
                        
                        strategies.push(newStrategy);
                        localStorage.setItem('advantage_strategies', JSON.stringify(strategies));
                        alert(`✅ Strategy "${strategyName}" saved to Strategies page!`);
                      }
                    }}
                    className="mt-3 w-full py-2 bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                  >
                    💾 Save Strategy
                  </button>
                  {/* Grafikte Göster Butonu */}
                  <button
                    onClick={() => {
                      // localStorage'a kaydet (URL çok büyük olmasın)
                      localStorage.setItem('chartData', JSON.stringify({
                        symbol: result.coin,
                        interval: config.timeframe,
                        startDate: config.startDate,
                        endDate: config.endDate,
                        trades: result.trade_details || [],
                        ohlcv: result.ohlcv || []
                      }));
                      router.push(`/chart?symbol=${result.coin}`);
                    }}
                    className="mt-3 w-full py-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                  >
                    📈 Grafikte Göster
                  </button>
                </div>
              ))}
            </div>

        {/* TRADES TABLE - COLLAPSIBLE */}
        {results.some((r) => r.trade_details && r.trade_details.length > 0) && (
          <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-lg p-4">
            <button
              onClick={() => setShowTradesTable(!showTradesTable)}
              className="w-full flex items-center justify-between font-bold text-sm hover:text-blue-400 transition-colors"
            >
              <span>📊 Trades Details ({results.reduce((sum, r) => sum + (r.trade_details?.length || 0), 0)} trades)</span>
              <span className="text-2xl">{showTradesTable ? "−" : "+"}</span>
            </button>

            {showTradesTable && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-xs">
                  <thead className="bg-slate-800 sticky top-0">
                    <tr>
                      <th className="px-2 py-1.5 text-left text-xs">Coin</th>
                      <th className="px-2 py-1.5 text-left text-xs">Type</th>
                      <th className="px-2 py-1.5 text-right text-xs">Entry Price</th>
                      <th className="px-2 py-1.5 text-right text-xs">Exit Price</th>
                      <th className="px-2 py-1.5 text-right text-xs">Price Change %</th>
                      <th className="px-2 py-1.5 text-left text-xs">Entry Time</th>
                      <th className="px-2 py-1.5 text-left text-xs">Exit Time</th>
                      <th className="px-2 py-1.5 text-right text-xs">Duration (h)</th>
                      <th className="px-2 py-1.5 text-right text-xs">Position Size</th>
                      <th className="px-2 py-1.5 text-right text-xs">PnL</th>
                      <th className="px-2 py-1.5 text-right text-xs">PnL %</th>
                      <th className="px-2 py-1.5 text-right text-xs">Balance After</th>
                      <th className="px-2 py-1.5 text-right text-xs">Fees</th>
                      <th className="px-2 py-2 text-left text-xs text-xs">Entry Signals</th>
                      <th className="px-2 py-1.5 text-left text-xs">Exit Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-700">
                    {results.map((result) =>
                      result.trade_details?.map((trade: any, idx: number) => (
                        <tr key={`${result.coin}-${idx}`} className="hover:bg-slate-800/50">
                          <td className="px-2 py-1 font-bold">{result.coin}</td>
                          <td className="px-2 py-2">
                            <span
                              className={`px-2 py-1 rounded text-xs font-bold ${
                                trade.type === "LONG"
                                  ? "bg-green-500/20 text-green-400"
                                  : "bg-red-500/20 text-red-400"
                              }`}
                            >
                              {trade.type}
                            </span>
                          </td>
                          <td className="px-2 py-1 text-right font-mono">{trade.entry_price?.toFixed(4)}</td>
                          <td className="px-2 py-1 text-right font-mono">{trade.exit_price?.toFixed(4)}</td>
                          <td
                            className={`px-2 py-1 text-right font-bold ${
                              ((trade.exit_price - trade.entry_price) / trade.entry_price * 100 * (trade.type === "SHORT" ? -1 : 1)) > 0
                                ? "text-green-400"
                                : "text-red-400"
                            }`}
                          >
                            {(
                              ((trade.exit_price - trade.entry_price) / trade.entry_price * 100 * (trade.type === "SHORT" ? -1 : 1))
                            ).toFixed(2)}%
                          </td>
                          <td className="px-2 py-1 font-mono text-slate-400">{trade.entry_time}</td>
                          <td className="px-2 py-1 font-mono text-slate-400">{trade.exit_time}</td>
                          <td className="px-2 py-1 text-right">{trade.duration_hours?.toFixed(1)}</td>
                          <td className="px-2 py-1 text-right font-mono">{trade.position_size}</td>
                          <td
                            className={`px-2 py-1 text-right font-bold ${
                              trade.pnl > 0 ? "text-green-400" : "text-red-400"
                            }`}
                          >
                            {trade.pnl?.toFixed(2)}
                          </td>
                          <td
                            className={`px-2 py-1 text-right font-bold ${
                              trade.pnl_pct > 0 ? "text-green-400" : "text-red-400"
                            }`}
                          >
                            {trade.pnl_pct?.toFixed(2)}%
                          </td>
                          <td className="px-2 py-1 text-right font-mono">{trade.balance_after?.toFixed(2)}</td>
                          <td className="px-2 py-2">
                          <td className="px-2 py-1 text-right font-mono text-red-400">
                            ${(((trade.entry * trade.size * 0.001) + (trade.exit * trade.size * 0.001)) || 0).toFixed(2)}
                          </td>
                            <div className="text-[10px] space-y-0">
                              {trade.entry_signals?.map((signal: string, idx: number) => (
                                <div key={idx} className="text-green-400">• {signal}</div>
                              ))}
                            </div>
                          </td>
                          <td className="px-2 py-2">
                            <span className="text-xs text-slate-400">{trade.exit_details}</span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
          </div>
        )}
      </div>
    </div>
  );
}
