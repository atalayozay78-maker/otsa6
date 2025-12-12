"use client";

import { useEffect, useState } from "react";

export function useOrderBook(symbol: string = "BTCUSDT", limit: number = 20) {
  const [bids, setBids] = useState<[number, number][]>([]);
  const [asks, setAsks] = useState<[number, number][]>([]);

  useEffect(() => {
    const ws = new WebSocket(
      `wss://fstream.binance.com/ws/${symbol.toLowerCase()}@depth20@100ms`
    );

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (!data.bids || !data.asks) return;

        // Bids & Asks → string yerine number dönüştür (çok önemli)
        const parsedBids = data.bids.slice(0, limit).map((b: any) => [
          parseFloat(b[0]),
          parseFloat(b[1]),
        ]);

        const parsedAsks = data.asks.slice(0, limit).map((a: any) => [
          parseFloat(a[0]),
          parseFloat(a[1]),
        ]);

        setBids(parsedBids);
        setAsks(parsedAsks);
      } catch (err) {
        console.error("OrderBook WS error:", err);
      }
    };

    ws.onerror = (err) => {
      console.error("WebSocket Error:", err);
    };

    return () => {
      ws.close();
    };
  }, [symbol, limit]);

  return { bids, asks };
}



