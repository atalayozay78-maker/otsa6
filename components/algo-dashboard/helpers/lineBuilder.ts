export function buildPnLLines(chart, trades) {
  trades.forEach((t) => {
    if (!t.exitTime) return;

    const isProfit = t.exitPrice > t.entryPrice;

    const line = chart.addLineSeries({
      color: isProfit ? "#10b981" : "#ef4444",
      lineWidth: 2,
    });

    line.setData([
      { time: t.entryTime, value: t.entryPrice },
      { time: t.exitTime, value: t.exitPrice },
    ]);
  });
}



