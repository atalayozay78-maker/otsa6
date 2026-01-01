#!/usr/bin/env python3
# ============================================================
# engine/data_manager/downloader_async.py
# - Binance OHLCV downloader (SPOT / USD-M Futures)
# - async parallel across symbols (ccxt.async_support)
# - saves as: {DATA_ROOT}/{SYMBOL}_{INTERVAL}_{MARKET}.csv
# - supports --symbols-file OR --auto-generate-symbols
#
# Reports (default): ./download_reports/
#   - ok_symbols.txt
#   - empty_symbols.txt
#   - err_symbols.txt
#   - summary.json
#
# Notes:
# - USD-M futures (usdm) ccxt unified symbol is typically "BTC/USDT:USDT"
# - Accept input forms:
#     BTCUSDT
#     BTC/USDT
#     BTCUSDT:USDT
#     BTC/USDT:USDT
# ============================================================

from __future__ import annotations

import os
import json
import argparse
import asyncio
from dataclasses import dataclass
from typing import Optional, List, Tuple, Dict

import pandas as pd
import ccxt.async_support as ccxt


# -------------------------
# Helpers
# -------------------------
def _ensure_dir(path: str) -> None:
    os.makedirs(path, exist_ok=True)


def _to_ms(dt_str: str) -> int:
    dt = pd.to_datetime(dt_str, utc=True)
    return int(dt.value // 10**6)


def _std_df(df: pd.DataFrame) -> pd.DataFrame:
    if df is None or df.empty:
        return df
    df = df.copy()
    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values("timestamp").drop_duplicates("timestamp").reset_index(drop=True)
    return df


def _read_symbols_file(path: str) -> List[str]:
    out: List[str] = []
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            s = line.strip()
            if not s or s.startswith("#"):
                continue
            out.append(s.upper())
    return out


def _canonical_symbol_for_filename(symbol_any: str) -> str:
    """
    Turn anything into "BTCUSDT" for filenames + reports.
    Examples:
      "BTCUSDT" -> "BTCUSDT"
      "BTC/USDT" -> "BTCUSDT"
      "BTCUSDT:USDT" -> "BTCUSDT"
      "BTC/USDT:USDT" -> "BTCUSDT"
    """
    s = (symbol_any or "").strip().upper()
    s = s.replace(" ", "")

    # If it's like BTC/USDT:USDT
    if "/" in s:
        base, rest = s.split("/", 1)
        quote = rest.split(":", 1)[0]  # strip :USDT
        return f"{base}{quote}"

    # If it's like BTCUSDT:USDT
    if ":" in s and "/" not in s:
        left = s.split(":", 1)[0]
        return left

    return s


def _normalize_ccxt_symbol(symbol_any: str, market: str) -> str:
    """
    Convert user symbol to ccxt unified symbol for fetch_ohlcv.

    SPOT:
      BTCUSDT -> BTC/USDT
      BTC/USDT -> BTC/USDT
      BTCUSDT:USDT -> BTC/USDT  (fix)
      BTC/USDT:USDT -> BTC/USDT (fix)

    USDM:
      BTCUSDT -> BTC/USDT:USDT
      BTC/USDT -> BTC/USDT:USDT
      BTCUSDT:USDT -> BTC/USDT:USDT (fix)
      BTC/USDT:USDT -> BTC/USDT:USDT
    """
    s = (symbol_any or "").strip().upper().replace(" ", "")
    m = (market or "usdm").strip().lower()

    if m == "spot":
        # strip futures suffix if passed
        if "/" in s:
            s = s.split(":", 1)[0]
            return s
        # BTCUSDT:USDT -> BTCUSDT
        if ":" in s:
            s = s.split(":", 1)[0]
        if s.endswith("USDT"):
            return f"{s[:-4]}/USDT"
        return s

    # usdm
    # already correct (BTC/USDT:USDT)
    if "/" in s and ":" in s:
        return s
    # BTC/USDT -> BTC/USDT:USDT
    if "/" in s and ":" not in s:
        base, quote = s.split("/", 1)
        quote = quote.replace(":USDT", "")
        return f"{base}/{quote}:USDT"
    # BTCUSDT:USDT -> BTC/USDT:USDT
    if ":" in s and "/" not in s:
        left = s.split(":", 1)[0]
        if left.endswith("USDT"):
            base = left[:-4]
            return f"{base}/USDT:USDT"
        return s
    # BTCUSDT -> BTC/USDT:USDT
    if s.endswith("USDT"):
        base = s[:-4]
        return f"{base}/USDT:USDT"
    return s


def _out_path(data_root: str, symbol_any: str, interval: str, market: str) -> str:
    sym = _canonical_symbol_for_filename(symbol_any)
    return os.path.join(data_root, f"{sym}_{interval}_{market}.csv")


# -------------------------
# Exchange factory
# -------------------------
async def _make_exchange(market: str):
    market = (market or "usdm").lower()
    if market == "spot":
        ex = ccxt.binance({"enableRateLimit": True})
    elif market == "usdm":
        ex = ccxt.binanceusdm({"enableRateLimit": True})
    else:
        raise ValueError("market must be spot or usdm")

    await ex.load_markets()
    return ex


# -------------------------
# Auto-generate symbols
# -------------------------
async def auto_generate_symbols(exchange, market: str) -> List[str]:
    """
    Return symbols in "BTCUSDT" filename format.

    spot:   picks USDT-quoted spot pairs
    usdm:   picks USDT-margined perpetual futures (".../USDT:USDT")
    """
    m = (market or "usdm").lower()
    symbols_out: List[str] = []

    # ccxt markets dict: key is unified symbol (e.g. "BTC/USDT" or "BTC/USDT:USDT")
    for sym, info in (exchange.markets or {}).items():
        try:
            if not info or not info.get("active", True):
                continue

            if m == "spot":
                # spot markets typically have type 'spot'
                if info.get("spot") is not True:
                    continue
                # only USDT quoted
                if info.get("quote") != "USDT":
                    continue
                symbols_out.append(_canonical_symbol_for_filename(sym))

            else:
                # usdm (USD-M futures)
                if info.get("swap") is not True:
                    continue
                # Binance USD-M swap quote/margin USDT
                # Most unified symbols look like "BTC/USDT:USDT"
                if "USDT" not in sym:
                    continue
                # many non-USDT margin could appear; keep the common one:
                if not sym.endswith(":USDT"):
                    continue
                # also ensure quote is USDT
                if info.get("quote") != "USDT":
                    continue
                symbols_out.append(_canonical_symbol_for_filename(sym))

        except Exception:
            continue

    # unique + sorted
    symbols_out = sorted(list(dict.fromkeys(symbols_out)))
    return symbols_out


# -------------------------
# Fetch OHLCV
# -------------------------
async def fetch_ohlcv_ccxt(
    exchange,
    symbol_any: str,
    interval: str,
    start_date: str,
    end_date: str,
    market: str,
) -> pd.DataFrame:
    start_ms = _to_ms(start_date)
    end_ms = _to_ms(end_date)
    ccxt_symbol = _normalize_ccxt_symbol(symbol_any, market)

    all_rows: List[List[float]] = []
    since = start_ms
    limit = 1000

    max_iters = 200000
    it = 0

    while since < end_ms and it < max_iters:
        it += 1
        candles = await exchange.fetch_ohlcv(
            ccxt_symbol,
            timeframe=interval,
            since=since,
            limit=limit,
        )
        if not candles:
            break

        for ts, o, h, l, c, v in candles:
            if ts > end_ms:
                break
            all_rows.append([ts, o, h, l, c, v])

        last_ts = candles[-1][0]
        if last_ts == since:
            break
        since = last_ts + 1

        if last_ts >= end_ms:
            break

    df = pd.DataFrame(all_rows, columns=["timestamp", "open", "high", "low", "close", "volume"])
    if df.empty:
        return df

    df["timestamp"] = pd.to_datetime(df["timestamp"], unit="ms", utc=True).dt.tz_convert(None)
    return _std_df(df)


# -------------------------
# Merge + Save
# -------------------------
async def ensure_csv_ohlcv(
    exchange,
    data_root: str,
    symbol_any: str,
    interval: str,
    start_date: str,
    end_date: str,
    market: str,
    quiet: bool = False,
    retries: int = 2,
) -> Tuple[Optional[pd.DataFrame], str]:
    _ensure_dir(data_root)
    out_csv = _out_path(data_root, symbol_any, interval, market)

    df_existing: Optional[pd.DataFrame] = None
    if os.path.exists(out_csv):
        try:
            df_existing = pd.read_csv(out_csv)
            if "timestamp" in df_existing.columns and not df_existing.empty:
                df_existing["timestamp"] = pd.to_datetime(df_existing["timestamp"])
                df_existing = _std_df(df_existing)
            else:
                df_existing = None
        except Exception:
            df_existing = None

    last_err: Optional[Exception] = None
    df_new: Optional[pd.DataFrame] = None

    for attempt in range(retries + 1):
        try:
            df_new = await fetch_ohlcv_ccxt(exchange, symbol_any, interval, start_date, end_date, market)
            last_err = None
            break
        except Exception as e:
            last_err = e
            await asyncio.sleep(0.8 * (attempt + 1))

    if last_err is not None:
        raise last_err

    if df_new is None or df_new.empty:
        # fallback to existing (or None)
        if df_existing is not None and not df_existing.empty:
            df_existing.to_csv(out_csv, index=False)
            return df_existing, out_csv
        return None, out_csv

    if df_existing is not None and not df_existing.empty:
        merged = pd.concat([df_existing, df_new], ignore_index=True)
        merged = _std_df(merged)
    else:
        merged = df_new

    merged.to_csv(out_csv, index=False)

    if not quiet:
        print(merged.head())
        print(merged.tail())
        print("rows:", len(merged))
        print("saved:", out_csv)

    return merged, out_csv


# -------------------------
# Reporting
# -------------------------
@dataclass
class Counters:
    ok: int = 0
    empty: int = 0
    err: int = 0


def _write_reports(
    report_dir: str,
    ok_syms: List[str],
    empty_syms: List[str],
    err_syms: List[str],
    meta: Dict[str, object],
) -> None:
    _ensure_dir(report_dir)

    ok_path = os.path.join(report_dir, "ok_symbols.txt")
    empty_path = os.path.join(report_dir, "empty_symbols.txt")
    err_path = os.path.join(report_dir, "err_symbols.txt")
    summary_path = os.path.join(report_dir, "summary.json")

    def _w(path: str, items: List[str]) -> None:
        items = sorted(list(dict.fromkeys(items)))
        with open(path, "w", encoding="utf-8") as f:
            for s in items:
                f.write(s + "\n")

    _w(ok_path, ok_syms)
    _w(empty_path, empty_syms)
    _w(err_path, err_syms)

    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, indent=2)


