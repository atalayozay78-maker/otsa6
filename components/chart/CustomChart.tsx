"use client";

import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import {
  createChart,
  ColorType,
  IChartApi,
  ISeriesApi,
} from "lightweight-charts";

interface Props {
  symbol: string;
  interval: string;
  startDate: string;
  endDate: string;
  trades?: any[];
}

interface CandleData {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  timestamp: string;
}

export default function CustomChart({
  symbol,
  interval,
  startDate,
  endDate,
  trades = [],
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef =
    useRef<ISeriesApi<"Candlestick"> | null>(null);

  // Cache: symbol -> interval -> CandleData[]
  const dataCache = useRef<Map<string, Map<string, CandleData[]>>>(
    new Map()
  );

  /* ===========================
     CHART INIT
  ============================ */
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#94a3b8",
      },
      grid: {
        vertLines: { color: "#334155" },
        horzLines: { color: "#334155" },
      },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
      timeScale: {
        timeVisible: true,
        secondsVisible: false,
      },
    });

    const candleSeries = chart.addCandlestickSeries({
      upColor: "#10b981",
      downColor: "#ef4444",
      borderVisible: false,
      wickUpColor: "#10b981",
      wickDownColor: "#ef4444",
    });

    chartRef.current = chart;
    candleSeriesRef.current = candleSeries;

    const handleResize = () => {
      if (chartContainerRef.current && chartRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
          height: chartContainerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      chart.remove();
    };
  }, []);

  /* ===========================
     DATA FLOW
  ============================ */
  useEffect(() => {
    if (!symbol || !interval || !startDate || !endDate) {
      console.warn("⏭️ Eksik parametre, fetch atlandı");
      return;
    }

    checkCacheAndDisplay();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [symbol, interval, startDate, endDate]);

  const checkCacheAndDisplay = async () => {
    const symbolCache = dataCache.current.get(symbol);

    if (symbolCache?.has(interval)) {
      console.log(`✅ Cache hit: ${symbol} ${interval}`);
      filterAndDisplayData();
      return;
    }

    await fetchFromAPI();
  };

  /* ===========================
   FETCH (read-csv FINAL)
============================ */
const fetchFromAPI = async () => {
  setLoading(true);
  setError("");

  try {
    console.log(
      `🔄 CSV'den çekiliyor: ${symbol} ${interval}`
    );

    const response = await fetch(
      `/api/binance/read-csv?symbol=${symbol}&interval=${interval}&limit=10000`
    );

    // 🔒 HTML / 404 / vs. koruması
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    const result = await response.json();
    console.log("📦 RAW API RESULT:", result);

    const rawData = result?.data;

    // CSV yok / boşsa → sessiz çık
    if (!Array.isArray(rawData) || rawData.length === 0) {
      console.warn("⚠️ CSV boş veya bulunamadı");
      setLoading(false);
      return;
    }

    const chartData: CandleData[] = rawData.map((c: any) => ({
      time: Number(c.time), // read-csv zaten epoch second dönüyor
      open: Number(c.open),
      high: Number(c.high),
      low: Number(c.low),
      close: Number(c.close),
      timestamp: new Date(c.time * 1000).toISOString(),
    }));

    if (!dataCache.current.has(symbol)) {
      dataCache.current.set(symbol, new Map());
    }

    dataCache.current.get(symbol)!.set(interval, chartData);

    console.log(`✅ ${chartData.length} mum cache'e alındı`);

    filterAndDisplayData();
    setLoading(false);
  } catch (err: any) {
    console.error("❌ Chart yükleme hatası:", err);
    setError(err.message);
    setLoading(false);
  }
};
  /* ===========================
     FILTER + RENDER
  ============================ */
  const filterAndDisplayData = () => {
    const symbolCache = dataCache.current.get(symbol);
    if (!symbolCache || !symbolCache.has(interval)) return;

    const fullData = symbolCache.get(interval)!;

    const startTime = new Date(startDate).getTime() / 1000;
    const endTime = new Date(endDate).getTime() / 1000;

    const filtered = fullData.filter(
      (c) => c.time >= startTime && c.time <= endTime
    );

    console.log(
      `🔍 Filtrelendi: ${fullData.length} → ${filtered.length}`
    );

    if (filtered.length === 0) return;

    candleSeriesRef.current?.setData(filtered);
    chartRef.current?.timeScale().fitContent();

    /* ===== TRADE MARKERS ===== */
    if (trades.length > 0) {
      const markers = trades.flatMap((trade: any) => {
        const entryTime =
          new Date(trade.entry_time).getTime() / 1000;
        const exitTime =
          new Date(trade.exit_time).getTime() / 1000;

        const side = (trade.type || trade.side || "LONG").toUpperCase();

        return [
          {
            time: entryTime,
            position: side === "LONG" ? "belowBar" : "aboveBar",
            color: side === "LONG" ? "#10b981" : "#ef4444",
            shape: side === "LONG" ? "arrowUp" : "arrowDown",
            text: `Entry ${side}`,
          },
          {
            time: exitTime,
            position: side === "LONG" ? "aboveBar" : "belowBar",
            color: Number(trade.pnl) >= 0 ? "#10b981" : "#ef4444",
            shape: "circle",
            text: `Exit (${trade.pnl})`,
          },
        ];
      });

      candleSeriesRef.current?.setMarkers(markers);
      console.log(`📍 ${markers.length} trade marker eklendi`);
    }
  };

  /* ===========================
     UI
  ============================ */
  return (
    <div className="relative w-full h-full">
      <div ref={chartContainerRef} className="w-full h-full" />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="text-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3" />
            <p className="text-slate-300">Veri yükleniyor...</p>
          </div>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-red-500/20 border border-red-500/40 rounded-xl p-6">
            <p className="text-red-400 font-semibold">
              ❌ {error}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
