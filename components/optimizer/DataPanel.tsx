"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectItem,
  SelectTrigger,
  SelectContent,
  SelectValue
} from "@/components/ui/select";

export default function DataPanel() {
  const [config, setConfig] = useState({
    symbol: "BTCUSDT",
    timeframe: "1h",
    source: "binanceFutures",
    start: "",
    end: "",
    csvPath: "data/btc.csv",
  });

  // 🔥 Tek bir update fonksiyonu
  function update(key: string, value: any) {
    setConfig((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="h-full bg-[#2A2E39] border border-[#3A3F4B] p-4 rounded-lg space-y-4 overflow-auto">
      <h2 className="text-lg font-semibold mb-2">📡 Market Data</h2>

      {/* Symbol */}
      <div>
        <label className="text-sm text-slate-300">Symbol</label>
        <Input
          className="bg-[#1E222D] border-[#3A3F4B]"
          value={config.symbol}
          onChange={(e) => update("symbol", e.target.value)}
        />
      </div>

      {/* Timeframe */}
      <div>
        <label className="text-sm text-slate-300">Timeframe</label>
        <Select
          value={config.timeframe}
          onValueChange={(v) => update("timeframe", v)}
        >
          <SelectTrigger className="bg-[#1E222D] border-[#3A3F4B] text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#2A2E39] text-white">
            <SelectItem value="1m">1m</SelectItem>
            <SelectItem value="5m">5m</SelectItem>
            <SelectItem value="15m">15m</SelectItem>
            <SelectItem value="1h">1h</SelectItem>
            <SelectItem value="4h">4h</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Source */}
      <div>
        <label className="text-sm text-slate-300">Data Source</label>
        <Select
          value={config.source}
          onValueChange={(v) => update("source", v)}
        >
          <SelectTrigger className="bg-[#1E222D] border-[#3A3F4B]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#2A2E39] text-white">
            <SelectItem value="csv">CSV</SelectItem>
            <SelectItem value="binanceRest">Binance REST</SelectItem>
            <SelectItem value="binanceFutures">Binance Futures</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* CSV Path */}
      {config.source === "csv" && (
        <div>
          <label className="text-sm text-slate-300">CSV Path</label>
          <Input
            className="bg-[#1E222D] border-[#3A3F4B]"
            value={config.csvPath}
            onChange={(e) => update("csvPath", e.target.value)}
          />
        </div>
      )}

      {/* Start */}
      <div>
        <label className="text-sm text-slate-300">Start Date</label>
        <Input
          className="bg-[#1E222D] border-[#3A3F4B]"
          value={config.start}
          onChange={(e) => update("start", e.target.value)}
          placeholder="2022-01-01"
        />
      </div>

      {/* End */}
      <div>
        <label className="text-sm text-slate-300">End Date</label>
        <Input
          className="bg-[#1E222D] border-[#3A3F4B]"
          value={config.end}
          onChange={(e) => update("end", e.target.value)}
          placeholder="2023-01-01"
        />
      </div>

      <Button className="w-full bg-[#2962FF] hover:bg-[#0039CB]">
        Load Data
      </Button>
    </div>
  );
}
