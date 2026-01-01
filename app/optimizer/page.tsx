"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";

type MarketMode = "spot" | "usdm";
type PositionSizingMode = "all_in" | "balance_percent" | "fixed_usdt";

type OptimizeResponse = {
  market?: string;
  symbol?: string;
  timeframe?: string;
  higherTimeframe?: string;
  positionSizing?: { mode: string; value: number };
  strategy_return?: number;
  buy_hold_return?: number;
  trades?: number;
  long_trades?: number;
  short_trades?: number;
  win_rate?: number;
  max_drawdown?: number;
  sharpe_ratio?: number;
  trade_sharpe_ratio?: number;
  best_params?: Record<string, any>;
  error?: string;
};

const TIMEFRAMES = ["1m", "5m", "15m", "1h", "4h", "12h", "1d"] as const;
type Timeframe = (typeof TIMEFRAMES)[number];

function normSymbol(s: string) {
  return (s || "").trim().toUpperCase();
}

function normalizeTimeframe(tf: string): string {
  const t = (tf || "").trim().toLowerCase();
  if (/^\d+$/.test(t)) return `${t}m`;
  if (t.endsWith("min")) return t.replace("min", "m");
  if (t === "60m") return "1h";
  return t;
}

function pickDefaultSymbol(list: string[]) {
  const up = list.map(normSymbol).filter(Boolean);
  if (up.includes("BTCUSDT")) return "BTCUSDT";
  if (up.includes("ETHUSDT")) return "ETHUSDT";
  return up[0] || "BTCUSDT";
}

function suggestedHigherTfs(tf: string): Timeframe[] {
  const t = normalizeTimeframe(tf);
  if (t === "1m") return ["5m", "15m", "1h"];
  if (t === "5m") return ["15m", "1h", "4h"];
  if (t === "15m") return ["1h", "4h", "12h"];
  if (t === "1h") return ["4h", "12h", "1d"];
  if (t === "4h") return ["12h", "1d"];
  if (t === "12h") return ["1d"];
  return [];
}

function getAutoHigherTf(tf: string): string {
  const suggestions = suggestedHigherTfs(tf);
  return suggestions[0] || "";
}

