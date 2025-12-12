"use client";

import { useOrderBook } from "./useOrderBook";

export default function OrderBook({ symbol = "BTCUSDT" }) {
  const { bids, asks } = useOrderBook(symbol);

  return (
    <div
      style={{
        position: "absolute",
        top: 60,
        right: 10,
        width: 180,
        height: 300,
        background: "rgba(0,0,0,0.55)",
        borderRadius: "10px",
        border: "1px solid #333",
        color: "#fff",
        padding: "10px",
        overflow: "auto",
        backdropFilter: "blur(4px)",
        fontSize: "12px",
      }}
    >
      <div style={{ fontWeight: "600", marginBottom: 6, opacity: 0.8 }}>
        Order Book
      </div>

      {/* ASK */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ color: "#ff5c5c", marginBottom: 4 }}>Asks</div>
        {asks.slice(0, 10).map(([price, qty], i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{Number(price).toFixed(2)}</span>
            <span>{qty}</span>
          </div>
        ))}
      </div>

      {/* BIDS */}
      <div>
        <div style={{ color: "#4caf50", marginBottom: 4 }}>Bids</div>
        {bids.slice(0, 10).map(([price, qty], i) => (
          <div key={i} style={{ display: "flex", justifyContent: "space-between" }}>
            <span>{Number(price).toFixed(2)}</span>
            <span>{qty}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
