"use client";

import { useEffect, useState } from "react";

export function useBinanceTicker(symbol: string = "BTCUSDT") {
  const [price, setPrice] = useState<number | null>(null);

  useEffect(() => {
    const ws = new WebSocket(
      `wss://fstream.binance.com/ws/${symbol.toLowerCase()}@ticker`
    );

    ws.onmessage = (msg) => {
      const data = JSON.parse(msg.data);
      const last = parseFloat(data.c);
      if (!isNaN(last)) setPrice(last);
    };

    return () => ws.close();
  }, [symbol]);

  return price;
}



