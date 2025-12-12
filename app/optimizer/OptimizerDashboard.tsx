"use client";

import { useState } from "react";
import CsvDownloader from "./CsvDownloader";
import RunButton from "./RunButton";
import ResultsView from "./ResultsView";
import LogPanel from "./LogPanel";

export default function OptimizerDashboard() {
  const [csvPath, setCsvPath] = useState<string | null>(null);
  const [results, setResults] = useState<any>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);

  return (
    <div className="grid grid-cols-12 gap-4 p-4 h-[calc(100vh-60px)] bg-slate-950 text-white">

      {/* LEFT */}
      <div className="col-span-3 bg-slate-900 rounded-xl border border-slate-800 p-4 space-y-4 overflow-auto">

        <CsvDownloader onDownloaded={(p: string) => setCsvPath(p)} />

        <RunButton
          csvPath={csvPath}
          setResults={setResults}
          setLogs={setLogs}
          isRunning={isRunning}
          setIsRunning={setIsRunning}
        />
      </div>

      {/* CENTER */}
      <div className="col-span-6 bg-slate-900 rounded-xl border border-slate-800 p-4 overflow-auto">
        <ResultsView results={results} isRunning={isRunning} />
      </div>

      {/* RIGHT */}
      <div className="col-span-3 bg-slate-900 rounded-xl border border-slate-800 p-4 overflow-auto">
        <LogPanel logs={logs} />
      </div>
    </div>
  );
}
