# ============================================================
# engine/data_manager/manager.py
# FUTURES (USDT-M) OHLCV MANAGER
# - Single source for OHLCV (download + cache + range completion)
# - Uses ccxt.binanceusdm() (Binance USDT-M Futures)
# - Avoids spot/futures mixing by separate DATA_ROOT
# ============================================================

import os
import time
from typing import Optional, Tuple

import pandas as pd

# ============================================================
# CONFIG
# ============================================================

# Separate folder so spot & futures never mix
DATA_ROOT = os.path.join(os.getcwd(), "data_futures_usdm")
DERIVED_ROOT = os.path.join(DATA_ROOT, "_derived")  # kept for future use

os.makedirs(DATA_ROOT, exist_ok=True)
os.makedirs(DERIVED_ROOT, exist_ok=True)

# If you want: print debug logs
DEBUG = True

# ============================================================
# SUPPORTED TIMEFRAMES (Binance Futures USDT-M)
# ccxt binanceusdm generally supports:
# 1m,3m,5m,15m,30m,1h,2h,4h,6h,8h,12h,1d,3d,1w,1M
# ============================================================

SUPPORTED_TIMEFRAMES = {
    "1m", "3m", "5m", "15m", "30m",
    "1h", "2h", "4h", "6h", "8h", "12h",
    "1d", "3d", "1w", "1M"
}

# ============================================================
# HELPERS: symbol normalization
# ============================================================

def _to_ccxt_symbol(symbol: str) -> str:
    """
    Accepts:
      - "BTCUSDT" -> "BTC/USDT"
      - "BTC/USDT" -> "BTC/USDT"
      - "ETHUSDT" -> "ETH/USDT"
    """
    s = (symbol or "").strip().upper()
    if "/" in s:
        return s
    # common USDT-M perpetual naming
    if s.endswith("USDT") and len(s) > 4:
        base = s[:-4]
        return f"{base}/USDT"
    # fallback: leave as-is (may error if invalid)
    return s

def _to_file_symbol(symbol: str) -> str:
    """
    For filenames: "BTC/USDT" -> "BTCUSDT"
    """
    s = (symbol or "").strip().upper()
    return s.replace("/", "")

def _csv_path(symbol: str, timeframe: str) -> str:
    fs = _to_file_symbol(symbol)
    return os.path.join(DATA_ROOT, f"{fs}_{timeframe}.csv")

# ============================================================
# DATE PARSING
# ============================================================

def _parse_dt(s: Optional[str]) -> Optional[pd.Timestamp]:
    if not s:
        return None
    return pd.to_datetime(s)

def _covers_range(df: pd.DataFrame, start: Optional[pd.Timestamp], end: Optional[pd.Timestamp]) -> bool:
    if df is None or df.empty:
        return False
    df = df.sort_values("timestamp")
    df_start = df["timestamp"].iloc[0]
    df_end = df["timestamp"].iloc[-1]
    if start is not None and df_start > start:
        return False
    if end is not None and df_end < end:
        return False
    return True

def _filter_dates(df: pd.DataFrame, start: Optional[str], end: Optional[str]) -> pd.DataFrame:
    if df is None or df.empty:
        return df
    if start:
        df = df[df["timestamp"] >= pd.to_datetime(start)]
    if end:
        df = df[df["timestamp"] <= pd.to_datetime(end)]
    return df.reset_index(drop=True)

# ============================================================
# DOWNLOAD (ccxt.binanceusdm)
# ============================================================

