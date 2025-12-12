"use client";

import { useEffect, useRef } from "react";
import { createChart, CrosshairMode } from "lightweight-charts";
import { buildTradeMarkers } from "./helpers/markerBuilder";
import { buildGridMarkers } from "./helpers/gridBuilder";
import { buildPnLLines } from "./helpers/lineBuilder";

export default function ChartEngine({ candles, trades, grid }) {
  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current) return;

    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: 550,
      layout: {
        background: { color: "#0d1117" },
        textColor: "#e5e7eb",
      },
      grid: {
        vertLines: { color: "#1f2937" },
        horzLines: { color: "#1f2937" },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
      },
      timeScale: {
        borderColor: "#374151",
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#10b981",
      downColor: "#ef4444",
      borderUpColor: "#10b981",
      borderDownColor: "#ef4444",
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    // Add candle data
    candleSeries.setData(candles);

    // Add Buy/Sell/Exit markers
    candleSeries.setMarkers(buildTradeMarkers(trades));

    // Add grid trading lines
    buildGridMarkers(chart, grid);

    // Add PnL lines
    buildPnLLines(chart, trades);

    function resize() {
      chart.applyOptions({ width: chartRef.current.clientWidth });
    }
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      chart.remove();
    };
  }, [candles, trades, grid]);

  return (
    <div className="w-full border border-gray-700 rounded-lg" ref={chartRef} />
  );
}
