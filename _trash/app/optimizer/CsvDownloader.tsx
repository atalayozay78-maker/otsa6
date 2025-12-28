"use client";

import { useState } from "react";

const COINS = [
  "BTCUSDT", "ETHUSDT", "BNBUSDT", "XRPUSDT", "SOLUSDT",
  "ADAUSDT", "DOGEUSDT", "AVAXUSDT", "DOTUSDT", "LINKUSDT",
  "TRXUSDT", "LTCUSDT", "UNIUSDT", "MATICUSDT", "ATOMUSDT"
];

const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "1d"];

export default function CsvDownloader({ onDownloaded }: any) {
  const today = new Date().toISOString().slice(0, 10);
  const lastYear = new Date(Date.now() - 365 * 86400000)
    .toISOString()
    .slice(0, 10);

  const [symbol, setSymbol] = useState("BTCUSDT");
  const [timeframe, setTf] = useState("1h");
  const [start, setStart] = useState(lastYear);
  const [end, setEnd] = useState(today);
  const [log, setLog] = useState("");

  async function download() {
    setLog("İndiriliyor...");

    const res = await fetch("/api/data", {
      method: "POST",
      body: JSON.stringify({ symbol, timeframe, start, end }),
    });

    const json = await res.json();

    if (!json.ok) return setLog("Hata: " + json.error);

    if (json.cached) {
      setLog("📂 Dosya zaten var, cache kullanıldı");
    } else {
      setLog("✔ İndirildi ve kaydedildi");
    }

    onDownloaded(json.path);
  }

  return (
    <div className="p-4 bg-slate-900 rounded-lg border border-slate-700 text-white space-y-4">

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label>Coin</label>
          <select
            className="w-full bg-slate-800 p-2 rounded"
            value={symbol}
            onChange={(e) => setSymbol(e.target.value)}
          >
            {COINS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label>Timeframe</label>
          <select
            className="w-full bg-slate-800 p-2 rounded"
            value={timeframe}
            onChange={(e) => setTf(e.target.value)}
          >
            {TIMEFRAMES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label>Start</label>
          <input
            type="date"
            className="w-full bg-slate-800 p-2 rounded"
            value={start}
            onChange={(e) => setStart(e.target.value)}
          />
        </div>
        <div>
          <label>End</label>
          <input
            type="date"
            className="w-full bg-slate-800 p-2 rounded"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
          />
        </div>
      </div>

      <button
        onClick={download}
        className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold p-2 rounded"
      >
        CSV İndir / Yükle
      </button>

      <div className="text-sm text-slate-400">{log}</div>
    </div>
  );
}
