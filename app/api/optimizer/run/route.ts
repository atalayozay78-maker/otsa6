const payload = {
  symbol,
  timeframe,
  higherTimeframe: higherTf || null,
  startDate,
  endDate,
  nTrials: Number(trials),
  indicators,
  positionSizing: { mode: sizingMode, value: Number(sizingValue) },
  initialBalance: Number(initialBalance),
  leverage: Number(leverage),
};

const res = await fetch("/api/optimize", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});

const data = await res.json();
console.log(data);