# -------------------------
# Parallel runner
# -------------------------
async def run_many(
    symbols_input: Optional[List[str]],
    interval: str,
    start_date: str,
    end_date: str,
    market: str,
    data_root: str,
    report_dir: str,
    max_concurrency: int,
    quiet: bool,
    auto_generate: bool,
) -> None:
    sem = asyncio.Semaphore(max_concurrency)
    counters = Counters()

    ok_syms: List[str] = []
    empty_syms: List[str] = []
    err_syms: List[str] = []

    exchange = await _make_exchange(market)

    # resolve symbols
    try:
        symbols: List[str]
        if symbols_input and len(symbols_input) > 0:
            symbols = symbols_input
        else:
            if not auto_generate:
                raise SystemExit("ERROR: provide --symbol / --symbols-file OR use --auto-generate-symbols")
            symbols = await auto_generate_symbols(exchange, market)
            if not quiet:
                print(f"[GEN] auto-generated {len(symbols)} symbols for market={market}")

        # canonicalize inputs (keep as BTCUSDT for reporting + filenames)
        symbols = [ _canonical_symbol_for_filename(s) for s in symbols ]
        symbols = sorted(list(dict.fromkeys(symbols)))

        async def _job(sym_any: str):
            nonlocal counters
            async with sem:
                sym = _canonical_symbol_for_filename(sym_any)
                try:
                    df, path = await ensure_csv_ohlcv(
                        exchange=exchange,
                        data_root=data_root,
                        symbol_any=sym,
                        interval=interval,
                        start_date=start_date,
                        end_date=end_date,
                        market=market,
                        quiet=True,  # we handle our own logging
                    )

                    # classify
                    if df is None or len(df) == 0:
                        counters.empty += 1
                        empty_syms.append(sym)
                        print(f"[EMPTY] {sym} {interval} {market} rows=0 (likely not listed in date range)")
                        return

                    counters.ok += 1
                    ok_syms.append(sym)
                    if quiet:
                        print(f"[OK] {sym} {interval} {market} rows={len(df)} -> {path}")
                    else:
                        print(f"[OK] {sym} {interval} {market} rows={len(df)} -> {path}")

                except asyncio.CancelledError:
                    raise
                except Exception as e:
                    counters.err += 1
                    err_syms.append(sym)
                    print(f"[ERR] {sym} {interval} {market}: {e}")

        tasks = [asyncio.create_task(_job(s)) for s in symbols]

        try:
            await asyncio.gather(*tasks)
        except KeyboardInterrupt:
            # cancel remaining tasks cleanly
            for t in tasks:
                t.cancel()
            print("[STOP] cancelled by user (Ctrl+C)")
            # wait cancellation
            await asyncio.gather(*tasks, return_exceptions=True)

    finally:
        try:
            await exchange.close()
        except Exception:
            pass

        meta = {
            "market": market,
            "interval": interval,
            "start": start_date,
            "end": end_date,
            "data_root": data_root,
            "report_dir": report_dir,
            "max_concurrency": max_concurrency,
            "counts": {"ok": counters.ok, "empty": counters.empty, "err": counters.err},
        }
        _write_reports(report_dir, ok_syms, empty_syms, err_syms, meta)
        print(
            f"[REPORT] ok={counters.ok} empty={counters.empty} err={counters.err} -> {os.path.abspath(report_dir)}"
        )


