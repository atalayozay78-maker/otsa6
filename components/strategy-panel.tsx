"use client";

import { useState } from "react";

// 🔥 SHADCN UI – DOĞRU IMPORTLAR
import { Card } from "../ui/card";
import { Label } from "../ui/label";
import { Input } from "../ui/input";
import {
  Select,
  SelectTrigger,
  SelectItem,
  SelectContent,
  SelectValue,
} from "../ui/select";

interface StrategyPanelProps {
  onConfigChange: (config: any) => void;
}

export function StrategyPanel({ onConfigChange }: StrategyPanelProps) {
  const [timeframe, setTimeframe] = useState("1h");
  const [iterations, setIterations] = useState(60);
  const [cpu, setCpu] = useState(6);
  const [sourceMode, setSourceMode] = useState("csv");
  const [csvPath, setCsvPath] = useState("data/btc.csv");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [riskProfile, setRiskProfile] = useState<"safe" | "balanced" | "aggressive">("balanced"); // ← YENİ!

  const updateConfig = () => {
    onConfigChange({
      timeframe,
      iterations,
      cpu,
      sourceMode,
      csvPath,
      start,
      end,
      riskProfile, // ← YENİ!
    });
  };

  // Risk Profile açıklamaları
  const riskDescriptions = {
    safe: "🛡️ Geniş SL (1.5-3.0x ATR), küçük TP (2.0-4.0x ATR), trend filtreleri aktif",
    balanced: "⚖️ Orta risk (SL: 1.0-2.5x ATR, TP: 2.0-5.0x ATR), bazı filtreler aktif",
    aggressive: "🚀 Dar SL (0.5-2.0x ATR), büyük TP (3.0-6.0x ATR), filtreler kapalı",
  };

  return (
    <Card className="p-4 bg-slate-800 text-white border-slate-700">
      <h2 className="text-xl font-bold mb-4">Strateji Ayarları</h2>

      {/* Risk Profile */}
      <div className="mb-4">
        <Label>Risk Profile</Label>
        <Select
          value={riskProfile}
          onValueChange={(v: "safe" | "balanced" | "aggressive") => {
            setRiskProfile(v);
            updateConfig();
          }}
        >
          <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
            <SelectValue placeholder="Seç..." />
          </SelectTrigger>

          <SelectContent className="bg-slate-800">
            <SelectItem value="safe">🛡️ Safe (Güvenli)</SelectItem>
            <SelectItem value="balanced">⚖️ Balanced (Dengeli)</SelectItem>
            <SelectItem value="aggressive">🚀 Aggressive (Agresif)</SelectItem>
          </SelectContent>
        </Select>

        {/* Risk Profile Açıklaması */}
        <p className="mt-2 text-xs text-slate-400">
          {riskDescriptions[riskProfile]}
        </p>
      </div>

      {/* Timeframe */}
      <div className="mb-4">
        <Label>Timeframe</Label>
        <Select
          value={timeframe}
          onValueChange={(v) => {
            setTimeframe(v);
            updateConfig();
          }}
        >
          <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
            <SelectValue placeholder="Seç..." />
          </SelectTrigger>

          <SelectContent className="bg-slate-800">
            <SelectItem value="1m">1m</SelectItem>
            <SelectItem value="5m">5m</SelectItem>
            <SelectItem value="15m">15m</SelectItem>
            <SelectItem value="1h">1h</SelectItem>
            <SelectItem value="4h">4h</SelectItem>
            <SelectItem value="1d">1d</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Iterations */}
      <div className="mb-4">
        <Label>Iterations (Varsayılan: 60)</Label>
        <Input
          type="number"
          value={iterations}
          className="bg-slate-700 border-slate-600"
          onChange={(e) => {
            setIterations(Number(e.target.value));
            updateConfig();
          }}
        />
      </div>

      {/* CPU */}
      <div className="mb-4">
        <Label>CPU (Varsayılan: 6)</Label>
        <Input
          type="number"
          value={cpu}
          className="bg-slate-700 border-slate-600"
          onChange={(e) => {
            setCpu(Number(e.target.value));
            updateConfig();
          }}
        />
      </div>

      {/* Source mode */}
      <div className="mb-4">
        <Label>Data Source</Label>
        <Select
          value={sourceMode}
          onValueChange={(v) => {
            setSourceMode(v);
            updateConfig();
          }}
        >
          <SelectTrigger className="bg-slate-700 border-slate-600 text-white">
            <SelectValue placeholder="Seç..." />
          </SelectTrigger>

          <SelectContent className="bg-slate-800">
            <SelectItem value="csv">CSV</SelectItem>
            <SelectItem value="binance">Binance</SelectItem>
            <SelectItem value="api">Custom API</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* CSV Path */}
      {sourceMode === "csv" && (
        <div className="mb-4">
          <Label>CSV Path</Label>
          <Input
            value={csvPath}
            className="bg-slate-700 border-slate-600"
            onChange={(e) => {
              setCsvPath(e.target.value);
              updateConfig();
            }}
          />
        </div>
      )}

      {/* Start / End */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label>Start</Label>
          <Input
            placeholder="2020-01-01"
            value={start}
            className="bg-slate-700 border-slate-600"
            onChange={(e) => {
              setStart(e.target.value);
              updateConfig();
            }}
          />
        </div>

        <div>
          <Label>End</Label>
          <Input
            placeholder="2024-01-01"
            value={end}
            className="bg-slate-700 border-slate-600"
            onChange={(e) => {
              setEnd(e.target.value);
              updateConfig();
            }}
          />
        </div>
      </div>
    </Card>
  );
}