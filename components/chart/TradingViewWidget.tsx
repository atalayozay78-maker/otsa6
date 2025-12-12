"use client";

import { useEffect, useRef } from "react";

interface Signal {
  time: number;
  type: "buy" | "sell";
  price: number;
}

interface Props {
  symbol: string;
  interval: string;
  signals?: Signal[];
}

export default function TradingViewWidget({ symbol, interval, signals }: Props) {
  return (
    <div className="relative w-full h-full">
      <iframe
        src={`https://s.tradingview.com/widgetembed/?frameElementId=tradingview_chart&symbol=BINANCE%3A${symbol}&interval=${interval}&hidesidetoolbar=0&symboledit=1&saveimage=0&toolbarbg=f1f3f6&studies=%5B%5D&theme=dark&style=1&timezone=Etc%2FUTC&withdateranges=1&studies_overrides=%7B%7D&overrides=%7B%7D&enabled_features=%5B%5D&disabled_features=%5B%5D&locale=tr&utm_source=localhost&utm_medium=widget_new&utm_campaign=chart&utm_term=BINANCE%3A${symbol}`}
        className="w-full h-full border-0"
        allowTransparency={true}
      />
      
      {signals && signals.length > 0 && (
        <div className="absolute top-4 right-4 bg-slate-800 rounded-lg p-3 border border-slate-700 z-50">
          <p className="text-sm font-bold mb-2">📍 Signals: {signals.length}</p>
          <div className="text-xs space-y-1">
            <p className="text-green-400">Buy: {signals.filter(s => s.type === "buy").length}</p>
            <p className="text-red-400">Sell: {signals.filter(s => s.type === "sell").length}</p>
          </div>
        </div>
      )}
    </div>
  );
}
