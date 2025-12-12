"use client";

interface LogPanelProps {
  logs: string[];
}

export default function LogPanel({ logs }: LogPanelProps) {
  return (
    <div className="h-full text-sm overflow-auto space-y-1">
      {logs.length === 0 && (
        <div className="text-slate-500">Henüz log yok...</div>
      )}

      {logs.map((log, i) => (
        <div key={i} className="text-slate-300">
          {log}
        </div>
      ))}
    </div>
  );
}
