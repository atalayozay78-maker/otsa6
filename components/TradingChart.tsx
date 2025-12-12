'use client';

import { useEffect, useRef, useState } from 'react';
import { createChart, IChartApi, ISeriesApi, Time } from 'lightweight-charts';

interface Trade {
  type: 'LONG' | 'SHORT';
  entry_price: number;
  exit_price: number;
  entry_time: string;
  exit_time: string;
  duration_hours: number;
  position_size: number;
  pnl: number;
  pnl_pct: number;
  balance_after: number;
  exit_reason: string;
}

interface OHLCVData {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface TradingChartProps {
  ohlcv: OHLCVData[];
  trades: Trade[];
  symbol: string;
}

export default function TradingChart({ ohlcv, trades, symbol }: TradingChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current || !ohlcv || ohlcv.length === 0) return;

    // Chart oluştur
    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: 500,
      layout: {
        background: { color: '#0a0e27' },
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { color: '#1e2235' },
        horzLines: { color: '#1e2235' },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: '#2B2B43',
      },
      timeScale: {
        borderColor: '#2B2B43',
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Candlestick serisi
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    });

    // OHLCV verisini formatla
    const formattedData = ohlcv.map((candle) => ({
      time: (new Date(candle.timestamp).getTime() / 1000) as Time,
      open: candle.open,
      high: candle.high,
      low: candle.low,
      close: candle.close,
    }));

    candlestickSeries.setData(formattedData);

    // Trade marker'ları ekle
    const markers: any[] = [];

    trades.forEach((trade) => {
      const entryTime = (new Date(trade.entry_time).getTime() / 1000) as Time;
      const exitTime = (new Date(trade.exit_time).getTime() / 1000) as Time;

      // Entry marker
      markers.push({
        time: entryTime,
        position: trade.type === 'LONG' ? 'belowBar' : 'aboveBar',
        color: trade.type === 'LONG' ? '#26a69a' : '#ef5350',
        shape: trade.type === 'LONG' ? 'arrowUp' : 'arrowDown',
        text: `${trade.type} ENTRY @ ${trade.entry_price}`,
      });

      // Exit marker
      markers.push({
        time: exitTime,
        position: trade.type === 'LONG' ? 'aboveBar' : 'belowBar',
        color: trade.pnl > 0 ? '#4caf50' : '#f44336',
        shape: 'circle',
        text: `EXIT @ ${trade.exit_price} (${trade.pnl_pct > 0 ? '+' : ''}${trade.pnl_pct}%)`,
      });
    });

    candlestickSeries.setMarkers(markers);

    // Resize handler
    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [ohlcv, trades]);

  // Trade istatistikleri
  const totalPnl = trades.reduce((sum, t) => sum + t.pnl, 0);
  const winningTrades = trades.filter((t) => t.pnl > 0);
  const losingTrades = trades.filter((t) => t.pnl < 0);
  const winRate = trades.length > 0 ? (winningTrades.length / trades.length) * 100 : 0;
  const avgWin = winningTrades.length > 0 ? winningTrades.reduce((sum, t) => sum + t.pnl, 0) / winningTrades.length : 0;
  const avgLoss = losingTrades.length > 0 ? losingTrades.reduce((sum, t) => sum + t.pnl, 0) / losingTrades.length : 0;
  const profitFactor = avgLoss !== 0 ? Math.abs(avgWin / avgLoss) : 0;

  return (
    <div className="space-y-4">
      {/* Chart */}
      <div className="bg-[#0a0e27] rounded-lg p-4 border border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-bold text-white">{symbol} - Trading Chart</h3>
          <div className="flex gap-4 text-sm">
            <div className="text-green-400">
              <span className="text-gray-400">Total Trades:</span> {trades.length}
            </div>
            <div className={totalPnl >= 0 ? 'text-green-400' : 'text-red-400'}>
              <span className="text-gray-400">Total PNL:</span> ${totalPnl.toFixed(2)}
            </div>
            <div className="text-blue-400">
              <span className="text-gray-400">Win Rate:</span> {winRate.toFixed(1)}%
            </div>
          </div>
        </div>
        <div ref={chartContainerRef} />
      </div>

      {/* İstatistikler */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-gray-400 text-sm mb-1">Winning Trades</div>
          <div className="text-green-400 text-2xl font-bold">{winningTrades.length}</div>
          <div className="text-gray-500 text-xs">Avg: ${avgWin.toFixed(2)}</div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-gray-400 text-sm mb-1">Losing Trades</div>
          <div className="text-red-400 text-2xl font-bold">{losingTrades.length}</div>
          <div className="text-gray-500 text-xs">Avg: ${avgLoss.toFixed(2)}</div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-gray-400 text-sm mb-1">Profit Factor</div>
          <div className="text-blue-400 text-2xl font-bold">{profitFactor.toFixed(2)}</div>
          <div className="text-gray-500 text-xs">{profitFactor > 1 ? 'Good' : 'Poor'}</div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="text-gray-400 text-sm mb-1">Final Balance</div>
          <div className="text-yellow-400 text-2xl font-bold">
            ${trades.length > 0 ? trades[trades.length - 1].balance_after.toFixed(2) : '0.00'}
          </div>
          <div className="text-gray-500 text-xs">
            {totalPnl >= 0 ? '+' : ''}
            {((totalPnl / 10000) * 100).toFixed(2)}%
          </div>
        </div>
      </div>

      {/* Trade Listesi */}
      <div className="bg-gray-900 rounded-lg border border-gray-800">
        <div className="p-4 border-b border-gray-800">
          <h3 className="text-lg font-bold text-white">Trade History ({trades.length} trades)</h3>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-800 sticky top-0">
              <tr>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">#</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Type</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Entry Price</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Exit Price</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Entry Time</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Exit Time</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Duration</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Size (USDT)</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">PNL</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">PNL %</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Balance After</th>
                <th className="px-4 py-3 text-left text-gray-400 font-medium">Exit Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {trades.map((trade, index) => (
                <tr
                  key={index}
                  className={`hover:bg-gray-800 cursor-pointer transition-colors ${
                    selectedTrade === trade ? 'bg-gray-800' : ''
                  }`}
                  onClick={() => setSelectedTrade(trade)}
                >
                  <td className="px-4 py-3 text-gray-300">{index + 1}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-bold ${
                        trade.type === 'LONG'
                          ? 'bg-green-500/20 text-green-400'
                          : 'bg-red-500/20 text-red-400'
                      }`}
                    >
                      {trade.type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-300 font-mono">${trade.entry_price}</td>
                  <td className="px-4 py-3 text-gray-300 font-mono">${trade.exit_price}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{trade.entry_time}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{trade.exit_time}</td>
                  <td className="px-4 py-3 text-gray-400">{trade.duration_hours.toFixed(1)}h</td>
                  <td className="px-4 py-3 text-gray-300 font-mono">${trade.position_size.toFixed(2)}</td>
                  <td
                    className={`px-4 py-3 font-bold font-mono ${
                      trade.pnl >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                  </td>
                  <td
                    className={`px-4 py-3 font-bold ${
                      trade.pnl_pct >= 0 ? 'text-green-400' : 'text-red-400'
                    }`}
                  >
                    {trade.pnl_pct >= 0 ? '+' : ''}
                    {trade.pnl_pct.toFixed(2)}%
                  </td>
                  <td className="px-4 py-3 text-yellow-400 font-mono">${trade.balance_after.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded text-xs ${
                        trade.exit_reason === 'take_profit'
                          ? 'bg-green-500/20 text-green-400'
                          : trade.exit_reason === 'stop_loss'
                          ? 'bg-red-500/20 text-red-400'
                          : 'bg-blue-500/20 text-blue-400'
                      }`}
                    >
                      {trade.exit_reason.replace('_', ' ').toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
