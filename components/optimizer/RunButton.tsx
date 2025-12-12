"use client";

import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function RunButton({
  config,
  setResults,
  setLogs,
  setIsRunning,
  isRunning,
  addLog
}: any) {

  async function runOptimizer() {
    setIsRunning(true);
    setResults(null);
    setLogs([]);

    addLog("🚀 Optimizasyon başlatılıyor...");

    // ===============================
    // CSV YOLU OTOMATİK BURADA AYARLANIYOR
    // ===============================
    const autoCsvPath = `engine/data/cache/${config.symbol}_${config.timeframe}.csv`;

    const payload = {
      ...config,
      csvPath: autoCsvPath,
    };

    addLog(`Backend'e gönderilen payload:`);
    addLog(JSON.stringify(payload, null, 2));

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Request failed with status code ${res.status}`);
      }

      const data = await res.json();
      setResults(data);
      addLog("✅ Optimizasyon tamamlandı.");
    } catch (err: any) {
      addLog(`❌ Hata: ${err.message}`);
      toast.error("Optimizer error");
    }

    setIsRunning(false);
  }

  return (
    <Button
      className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold mt-4"
      onClick={runOptimizer}
      disabled={isRunning}
    >
      🚀 Optimize Et
    </Button>
  );
}