# -------------------------
# CLI
# -------------------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--market", choices=["spot", "usdm"], default="usdm")
    ap.add_argument("--symbol", help="single symbol, e.g. BTCUSDT or BTC/USDT:USDT")
    ap.add_argument("--symbols-file", help="file with symbols, one per line")
    ap.add_argument("--auto-generate-symbols", action="store_true",
                    help="if no --symbol/--symbols-file, generate from exchange markets")
    ap.add_argument("--interval", required=True, help="e.g. 1m/5m/15m/1h/4h...")
    ap.add_argument("--start", required=True)
    ap.add_argument("--end", required=True)
    ap.add_argument("--data-root", default=os.path.join(os.getcwd(), "data_backup_20251206_041237"))
    ap.add_argument("--report-dir", default=os.path.join(os.getcwd(), "download_reports"))
    ap.add_argument("--max-concurrency", type=int, default=3)
    ap.add_argument("--quiet", action="store_true")
    args = ap.parse_args()

    symbols: Optional[List[str]] = None
    if args.symbol:
        symbols = [args.symbol.strip().upper()]
    elif args.symbols_file:
        symbols = _read_symbols_file(args.symbols_file)
    else:
        symbols = None  # maybe auto-generate

    _ensure_dir(args.data_root)
    _ensure_dir(args.report_dir)

    try:
        asyncio.run(
            run_many(
                symbols_input=symbols,
                interval=args.interval,
                start_date=args.start,
                end_date=args.end,
                market=args.market,
                data_root=args.data_root,
                report_dir=args.report_dir,
                max_concurrency=args.max_concurrency,
                quiet=args.quiet,
                auto_generate=args.auto_generate_symbols,
            )
        )
    except KeyboardInterrupt:
        # Ctrl+C -> no traceback
        print("[STOP] cancelled by user (Ctrl+C) - reports were saved.")
        return


if __name__ == "__main__":
    main()
