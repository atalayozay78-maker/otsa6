"use client";

function getDefaultDates() {
  const today = new Date();
  const end = today.toISOString().slice(0, 10);

  const yearAgo = new Date();
  yearAgo.setDate(today.getDate() - 365);
  const start = yearAgo.toISOString().slice(0, 10);

  return { start, end };
}

import { useState, useCallback } from "react";
import ConfigPanel from "./ConfigPanel";
import ResultsView from "./ResultsView";
import LogPanel from "./LogPanel";
import RunButton from "./RunButton";

export default function OptimizerDashboard() {
  const { start, end } = getDefaultDates();

  const [config, setConfig] = useState({
    symbol: "BTCUSDT",
    timeframe: "1h",
    iterations: 60,
    cpu: 6,
    sourceMode: "csv",
    csvPath: "data/btc.csv",
    start,
    end,
  });

  const [logs, setLogs] = useState<string[]>([]);
  const [results, setResults] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);

  const addLog = useCallback((msg: string) => {
    setLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] ${msg}`]);
  }, []);

  return (
    <div className="grid grid-cols-12 gap-4 p-4 h-[calc(100vh-60px)] bg-slate-950 text-white">
      <div className="col-span-3 bg-slate-900 rounded-xl border border-slate-800 p-4 overflow-auto">
        <ConfigPanel config={config} onChange={setConfig} />
        <RunButton
          config={config}
          setResults={setResults}
          setLogs={setLogs}
          setIsRunning={setIsRunning}
          isRunning={isRunning}
          addLog={addLog}
        />
      </div>

      <div className="col-span-6 bg-slate-900 rounded-xl border border-slate-800 p-4 overflow-auto">
        <ResultsView results={results} isRunning={isRunning} />
      </div>

      <div className="col-span-3 bg-slate-900 rounded-xl border border-slate-800 p-4 overflow-auto">
        <LogPanel logs={logs} />
      </div>
    </div>
  );
}
