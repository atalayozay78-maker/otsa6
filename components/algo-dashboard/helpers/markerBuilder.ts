export function buildTradeMarkers(trades) {
  const markers = [];

  trades.forEach((t) => {
    markers.push({
      time: t.entryTime,
      position: t.side === "BUY" ? "belowBar" : "aboveBar",
      color: t.side === "BUY" ? "#22c55e" : "#ef4444",
      shape: t.side === "BUY" ? "arrowUp" : "arrowDown",
      text: t.side,
    });

    // Exit marker
    if (t.exitTime) {
      markers.push({
        time: t.exitTime,
        position: "right",
        color: "#e5e7eb",
        shape: "circle",
        text: "Exit",
      });
    }

    // PnL label
    if (t.exitPrice) {
      const pnl = ((t.exitPrice - t.entryPrice) / t.entryPrice) * 100;
      markers.push({
        time: t.exitTime,
        position: "right",
        shape: "square",
        color: pnl >= 0 ? "#10b981" : "#ef4444",
        text: (pnl >= 0 ? "+" : "") + pnl.toFixed(2) + "%",
      });
    }
  });

  return markers;
}



