"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export default function OptimizerPanel({ onResult }: { onResult: (r: any) => void }) {

  // --- TARİHLERİ AUTO SET ET ---
  function getTodayISO() {
    return new Date().toISOString().slice(0, 10);
  }

  function getOneYearAgoISO() {
    const d = new Date();
    d.setDate(d.getDate() - 365);
    return d.toISOString().slice(0, 10);
  }

  // --- STATE ---
  const [timeframe, setTimeframe] = useState("1h");
  const [iterations, setIterations] = useState(50);
  const [cpu, setCpu] = useState(6);
  const [sourceMode, setSourceMode] = useState("csv");
  const [csvPath, setCsvPath] = useState("data/btc.csv");
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [start, setStart] = useState(getOneYearAgoISO());
  const [end, setEnd] = useState(getTodayISO());
  const [loading, setLoading] = useState(false);

  // ------------------------------------------------------
  // RUN OPTIMIZER
  // ------------------------------------------------------
  async function runOptimizer() {
    setLoading(true);
    toast("Optimizer başlatılıyor...");

    try {
      const res = await fetch("/api/optimizer/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          timeframe,
          iterations,
          cpu,
          sourceMode,
          csvPath,
          symbol,
          start,
          end,
        }),
      });

      const data = await res.json();

      if (data.error) {
        toast.error("Optimizer hata verdi: " + data.error);
      } else {
        toast.success("Optimizer tamamlandı!");
        onResult(data);
      }
    } catch (err) {
      toast.error("UI → Optimizer iletişim hatası");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="p-4 bg-slate-800 text-white border-slate-700 space-y-4">
      <h2 className="text-xl font-bold mb-2">Optimizer Ayarları</h2>

      {/* SYMBOL */}
      <div>
        <label className="text-sm text-slate-300">Symbol</label>
        <Input
          className="bg-slate-700 border-slate-600"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
        />
      </div>

      {/* TIMEFRAME */}
      <div>
        <label className="text-sm text-slate-300">Timeframe</label>
        <Select value={timeframe} onValueChange={setTimeframe}>
          <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
            <SelectValue placeholder="Seç" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800">
            <SelectItem value="1m">1m</SelectItem>
            <SelectItem value="5m">5m</SelectItem>
            <SelectItem value="15m">15m</SelectItem>
            <SelectItem value="1h">1h</SelectItem>
            <SelectItem value="4h">4h</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* ITERATIONS */}
      <div>
        <label className="text-sm text-slate-300">Iterations (Varsayılan: 50)</label>
        <Input
          type="number"
          className="bg-slate-700 border-slate-600"
          value={iterations}
          onChange={(e) => setIterations(Number(e.target.value))}
        />
      </div>

      {/* CPU */}
      <div>
        <label className="text-sm text-slate-300">CPU (Workers)</label>
        <Input
          type="number"
          className="bg-slate-700 border-slate-600"
          value={cpu}
          onChange={(e) => setCpu(Number(e.target.value))}
        />
      </div>

      {/* DATA SOURCE */}
      <div>
        <label className="text-sm text-slate-300">Data Kaynağı</label>
        <Select value={sourceMode} onValueChange={setSourceMode}>
          <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
            <SelectValue placeholder="Seç" />
          </SelectTrigger>
          <SelectContent className="bg-slate-800">
            <SelectItem value="csv">CSV</SelectItem>
            <SelectItem value="binanceRest">Binance REST</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* CSV PATH */}
      {sourceMode === "csv" && (
        <div>
          <label className="text-sm text-slate-300">CSV Path</label>
          <Input
            className="bg-slate-700 border-slate-600"
            value={csvPath}
            onChange={(e) => setCsvPath(e.target.value)}
          />
        </div>
      )}

      {/* START DATE */}
      <div>
        <label className="text-sm text-slate-300">Start Date</label>
        <Input
          type="date"
          className="bg-slate-700 border-slate-600"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </div>

      {/* END DATE */}
      <div>
        <label className="text-sm text-slate-300">End Date</label>
        <Input
          type="date"
          className="bg-slate-700 border-slate-600"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </div>

      {/* RUN BUTTON */}
      <Button
        onClick={runOptimizer}
        disabled={loading}
        className="w-full bg-yellow-500 hover:bg-yellow-600 text-black"
      >
        {loading ? "⏳ Çalışıyor..." : "🚀 Run Optimizer"}
      </Button>
    </Card>
  );
}
