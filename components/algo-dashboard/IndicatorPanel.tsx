"use client";

import { useEffect, useRef } from "react";
import { createChart } from "lightweight-charts";

export default function IndicatorPanel({ indicator }) {
  // Eğer indicator gelmediyse bile çökmemesi için koruma
  if (!indicator) {
    return (
      <div className="p-4 bg-slate-800/40 rounded-xl text-slate-400 text-sm">
        Loading indicators...
      </div>
    );
  }

  const rsi = indicator.rsi ?? [];
  const macd = indicator.macd?.macd ?? [];
  const signal = indicator.macd?.signal ?? [];
  const volume = indicator.volume ?? [];
  const atr = indicator.atr ?? [];

  const chartRef = useRef(null);

  useEffect(() => {
    if (!chartRef.current) return;

    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: 200,
      layout: { background: { color: "#0d1117" }, textColor: "#e5e7eb" },
      grid: {
        vertLines: { color: "#1f2937" },
        horzLines: { color: "#1f2937" },
      },
      timeScale: { borderColor: "#374151" },
    });

    // RSI
    const rsiLine = chart.addLineSeries({
      color: "#a855f7",
      lineWidth: 2,
    });

    if (rsi.length > 0) {
      rsiLine.setData(rsi);
    }

    // MACD
    const macdLine = chart.addLineSeries({
      color: "#3b82f6",
      lineWidth: 1.5,
    });

    if (macd.length > 0) macdLine.setData(macd);

    // SIGNAL
    const signalLine = chart.addLineSeries({
      color: "#ef4444",
      lineWidth: 1.5,
    });

    if (signal.length > 0) signalLine.setData(signal);

    // VOLUME
    const volSeries = chart.addHistogramSeries({
      color: "#22c55e",
    });

    if (volume.length > 0) volSeries.setData(volume);

    // ATR
    const atrLine = chart.addLineSeries({
      color: "#fbbf24",
      lineWidth: 1.5,
    });

    if (atr.length > 0) atrLine.setData(atr);

    const resize = () => {
      chart.applyOptions({ width: chartRef.current.clientWidth });
    };
    window.addEventListener("resize", resize);

    return () => {
      window.removeEventListener("resize", resize);
      chart.remove();
    };
  }, [indicator]);

  return (
    <div
      ref={chartRef}
      className="w-full border border-gray-700 rounded-xl mt-4"
    />
  );
}