function SearchSelect({
  label,
  placeholder,
  value,
  onChange,
  options,
  loading,
  hint,
}: {
  label: React.ReactNode;
  placeholder?: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  loading?: boolean;
  hint?: string;
}) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const normalizedValue = useMemo(() => normSymbol(value), [value]);

  useEffect(() => {
    function onDocDown(e: MouseEvent) {
      if (!rootRef.current) return;
      if (!rootRef.current.contains(e.target as any)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocDown);
    return () => document.removeEventListener("mousedown", onDocDown);
  }, []);

  const filtered = useMemo(() => {
    const q = normSymbol(query);
    if (!q) return options;
    const starts = options.filter((s) => s.startsWith(q));
    const contains = options.filter((s) => !s.startsWith(q) && s.includes(q));
    return [...starts, ...contains];
  }, [options, query]);

  useEffect(() => {
    if (!open) return;
    const max = Math.max(0, filtered.length - 1);
    setActiveIndex((i) => Math.min(i, max));
  }, [filtered.length, open]);

  const ITEM_H = 36;
  const VIEW_H = 280;
  const OVERSCAN = 8;
  const [scrollTop, setScrollTop] = useState(0);
  const totalH = filtered.length * ITEM_H;
  const startIndex = Math.max(0, Math.floor(scrollTop / ITEM_H) - OVERSCAN);
  const endIndex = Math.min(filtered.length, Math.ceil((scrollTop + VIEW_H) / ITEM_H) + OVERSCAN);
  const visibleItems = filtered.slice(startIndex, endIndex);

  function ensureActiveVisible(nextIndex: number) {
    const el = listRef.current;
    if (!el) return;
    const top = nextIndex * ITEM_H;
    const bottom = top + ITEM_H;
    if (top < el.scrollTop) el.scrollTop = top;
    else if (bottom > el.scrollTop + VIEW_H) el.scrollTop = bottom - VIEW_H;
  }

  function selectSymbol(sym: string) {
    onChange(normSymbol(sym));
    setOpen(false);
    setQuery("");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open && (e.key === "ArrowDown" || e.key === "Enter")) {
      setOpen(true);
      return;
    }
    if (!open) return;
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const ni = Math.min(activeIndex + 1, Math.max(0, filtered.length - 1));
      setActiveIndex(ni);
      ensureActiveVisible(ni);
      return;
    }
    if (e.key === "ArrowUp") {
      e.preventDefault();
      const ni = Math.max(activeIndex - 1, 0);
      setActiveIndex(ni);
      ensureActiveVisible(ni);
      return;
    }
    if (e.key === "Enter") {
      e.preventDefault();
      const pick = filtered[activeIndex];
      if (pick) selectSymbol(pick);
      return;
    }
  }

  function renderHighlighted(sym: string) {
    const q = normSymbol(query);
    if (!q) return <>{sym}</>;
    const idx = sym.indexOf(q);
    if (idx === -1) return <>{sym}</>;
    const a = sym.slice(0, idx);
    const b = sym.slice(idx, idx + q.length);
    const c = sym.slice(idx + q.length);
    return (
      <>
        {a}
        <span style={{ padding: "0 2px", borderRadius: 6, background: "rgba(255,255,255,0.16)" }}>{b}</span>
        {c}
      </>
    );
  }

  return (
    <div ref={rootRef}>
      <div style={{ fontWeight: 800, marginBottom: 8 }}>{label}</div>
      <div style={{ position: "relative" }}>
        <input
          value={open ? query : normalizedValue}
          onChange={(e) => {
            setQuery(e.target.value.toUpperCase());
            if (!open) setOpen(true);
            setActiveIndex(0);
            if (listRef.current) listRef.current.scrollTop = 0;
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder={placeholder || "Search…"}
          style={inputStyle}
        />
        {open && (
          <div
            style={{
              position: "absolute",
              top: 48,
              left: 0,
              right: 0,
              zIndex: 50,
              borderRadius: 14,
              border: "1px solid rgba(255,255,255,0.18)",
              background: "rgba(12,16,22,0.98)",
              boxShadow: "0 18px 60px rgba(0,0,0,0.6)",
              overflow: "hidden",
            }}
          >
            <div style={{ padding: "10px 12px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                <div style={{ fontWeight: 900, fontSize: 13 }}>
                  {loading ? "Loading…" : `Symbols (${filtered.length}/${options.length})`}
                </div>
                <button onClick={() => setOpen(false)} style={ghostBtn}>Esc</button>
              </div>
              {hint && <div style={{ marginTop: 6, opacity: 0.65, fontSize: 12 }}>{hint}</div>}
              <div style={{ marginTop: 6, opacity: 0.55, fontSize: 12 }}>↑/↓ gez • Enter seç • Esc kapat</div>
            </div>
            <div
              ref={listRef}
              onScroll={(e) => setScrollTop((e.target as HTMLDivElement).scrollTop)}
              style={{ height: VIEW_H, overflow: "auto", position: "relative" }}
            >
              {!loading && filtered.length === 0 && (
                <div style={{ padding: 14, opacity: 0.8 }}>Sonuç yok.</div>
              )}
              <div style={{ height: totalH, position: "relative" }}>
                {visibleItems.map((sym, i) => {
                  const realIndex = startIndex + i;
                  const isActive = realIndex === activeIndex;
                  const isSelected = sym === normalizedValue;
                  return (
                    <div
                      key={sym}
                      onMouseEnter={() => setActiveIndex(realIndex)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectSymbol(sym)}
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: realIndex * ITEM_H,
                        height: ITEM_H,
                        display: "flex",
                        alignItems: "center",
                        padding: "0 12px",
                        cursor: "pointer",
                        background: isActive ? "rgba(255,255,255,0.08)" : "transparent",
                        borderLeft: isSelected ? "3px solid rgba(255,255,255,0.85)" : "3px solid transparent",
                      }}
                    >
                      <div style={{ fontWeight: 900, letterSpacing: 0.2 }}>{renderHighlighted(sym)}</div>
                      {isSelected && (
                        <div style={{ marginLeft: "auto", opacity: 0.75, fontSize: 12, fontWeight: 900 }}>selected</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
            <div style={{ padding: 10, borderTop: "1px solid rgba(255,255,255,0.08)", display: "flex", gap: 10 }}>
              <button
                onClick={() => {
                  setQuery("");
                  setActiveIndex(0);
                  if (listRef.current) listRef.current.scrollTop = 0;
                }}
                style={ghostBtn}
              >
                Clear
              </button>
              <button
                onClick={() => {
                  const pick = filtered[activeIndex];
                  if (pick) selectSymbol(pick);
                }}
                style={primaryBtn}
                disabled={filtered.length === 0}
              >
                Select
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OptimizerPage() {
  const [market, setMarket] = useState<MarketMode>("usdm");
  const [symbols, setSymbols] = useState<string[]>([]);
  const [symbolsLoading, setSymbolsLoading] = useState(false);
  const [symbolsHint, setSymbolsHint] = useState<string>("");

  const [symbol, setSymbol] = useState("BTCUSDT");
  const [timeframe, setTimeframe] = useState<Timeframe>("1h");
  const [higherTimeframe, setHigherTimeframe] = useState<string>(() => getAutoHigherTf("1h"));
  const [htfManual, setHtfManual] = useState(false);

  const [dateRange, setDateRange] = useState<"1m" | "3m" | "6m" | "1y" | "custom">("3m");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [nTrials, setNTrials] = useState<number>(30);

  const [psMode, setPsMode] = useState<PositionSizingMode>("all_in");
  const [psValue, setPsValue] = useState<number>(10);

  const [indRSI, setIndRSI] = useState(true);
  const [indEMA, setIndEMA] = useState(true);
  const [indMACD, setIndMACD] = useState(true);
  const [indBB, setIndBB] = useState(true);

  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<OptimizeResponse | null>(null);

  useEffect(() => {
    if (dateRange === "custom") return;
    const now = new Date();
    const end = now.toISOString().split("T")[0];
    const start = new Date(now);
    if (dateRange === "1m") start.setMonth(start.getMonth() - 1);
    else if (dateRange === "3m") start.setMonth(start.getMonth() - 3);
    else if (dateRange === "6m") start.setMonth(start.getMonth() - 6);
    else if (dateRange === "1y") start.setFullYear(start.getFullYear() - 1);
    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(end);
  }, [dateRange]);

  useEffect(() => {
    if (!htfManual) {
      setHigherTimeframe(getAutoHigherTf(timeframe));
    }
  }, [timeframe, htfManual]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setSymbolsLoading(true);
      setSymbols([]);
      setSymbolsHint("");
      try {
        const r = await fetch(`/api/symbols?market=${market}`);
        const j = await r.json();
        if (!alive) return;
        if (!r.ok) throw new Error(j?.error || "failed");
        const list = Array.isArray(j.symbols) ? (j.symbols as string[]) : [];
        const up = list.map((s) => normSymbol(String(s))).filter(Boolean);
        setSymbols(up);
        const src = typeof j.cached === "boolean" ? (j.cached ? "cache" : "fresh") : j.source || "?";
        setSymbolsHint(`${up.length} coin • ${market} • ${src}`);
        const cur = normSymbol(symbol);
        if (up.length > 0 && !up.includes(cur)) setSymbol(pickDefaultSymbol(up));
      } catch (e: any) {
        if (!alive) return;
        setSymbols([]);
        setSymbolsHint(`error: ${e?.message || "unknown"}`);
      } finally {
        if (alive) setSymbolsLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [market]);

  const htOptions = useMemo(() => suggestedHigherTfs(timeframe), [timeframe]);

  const positionSizing = useMemo(() => {
    if (psMode === "all_in") return { mode: "all_in", value: 100 };
    return { mode: psMode, value: Number(psValue || 0) };
  }, [psMode, psValue]);

  const payload = useMemo(() => {
    const tf = normalizeTimeframe(timeframe);
    const ht = normalizeTimeframe(higherTimeframe);
    return {
      market,
      symbol: normSymbol(symbol),
      timeframe: tf,
      higherTimeframe: ht ? ht : null,
      startDate: (startDate || "").trim() || null,
      endDate: (endDate || "").trim() || null,
      nTrials: Number(nTrials || 30),
      indicators: { rsi: indRSI, ema: indEMA, macd: indMACD, bb: indBB },
      positionSizing,
      initialBalance: 10000,
      leverage: 1,
    };
  }, [market, symbol, timeframe, higherTimeframe, startDate, endDate, nTrials, indRSI, indEMA, indMACD, indBB, positionSizing]);

  async function runOptimization() {
    setLoading(true);
    setProgress(0);
    setResult(null);

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.body) throw new Error("No response body");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim() || !line.startsWith("data: ")) continue;
          const data = line.slice(6);

          try {
            const parsed = JSON.parse(data);

            if (parsed.progress !== undefined) {
              setProgress(parsed.progress);
            }

            if (parsed.result) {
              setResult(parsed.result);
            }

            if (parsed.error) {
              setResult({ error: parsed.error });
            }
          } catch (e) {
            console.warn("Failed to parse SSE data:", data);
          }
        }
      }
    } catch (e: any) {
      setResult({ error: e?.message || "Unknown error" });
    } finally {
      setLoading(false);
      setProgress(0);
    }
  }

  function copyBestParams() {
    if (!result?.best_params) return;
    navigator.clipboard.writeText(JSON.stringify(result.best_params, null, 2));
  }

  return (
    <div style={{ padding: 24, color: "#fff", background: "#0b0f14", minHeight: "100vh" }}>
      <div style={{ fontSize: 38, fontWeight: 900, marginBottom: 18 }}>Optimizer</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, maxWidth: 1200 }}>
        <div>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Market</div>
          <select value={market} onChange={(e) => setMarket(e.target.value as MarketMode)} style={selectStyle}>
            <option value="usdm">USDM (Futures)</option>
            <option value="spot">Spot</option>
          </select>
          <div style={{ opacity: 0.65, fontSize: 12, marginTop: 6 }}>
            {symbolsLoading ? "loading..." : symbolsHint || "ready"}
          </div>
        </div>

        <SearchSelect
          label={<>Symbol <span style={{ opacity: 0.65, fontWeight: 700 }}>(search)</span></>}
          value={symbol}
          onChange={setSymbol}
          options={symbols}
          loading={symbolsLoading}
          hint={symbolsHint}
          placeholder="Search…"
        />

        <div>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Trials</div>
          <input
            type="number"
            min={5}
            max={500}
            value={nTrials}
            onChange={(e) => setNTrials(Number(e.target.value))}
            style={inputStyle}
          />
          <div style={{ opacity: 0.65, fontSize: 12, marginTop: 6 }}>Yüksek = daha iyi, daha yavaş.</div>
        </div>

        <div>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Timeframe</div>
          <select value={timeframe} onChange={(e) => setTimeframe(e.target.value as Timeframe)} style={selectStyle}>
            {TIMEFRAMES.map((tf) => (
              <option key={tf} value={tf}>{tf}</option>
            ))}
          </select>
        </div>

        <div>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>
            Higher TF <span style={{ opacity: 0.65, fontWeight: 700 }}>(auto: {getAutoHigherTf(timeframe)})</span>
          </div>
          <select
            value={higherTimeframe || ""}
            onChange={(e) => {
              setHigherTimeframe(e.target.value);
              setHtfManual(e.target.value !== "");
            }}
            style={selectStyle}
          >
            <option value="">Auto</option>
            {htOptions.map((tf) => (
              <option key={tf} value={tf}>{tf}</option>
            ))}
          </select>
          <div style={{ opacity: 0.65, fontSize: 12, marginTop: 6 }}>
            {htfManual ? "Manuel" : "Otomatik"}
          </div>
        </div>

        <div>
          <div style={{ fontWeight: 900, marginBottom: 8 }}>Date Range</div>
          <select value={dateRange} onChange={(e) => setDateRange(e.target.value as any)} style={selectStyle}>
            <option value="1m">Son 1 Ay</option>
            <option value="3m">Son 3 Ay</option>
            <option value="6m">Son 6 Ay</option>
            <option value="1y">Son 1 Yıl</option>
            <option value="custom">Custom</option>
          </select>
          <div style={{ opacity: 0.65, fontSize: 12, marginTop: 6 }}>
            {dateRange === "custom" ? "Manuel" : `${startDate} → ${endDate}`}
          </div>
        </div>

        {dateRange === "custom" && (
          <>
            <div>
              <div style={{ fontWeight: 900, marginBottom: 8 }}>Start Date</div>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={inputStyle} />
            </div>
            <div>
              <div style={{ fontWeight: 900, marginBottom: 8 }}>End Date</div>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={inputStyle} />
            </div>
          </>
        )}

        <div style={{ gridColumn: "span 2" }}>
          <div style={{ fontWeight: 950, marginTop: 6, marginBottom: 10 }}>Position Sizing</div>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
            <select value={psMode} onChange={(e) => setPsMode(e.target.value as PositionSizingMode)} style={{ ...selectStyle, width: 240 }}>
              <option value="all_in">All-in (100%)</option>
              <option value="balance_percent">Balance %</option>
              <option value="fixed_usdt">Fixed USDT</option>
            </select>

            {psMode !== "all_in" && (
              <input
                type="number"
                value={psValue}
                onChange={(e) => setPsValue(Number(e.target.value))}
                placeholder={psMode === "balance_percent" ? "örn 10" : "örn 250"}
                style={{ ...inputStyle, width: 160 }}
              />
            )}

            <div style={{ opacity: 0.7, fontSize: 13 }}>
              {psMode === "all_in" && "Her trade tüm bakiye."}
              {psMode === "balance_percent" && "Bakiye yüzdesi (örn %10)."}
              {psMode === "fixed_usdt" && "Sabit USDT (örn 250)."}
            </div>
          </div>
        </div>

        <div style={{ gridColumn: "span 2" }}>
          <div style={{ fontWeight: 950, marginTop: 10, marginBottom: 10 }}>Indicators</div>
          <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <label style={checkLabel}><input type="checkbox" checked={indRSI} onChange={(e) => setIndRSI(e.target.checked)} /> RSI</label>
            <label style={checkLabel}><input type="checkbox" checked={indEMA} onChange={(e) => setIndEMA(e.target.checked)} /> EMA</label>
            <label style={checkLabel}><input type="checkbox" checked={indMACD} onChange={(e) => setIndMACD(e.target.checked)} /> MACD</label>
            <label style={checkLabel}><input type="checkbox" checked={indBB} onChange={(e) => setIndBB(e.target.checked)} /> BB</label>
          </div>
        </div>

        <div style={{ gridColumn: "span 2", marginTop: 10 }}>
          <button onClick={runOptimization} disabled={loading} style={buttonStyle}>
            {loading ? `Running... ${progress.toFixed(1)}%` : "Run Optimization"}
          </button>
          {loading && (
            <div style={{ marginTop: 10, background: "rgba(255,255,255,0.1)", borderRadius: 8, overflow: "hidden", height: 8 }}>
              <div style={{ width: `${progress}%`, height: "100%", background: "#fff", transition: "width 0.3s" }} />
            </div>
          )}
        </div>
      </div>

      <div style={{ marginTop: 26, maxWidth: 1200 }}>
        {result?.error && (
          <div style={errorBox}>
            <div style={{ fontWeight: 950, marginBottom: 6 }}>Error</div>
            <div style={{ opacity: 0.9, whiteSpace: "pre-wrap" }}>{result.error}</div>
          </div>
        )}

        {result && !result.error && (
          <div style={resultBox}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
              <div style={{ fontSize: 18, fontWeight: 950 }}>Result</div>
              <button onClick={copyBestParams} style={smallBtn} disabled={!result.best_params}>
                Copy best_params
              </button>
            </div>

            <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
              <Stat k="market" v={result.market ?? market} />
              <Stat k="symbol" v={result.symbol} />
              <Stat k="timeframe" v={result.timeframe} />
              <Stat k="higherTimeframe" v={result.higherTimeframe} />
              <Stat k="strategy_return (%)" v={fmt(result.strategy_return)} />
              <Stat k="buy_hold_return (%)" v={fmt(result.buy_hold_return)} />
              <Stat k="trades" v={result.trades ?? 0} />
              <Stat k="long_trades" v={result.long_trades ?? 0} />
              <Stat k="short_trades" v={result.short_trades ?? 0} />
              <Stat k="win_rate (%)" v={fmt(result.win_rate)} />
              <Stat k="max_drawdown (%)" v={fmt(result.max_drawdown)} />
              <Stat k="trade_sharpe_ratio" v={fmt(result.trade_sharpe_ratio ?? result.sharpe_ratio)} />
              <Stat
                k="positionSizing"
                v={
                  result.positionSizing
                    ? `${result.positionSizing.mode}:${result.positionSizing.value ?? 100}`
                    : "all_in:100"
                }
              />
            </div>

            <div style={{ marginTop: 14 }}>
              <div style={{ fontWeight: 950, marginBottom: 6 }}>best_params</div>
              <pre style={preStyle}>{JSON.stringify(result.best_params || {}, null, 2)}</pre>
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 18, maxWidth: 1200, opacity: 0.9 }}>
        <div style={{ fontWeight: 950, marginBottom: 6 }}>Request payload (debug)</div>
        <pre style={preStyle}>{JSON.stringify(payload, null, 2)}</pre>
      </div>
    </div>
  );
}

function fmt(v: any) {
  if (v === null || v === undefined) return "-";
  if (typeof v === "number") return Number.isFinite(v) ? v.toFixed(4) : "-";
  return String(v);
}

function Stat({ k, v }: { k: string; v: any }) {
  return (
    <div style={{ background: "rgba(255,255,255,0.06)", borderRadius: 12, padding: 10 }}>
      <div style={{ opacity: 0.7, fontSize: 12 }}>{k}</div>
      <div style={{ fontWeight: 950 }}>{v ?? "-"}</div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  height: 42,
  padding: "0 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.18)",
  background: "rgba(255,255,255,0.06)",
  color: "#fff",
  outline: "none",
};

const selectStyle: React.CSSProperties = {
  width: "100%",
  height: 42,
  padding: "0 10px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.18)",
  background: "rgba(255,255,255,0.06)",
  color: "#fff",
  outline: "none",
};

const buttonStyle: React.CSSProperties = {
  height: 48,
  padding: "0 18px",
  borderRadius: 14,
  border: "0",
  background: "#fff",
  color: "#000",
  fontWeight: 950,
  cursor: "pointer",
};

const smallBtn: React.CSSProperties = {
  height: 34,
  padding: "0 12px",
  borderRadius: 12,
  border: "1px solid rgba(255,255,255,0.2)",
  background: "rgba(255,255,255,0.08)",
  color: "#fff",
  fontWeight: 900,
  cursor: "pointer",
};

const ghostBtn: React.CSSProperties = {
  height: 32,
  padding: "0 10px",
  borderRadius: 10,
  border: "1px solid rgba(255,255,255,0.18)",
  background: "rgba(255,255,255,0.06)",
  color: "#fff",
  fontWeight: 850,
  cursor: "pointer",
};

const primaryBtn: React.CSSProperties = {
  height: 32,
  padding: "0 12px",
  borderRadius: 10,
  border: "0",
  background: "#fff",
  color: "#000",
  fontWeight: 950,
  cursor: "pointer",
};

const checkLabel: React.CSSProperties = {
  display: "flex",
  gap: 8,
  alignItems: "center",
  fontWeight: 800,
};

const resultBox: React.CSSProperties = {
  padding: 16,
  borderRadius: 14,
  border: "1px solid rgba(255,255,255,0.16)",
  background: "rgba(255,255,255,0.05)",
};

const errorBox: React.CSSProperties = {
  padding: 16,
  borderRadius: 14,
  border: "1px solid rgba(255,80,80,0.35)",
  background: "rgba(255,80,80,0.08)",
};

const preStyle: React.CSSProperties = {
  background: "rgba(0,0,0,0.35)",
  borderRadius: 12,
  padding: 12,
  overflow: "auto",
  fontSize: 12,
};