def _fetch_ohlcv_binance_usdm(symbol: str, timeframe: str, start: Optional[pd.Timestamp], end: Optional[pd.Timestamp]) -> pd.DataFrame:
    """
    Fetch OHLCV from Binance USDT-M futures via CCXT.
    Returns dataframe with columns: timestamp, open, high, low, close, volume
    """
    import ccxt

    ex = ccxt.binanceusdm({
        "enableRateLimit": True,
        # optional: you can set default type futures, but binanceusdm is already futures
    })

    ccxt_symbol = _to_ccxt_symbol(symbol)

    since_ms = int(start.timestamp() * 1000) if start is not None else None
    end_ms = int(end.timestamp() * 1000) if end is not None else None

    all_rows = []
    limit = 1000

    # defensive: load markets once
    ex.load_markets()

    # If symbol not present, raise clearly
    if ccxt_symbol not in ex.markets:
        # Try common alt: sometimes futures uses "BTC/USDT:USDT"
        alt = f"{ccxt_symbol}:USDT"
        if alt in ex.markets:
            ccxt_symbol = alt
        else:
            raise RuntimeError(f"[FUTURES] Symbol not found on binanceusdm: {ccxt_symbol}")

    # loop fetch
    while True:
        batch = ex.fetch_ohlcv(ccxt_symbol, timeframe=timeframe, since=since_ms, limit=limit)
        if not batch:
            break

        for row in batch:
            ts = row[0]
            if end_ms is not None and ts > end_ms:
                break
            all_rows.append(row)

        last_ts = batch[-1][0]
        next_since = last_ts + 1
        since_ms = next_since

        if end_ms is not None and since_ms >= end_ms:
            break

        # respect rate limit
        time.sleep(ex.rateLimit / 1000.0)

        # also break if we’re not moving forward (safety)
        if len(batch) < 2:
            break

    if not all_rows:
        return pd.DataFrame(columns=["timestamp", "open", "high", "low", "close", "volume"])

    df = pd.DataFrame(all_rows, columns=["timestamp", "open", "high", "low", "close", "volume"])
    df["timestamp"] = pd.to_datetime(df["timestamp"], unit="ms")
    df = df.drop_duplicates("timestamp").sort_values("timestamp").reset_index(drop=True)
    return df

def _merge_and_save(csv_path: str, df_new: pd.DataFrame) -> pd.DataFrame:
    if os.path.exists(csv_path):
        df_old = pd.read_csv(csv_path, parse_dates=["timestamp"])
        df = pd.concat([df_old, df_new], ignore_index=True)
        df = df.drop_duplicates("timestamp").sort_values("timestamp").reset_index(drop=True)
    else:
        df = df_new.copy()

    df.to_csv(csv_path, index=False)
    return df

# ============================================================
# PUBLIC API
# ============================================================

def get_ohlcv(
    symbol: str,
    timeframe: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
) -> pd.DataFrame:
    """
    Main entry point:
    - Always futures USDT-M (binanceusdm)
    - If CSV exists and covers range -> read & filter
    - If missing or range incomplete -> download missing range and merge
    - Never returns None; returns empty df if truly unavailable
    """

    timeframe = (timeframe or "").strip()
    if timeframe not in SUPPORTED_TIMEFRAMES:
        raise ValueError(f"Unsupported timeframe: {timeframe}. Supported: {sorted(SUPPORTED_TIMEFRAMES)}")

    start = _parse_dt(start_date)
    end = _parse_dt(end_date)

    path = _csv_path(symbol, timeframe)

    df = None
    if os.path.exists(path):
        try:
            df = pd.read_csv(path, parse_dates=["timestamp"])
            df = df.sort_values("timestamp").reset_index(drop=True)
        except Exception:
            df = None

    if df is None or not _covers_range(df, start, end):
        if DEBUG:
            print(f"[DATA] Futures USDT-M download needed → {symbol} {timeframe} range {start_date} → {end_date}")
            print(f"[DATA] target: {path}")

        df_new = _fetch_ohlcv_binance_usdm(symbol, timeframe, start, end)

        # Merge with old + save
        df = _merge_and_save(path, df_new)

    # Final filter
    df = df.sort_values("timestamp").reset_index(drop=True)
    df = _filter_dates(df, start_date, end_date)

    return df
