"use client";

import { useEffect, useRef } from "react";
import { createChart, CrosshairMode } from "lightweight-charts";

// Overlay Components
import TickerBox from "./TickerBox";
import OrderBook from "./OrderBook";

export default function ChartView({
  candles = [],
  trades = [],
  gridLevels = [],
}) {
  const chartRef = useRef(null);
  const chartInstance = useRef(null);

  const normalizeTime = (t) => {
    if (!t) return undefined;
    return t > 2000000000 ? Math.floor(t / 1000) : t;
  };

  useEffect(() => {
    if (!chartRef.current) return;

    if (chartInstance.current) {
      chartInstance.current.remove();
    }

    // -------------------------------
    // CREATE CHART
    // -------------------------------
    const chart = createChart(chartRef.current, {
      width: chartRef.current.clientWidth,
      height: chartRef.current.clientHeight,
      layout: {
        background: { color: "#0d1117" },
        textColor: "#e2e8f0",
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
      rightPriceScale: {
        borderColor: "#374151",
      },
    });

    chartInstance.current = chart;

    // -------------------------------
    // DISABLE UGLY BUILT-IN TOOLTIP
    // (DOĞRU YER → CHART, CANDLE DEĞİL!)
    // -------------------------------
    chart.applyOptions({
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { visible: false },
        horzLine: { visible: false },
      },
    });

    // -------------------------------
    // CANDLE SERIES
    // -------------------------------
    const candleSeries = chart.addCandlestickSeries({
      upColor: "#0ECB81",
      downColor: "#F6465D",
      borderUpColor: "#0ECB81",
      borderDownColor: "#F6465D",
      wickUpColor: "#0ECB81",
      wickDownColor: "#F6465D",
    });

    const normalizedCandles = candles.map((c) => ({
      ...c,
      time: normalizeTime(c.time),
    }));

    candleSeries.setData(normalizedCandles);

    // -------------------------------
    // ATR STOP (MOR) + ATR TP (YEŞİL)
    // -------------------------------
    const atrSL = chart.addLineSeries({
      color: "#a020f0",
      lineWidth: 2,
      lineStyle: 2,
    });

    const atrTP = chart.addLineSeries({
      color: "#00c853",
      lineWidth: 2,
      lineStyle: 2,
    });

    const slData = [];
    const tpData = [];

    trades.forEach((t) => {
      if (!t.entryPrice || !t.atr) return;

      const entry = t.entryPrice;
      const atr = t.atr;
      const start = normalizeTime(t.entryTime);
      const end = normalizeTime(t.exitTime ?? t.entryTime + 60);

      const sl = entry - atr * t.slMultiplier;
      const tp = entry + atr * t.tpMultiplier;

      slData.push({ time: start, value: sl });
      slData.push({ time: end, value: sl });

      tpData.push({ time: start, value: tp });
      tpData.push({ time: end, value: tp });
    });

    if (slData.length > 0) atrSL.setData(slData);
    if (tpData.length > 0) atrTP.setData(tpData);

    // -------------------------------
    // TRADE MARKERS
    // -------------------------------
    const markers = trades
      .map((t) => {
        const entry = {
          time: normalizeTime(t.entryTime),
          position: t.side === "BUY" ? "belowBar" : "aboveBar",
          shape: t.side === "BUY" ? "arrowUp" : "arrowDown",
          color: t.side === "BUY" ? "#00ff37" : "#ff0037",
          text: `${t.side}`,
        };

        const exit = t.exitTime
          ? {
              time: normalizeTime(t.exitTime),
              position: "right",
              shape: "circle",
              color: t.pnl >= 0 ? "#00c853" : "#ff0037",
              text: `${t.pnl.toFixed(2)}%`,
            }
          : null;

        return exit ? [entry, exit] : [entry];
      })
      .flat();

    candleSeries.setMarkers(markers);

    // -------------------------------
    // RESIZE FIX
    // -------------------------------
    let resizeTimeout;
    const handleResize = () => {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(() => {
        if (!chartRef.current) return;
        chart.applyOptions({
          width: chartRef.current.clientWidth,
          height: chartRef.current.clientHeight,
        });
      }, 120);
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, [candles, trades]);

  return (
    <div className="relative w-full h-full flex-1 min-h-[550px]">
      <div ref={chartRef} className="w-full h-full" />

      <TickerBox />
      <OrderBook />
    </div>
  );
}
