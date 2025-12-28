"use client";

import { useEffect, useMemo, useState } from "react";

type Props = {
  market: "spot" | "usdm";
  value: string;
  onChange: (v: string) => void;
};

export default function CoinPicker({ market, value, onChange }: Props) {
  const [symbols, setSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    setLoading(true);

    fetch(`/api/symbols?market=${market}`)
      .then(r => r.json())
      .then(j => {
        if (!alive) return;
        setSymbols(Array.isArray(j.symbols) ? j.symbols : []);
      })
      .catch(() => {
        if (!alive) return;
        setSymbols([]);
      })
      .finally(() => alive && setLoading(false));

    return () => { alive = false; };
  }, [market]);

  const hint = useMemo(() => loading ? "Loading coins..." : `${symbols.length} coins`, [loading, symbols.length]);

  return (
    <div className="space-y-1">
      <label className="text-sm text-gray-300">Symbol ({market})</label>
      <input
        className="w-full rounded bg-[#0f172a] border border-[#30363d] px-3 py-2 text-white"
        list="coin-list"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase())}
        placeholder="BTCUSDT"
      />
      <datalist id="coin-list">
        {symbols.map((s) => <option key={s} value={s} />)}
      </datalist>
      <div className="text-xs text-gray-400">{hint}</div>
    </div>
  );
}
