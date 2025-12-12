"use client";

interface BottomPanelProps {
  logs: string[];
  isRunning: boolean;
}

export function BottomPanel({ logs, isRunning }: BottomPanelProps) {
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 h-full flex flex-col">
      <h2 className="text-lg font-semibold mb-3">Logs</h2>

      <div className="flex-1 overflow-auto bg-slate-800 p-3 rounded-md text-sm space-y-1 border border-slate-700">
        {logs.length === 0 ? (
          <p className="text-slate-500 text-xs">Henüz log yok.</p>
        ) : (
          logs.map((log, idx) => (
            <div key={idx} className="text-slate-300">
              {log}
            </div>
          ))
        )}
      </div>

      {isRunning && (
        <p className="text-yellow-400 text-xs mt-2">Optimizer çalışıyor...</p>
      )}
    </div>
  );
}



