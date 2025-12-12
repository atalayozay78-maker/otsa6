"use client";

export default function ResultsPanel({ logs, results, isOptimizing }: any) {
  return (
    <>
      {/* LOGS */}
      {logs && logs.length > 0 && (
        <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            📋 Logs
            {isOptimizing && <span className="ml-2 animate-pulse">⏳</span>}
          </h3>
          <div className="bg-black/50 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-sm space-y-1">
            {logs.map((log: string, i: number) => (
              <div key={i} className="text-slate-300">
                {log}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* RESULTS */}
      {results && results.length > 0 && (
        <div className="bg-slate-900/50 backdrop-blur border border-slate-800 rounded-xl p-6">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            🏆 Results ({results.length} coins)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {results.map((result: any, i: number) => (
              <div
                key={i}
                className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-lg p-5 hover:border-blue-500 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="font-bold text-xl">{result.coin}</span>
                  <span
                    className={`px-3 py-1 rounded-full text-sm font-bold ${
                      parseFloat(result.total_return) > 0
                        ? "bg-green-500/20 text-green-400"
                        : "bg-red-500/20 text-red-400"
                    }`}
                  >
                    {result.total_return}
                  </span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Win Rate:</span>
                    <span className="font-bold">{result.win_rate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Trades:</span>
                    <span className="font-bold">{result.total_trades}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Max DD:</span>
                    <span className="font-bold text-red-400">{result.max_drawdown}</span>
                  </div>
                  {result.sharpe_ratio && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Sharpe:</span>
                      <span className="font-bold">{result.sharpe_ratio}</span>
                    </div>
                  )}
                  {result.profit_factor && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Profit Factor:</span>
                      <span className="font-bold">{result.profit_factor}</span>
                    </div>
                  )}
                </div>
                {result.best_params && (
                  <details className="mt-4">
                    <summary className="cursor-pointer text-blue-400 text-sm hover:text-blue-300">
                      📊 Best Parameters
                    </summary>
                    <pre className="mt-2 bg-black/30 rounded p-2 text-xs overflow-x-auto max-h-40 overflow-y-auto">
                      {JSON.stringify(result.best_params, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
