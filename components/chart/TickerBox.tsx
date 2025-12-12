"use client";

import { useBinanceTicker } from "./useBinanceTicker";

export default function TickerBox() {
  const price = useBinanceTicker("BTCUSDT");

  return (
    <div
      style={{
        position: "absolute",
        top: 10,
        right: 10,
        background: "rgba(0,0,0,0.55)",
        padding: "8px 14px",
        borderRadius: "10px",
        border: "1px solid #333",
        fontSize: "14px",
        color: "#fff",
        pointerEvents: "none",
        backdropFilter: "blur(4px)",
        zIndex: 50,
      }}
    >
      <span style={{ opacity: 0.8 }}>BTCUSDT</span>
      <br />
      <span style={{ fontSize: "16px", fontWeight: "600" }}>
        {price ? price.toLocaleString() : "..."}
      </span>
    </div>
  );
}
