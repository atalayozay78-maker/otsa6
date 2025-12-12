"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";

import { StrategyPanel } from "./strategy-panel";
import { CoinPanel } from "./coin-panel";
import { BottomPanel } from "./bottom-panel";
import { OptimizationModal } from "./optimization-modal";

interface StrategyConfig {
  timeframe: string;
  iterations: number;
  cpu: number;
  sourceMode: "csv" | "binance";
  csvPath: string;
  start: string;
  end: string;
  riskProfile: "safe" | "balanced" | "aggressive"; // ← YENİ!
}

interface CoinInfo {
  symbol: string;
  price: number;
  volume: number;
}

export default function OptimizeDashboard() {
  // ---------------------------------------------------
  // STATE
  // ---------------------------------------------------
  const [coins, setCoins] = useState<CoinInfo[]>([]);
  const [loadingCoins, setLoadingCoins] = useState(false);
  const [selectedCoins, setSelectedCoins] = useState<string[]>([]);

  const [config, setConfig] = useState<StrategyConfig>({
    timeframe: "1h",
    iterations: 60,
    cpu: 6,
    sourceMode: "csv",
    csvPath: "data/btc.csv",
    start: "2020-01-01",
    end: "2024-01-01",
    riskProfile: "balanced", // ← YENİ!
  });

  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalResult, setModalResult] = useState<any>(null);
  const [modalSymbol, setModalSymbol] = useState<string>("");

  // ---------------------------------------------------
  // LOG HELPER
  // ---------------------------------------------------
  const addLog = useCallback((msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  // ---------------------------------------------------
  // BINANCE COIN LIST
  // ---------------------------------------------------
  useEffect(() => {
    const fetchCoins = async () => {
      try {
        setLoadingCoins(true);
        const res = await fetch("/api/binance/coins?cache=true");
        if (!res.ok) throw new Error("Coin listesi alınamadı");

        const data = await res.json();
        setCoins(data || []);

        if (data && data.length > 0) {
          setSelectedCoins([data[0].symbol]);
        }
      } catch (err) {
        console.error(err);
        toast.error("Coin listesi çekilemedi!");
      } finally {
        setLoadingCoins(false);
      }
    };

    fetchCoins();
  }, []);

  // ---------------------------------------------------
  // RUN OPTIMIZER
  // ---------------------------------------------------
  const runOptimization = useCallback(async () => {
    if (!selectedCoins.length) {
      toast.error("Lütfen coin seç.");
      return;
    }

    const symbol = selectedCoins[0];

    try {
      setIsRunning(true);
      setProgress(10);
      setLogs([]);
      setModalResult(null);
      setModalSymbol("");

      addLog(`🚀 Optimizasyon başlıyor → ${symbol} [${config.riskProfile.toUpperCase()}]`); // ← GÜNCELLENDİ

      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol,
          timeframe: config.timeframe,
          iterations: config.iterations,
          cpu: config.cpu,
          sourceMode: config.sourceMode,
          csvPath: config.csvPath,
          start: config.start,
          end: config.end,
          riskProfile: config.riskProfile, // ← YENİ!
        }),
      });

      if (!res.ok) {
        toast.error("Optimizasyon API hatası!");
        addLog("❌ Optimizasyon API hatası");
        return;
      }

      const json = await res.json();
      const bestReturn = Number(json?.optimizer?.best_result?.score || 0);

      // modal data
      setModalResult({
        bestParams: json.optimizer.best_params,
        bestReturn,
        results: json.optimizer?.top25 || [],
      });

      setModalSymbol(symbol);

      addLog(`✅ Tamamlandı | Best Score: ${bestReturn.toFixed(2)}`);
      toast.success("Optimizasyon tamamlandı!");

      setProgress(100);
      setModalOpen(true);
    } catch (err) {
      console.error(err);
      toast.error("Beklenmeyen hata oluştu.");
      addLog("❌ Beklenmeyen hata");
    } finally {
      setIsRunning(false);
      setTimeout(() => setProgress(0), 1500);
    }
  }, [selectedCoins, config, addLog]);

  // ---------------------------------------------------
  // RENDER
  // ---------------------------------------------------
  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-50">
      {/* HEADER */}
      <div className="p-4 border-b border-slate-800 text-xl font-semibold">
        ⚙️ UltraFastTrader — Optimizer Panel
      </div>

      {/* MAIN GRID */}
      <div className="grid grid-cols-12 gap-4 p-4 flex-1 overflow-hidden">

        {/* LEFT — Settings */}
        <section className="col-span-3 flex flex-col space-y-4">
          <StrategyPanel
            config={config}
            onConfigChange={setConfig}
            onRun={runOptimization}
            isRunning={isRunning}
          />

          <CoinPanel
            coins={coins}
            loading={loadingCoins}
            selectedCoins={selectedCoins}
            onSelectCoins={setSelectedCoins}
          />
        </section>

        {/* CENTER — Logs */}
        <section className="col-span-6 flex flex-col">
          <BottomPanel logs={logs} isRunning={isRunning} progress={progress} />
        </section>

        {/* RIGHT — Summary */}
        <section className="col-span-3 flex flex-col bg-slate-900 border border-slate-800 rounded-lg p-4">
          <h3 className="text-lg font-semibold mb-3">📊 Özet</h3>

          <p className="text-slate-400 text-sm">
            Coin: <span className="font-semibold text-white">{selectedCoins[0] || "-"}</span>
          </p>
          <p className="text-slate-400 text-sm">
            Iterations: <span className="font-semibold text-white">{config.iterations}</span>
          </p>
          <p className="text-slate-400 text-sm">
            CPU: <span className="font-semibold text-white">{config.cpu}</span>
          </p>
          <p className="text-slate-400 text-sm">
            Risk Profile: <span className="font-semibold text-white capitalize">{config.riskProfile}</span>
          </p>
        </section>
      </div>

      {/* MODAL */}
      <OptimizationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        result={modalResult}
        symbol={modalSymbol}
      />
    </div>
  );
}