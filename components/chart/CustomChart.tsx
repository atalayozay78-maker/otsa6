"use client";

import { useEffect, useState, useRef } from "react";
import { toast } from "sonner";
import { createChart, ColorType, IChartApi, ISeriesApi } from "lightweight-charts";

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

export default function CustomChart({ symbol, interval, startDate, endDate, trades = [] }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  
  // Cache: symbol -> interval -> full data
  const dataCache = useRef<Map<string, Map<string, CandleData[]>>>(new Map());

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

  // Symbol veya interval değişince
  useEffect(() => {
    checkCacheAndDisplay();
  }, [symbol, interval, startDate, endDate]);

  const checkCacheAndDisplay = async () => {
    // Cache'de var mı kontrol et
    const symbolCache = dataCache.current.get(symbol);
    if (symbolCache?.has(interval)) {
      console.log(`✅ Cache'den alındı: ${symbol} ${interval}`);
      filterAndDisplayData();
      return;
    }

    // Cache'de yok, API'den çek
    await fetchFromAPI();
  };

  const fetchFromAPI = async () => {
    setLoading(true);
    setError("");

    try {
      // 365 günlük veriyi çek (maksimum)
      const maxEndDate = new Date().toISOString().split('T')[0];
      const maxStartDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

      console.log(`🔄 API'den çekiliyor: ${symbol} ${interval} (365 gün)`);
      const response = await fetch(
        `/api/binance/chart-data?symbol=${symbol}&interval=${interval}&startDate=${maxStartDate}&endDate=${maxEndDate}`
      );
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'API hatası');
      }

      const result = await response.json();
      console.log(`✅ API'den ${result.count} mum geldi`);

      if (!result.data || result.data.length === 0) {
        throw new Error('Veri bulunamadı');
      }

      // Cache'e kaydet
      const chartData: CandleData[] = result.data.map((candle: any) => ({
        time: new Date(candle.timestamp).getTime() / 1000,
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        timestamp: candle.timestamp,
      }));

      if (!dataCache.current.has(symbol)) {
        dataCache.current.set(symbol, new Map());
      }
      dataCache.current.get(symbol)!.set(interval, chartData);

      toast.success(`${chartData.length} mum cache'e alındı!`);
      filterAndDisplayData();
      setLoading(false);
    } catch (err: any) {
      console.error('❌ Chart yükleme hatası:', err);
      setError(err.message);
      toast.error(`Hata: ${err.message}`);
      setLoading(false);
    }
  };

  const filterAndDisplayData = () => {
    const symbolCache = dataCache.current.get(symbol);
    if (!symbolCache?.has(interval)) return;

    const fullData = symbolCache.get(interval)!;
    
    // Tarih aralığına göre filtrele
    const startTime = new Date(startDate).getTime() / 1000;
    const endTime = new Date(endDate).getTime() / 1000;
    const filteredData = fullData.filter(candle => candle.time >= startTime && candle.time <= endTime);

    console.log(`🔍 Filtrelendi: ${fullData.length} -> ${filteredData.length} mum (${startDate} - ${endDate})`);

    // Chart'a yükle
    if (candleSeriesRef.current) {
      candleSeriesRef.current.setData(filteredData);
      chartRef.current?.timeScale().fitContent();
    }
    
    // Trade marker'ları ekle
    if (trades && trades.length > 0 && chartRef.current) {
      const markers = trades.flatMap((trade: any) => {
        const entryTime = new Date(trade.entry_time).getTime() / 1000;
        const exitTime = new Date(trade.exit_time).getTime() / 1000;
        
        return [
          {
            time: entryTime,
            position: (trade.type || trade.side || '').toUpperCase() === 'LONG' ? 'belowBar' : 'aboveBar',
            color: (trade.type || trade.side || '').toUpperCase() === 'LONG' ? '#10b981' : '#ef4444',
            shape: (trade.type || trade.side || '').toUpperCase() === 'LONG' ? 'arrowUp' : 'arrowDown',
            text: `Entry ${(trade.type || trade.side || 'LONG').toUpperCase()} @ ${trade.entry_price}`,
          },
          {
            time: exitTime,
            position: (trade.type || trade.side || '').toUpperCase() === 'LONG' ? 'aboveBar' : 'belowBar',
            color: parseFloat(trade.pnl) > 0 ? '#10b981' : '#ef4444',
            shape: 'circle',
            text: `Exit @ ${trade.exit_price} (${trade.pnl})`,
          }
        ];
      });
      
      candleSeriesRef.current?.setMarkers(markers);
      console.log(`📍 ${markers.length} marker eklendi!`);
    }
  };

  return (
    <div className="relative w-full h-full">
      <div ref={chartContainerRef} className="w-full h-full" />
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-slate-300">Veri yükleniyor...</p>
          </div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
          <div className="text-center bg-red-500/20 border border-red-500/50 rounded-xl p-6">
            <p className="text-red-400 font-semibold">❌ {error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
