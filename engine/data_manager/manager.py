# ============================================================
# engine/data_manager/manager.py
# TIMEFRAME DATA MANAGER
# Single source for OHLCV (raw + derived + auto-download)
# - market aware: spot/usdm
# - raw cache: {DATA_ROOT}/{SYMBOL}_{TF}_{MARKET}.csv
# - derived cache: {DERIVED_ROOT}/{SYMBOL}_{TF}_{MARKET}.csv
# ============================================================

from __future__ import annotations

import os
import sys
import subprocess
import pandas as pd
from typing import Optional, Tuple


# ============================================================
# CONFIG
# ============================================================

DATA_ROOT = os.path.join(os.getcwd(), "data_backup_20251206_041237")
DERIVED_ROOT = os.path.join(DATA_ROOT, "_derived")
os.makedirs(DATA_ROOT, exist_ok=True)
os.makedirs(DERIVED_ROOT, exist_ok=True)

RAW_TIMEFRAMES = {"1m", "5m", "15m", "1h"}

RESAMPLE_RULES = {
    "1m": "1min",
    "5m": "5min",
    "15m": "15min",
    "1h": "1h",
    "4h": "4h",
    "12h": "12h",
    "1d": "1D",
}

SOURCE_CANDIDATES = {
    "1d": ["1h", "15m", "5m", "1m"],
    "12h": ["1h", "15m", "5m", "1m"],
    "4h": ["1h", "15m", "5m", "1m"],
    "1h": ["1h", "15m", "5m", "1m"],
    "15m": ["15m", "5m", "1m"],
    "5m": ["5m", "1m"],
    "1m": ["1m"],
}

AUTO_DOWNLOAD = True

# default market: futures (usdt-m)
DEFAULT_MARKET = "usdm"  # "spot" or "usdm"


# ============================================================
# PUBLIC API
# ============================================================
def get_ohlcv(
    symbol: str,
    timeframe: str,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    market: str = DEFAULT_MARKET,
) -> Optional[pd.DataFrame]:
    """
    - Raw timeframe (1m/5m/15m/1h): CSV varsa yükler; yoksa indirir (start/end varsa).
    - Derived timeframe (4h/12h/1d): en uygun küçük TF'den resample üretir (market cache ayrı).
    """
    symbol = (symbol or "").strip().upper()
    timeframe = (timeframe or "").strip()
    market = (market or DEFAULT_MARKET).strip().lower()

    if not symbol:
        raise ValueError("symbol is required")
    if not timeframe:
        raise ValueError("timeframe is required")
    if market not in ("spot", "usdm"):
        raise ValueError("market must be 'spot' or 'usdm'")

    # Raw
    if timeframe in RAW_TIMEFRAMES:
        return _load_raw(symbol, timeframe, start_date, end_date, market, auto_download=AUTO_DOWNLOAD)

    # Derived
    if timeframe in RESAMPLE_RULES:
        return _load_or_generate(symbol, timeframe, start_date, end_date, market, auto_download=AUTO_DOWNLOAD)

    raise ValueError(f"Unsupported timeframe: {timeframe}")


# ============================================================
# PATHS (market-aware)
# ============================================================
def _raw_path(symbol: str, timeframe: str, market: str) -> str:
    return os.path.join(DATA_ROOT, f"{symbol}_{timeframe}_{market}.csv")


def _derived_path(symbol: str, timeframe: str, market: str) -> str:
    return os.path.join(DERIVED_ROOT, f"{symbol}_{timeframe}_{market}.csv")


# ============================================================
# RAW LOADER
# ============================================================
def _load_raw(
    symbol: str,
    timeframe: str,
    start_date,
    end_date,
    market: str,
    auto_download: bool,
) -> Optional[pd.DataFrame]:
    path = _raw_path(symbol, timeframe, market)

    # Eğer dosya yoksa: ancak start/end varsa indir
    if not os.path.exists(path):
        if auto_download and start_date and end_date:
            _download(symbol, timeframe, start_date, end_date, market)
        if not os.path.exists(path):
            return None

    df = pd.read_csv(path)
    if "timestamp" not in df.columns or df.empty:
        return None

    df["timestamp"] = pd.to_datetime(df["timestamp"])
    df = df.sort_values("timestamp").drop_duplicates("timestamp").reset_index(drop=True)

    # İstenen range dosyada yoksa ve start/end varsa indirip merge (downloader merge ediyor varsayımı)
    if auto_download and start_date and end_date:
        if not _covers_range(df, start_date, end_date):
            _download(symbol, timeframe, start_date, end_date, market)
            if not os.path.exists(path):
                return None
            df = pd.read_csv(path)
            df["timestamp"] = pd.to_datetime(df["timestamp"])
            df = df.sort_values("timestamp").drop_duplicates("timestamp").reset_index(drop=True)

    return _filter_dates(df, start_date, end_date)


def _covers_range(df: pd.DataFrame, start_date, end_date) -> bool:
    """
    df range covers requested range?
    df_start <= start and df_end >= end
    """
    if df is None or df.empty:
        return False
    df_start = df["timestamp"].iloc[0]
    df_end = df["timestamp"].iloc[-1]

    if start_date:
        start = pd.to_datetime(start_date)
        if df_start > start:
            return False
    if end_date:
        end = pd.to_datetime(end_date)
        if df_end < end:
            return False

    return True


# ============================================================
# DERIVED HANDLER
# ============================================================
def _load_or_generate(
    symbol: str,
    timeframe: str,
    start_date,
    end_date,
    market: str,
    auto_download: bool,
) -> Optional[pd.DataFrame]:
    dpath = _derived_path(symbol, timeframe, market)

    # ⚠️ Derived üretmek için kaynak DF'yi FULL yükle (None/None)
    # çünkü start/end ile filtrelenmiş kaynak -> resample eksik/yanlış olabilir.
    src_tf, src_df = _get_best_source_df(
        symbol,
        timeframe,
        start_date=None,
        end_date=None,
        market=market,
        auto_download=auto_download,
        required_range_start=start_date,
        required_range_end=end_date,
    )

    if src_df is None or src_df.empty or len(src_df) < 50:
        return None

    # cache ok + fresh?
    if os.path.exists(dpath):
        try:
            df_cached = pd.read_csv(dpath)
            df_cached["timestamp"] = pd.to_datetime(df_cached["timestamp"])
            df_cached = df_cached.sort_values("timestamp").drop_duplicates("timestamp").reset_index(drop=True)

            if _is_fresh(src_df, df_cached):
                return _filter_dates(df_cached, start_date, end_date)
        except Exception:
            pass

    # regenerate
    df_new = _resample_ohlcv(src_df, timeframe)
    df_new.to_csv(dpath, index=False)
    return _filter_dates(df_new, start_date, end_date)


def _get_best_source_df(
    symbol: str,
    target_tf: str,
    start_date,
    end_date,
    market: str,
    auto_download: bool,
    required_range_start=None,
    required_range_end=None,
) -> Tuple[Optional[str], Optional[pd.DataFrame]]:
    """
    - start_date/end_date: load için kullanılacak aralık (raw fonksiyonuna gider)
    - required_range_*: derived üretirken hedef aralığı karşılamak için indirime gerek var mı kontrolü
    """
    candidates = SOURCE_CANDIDATES.get(target_tf, ["1h"])

    # Prefer existing
    for tf in candidates:
        if tf in RAW_TIMEFRAMES and os.path.exists(_raw_path(symbol, tf, market)):
            df = _load_raw(symbol, tf, start_date, end_date, market, auto_download=False)
            if df is not None and not df.empty:
                # Eğer derived için belirli bir aralık isteniyorsa ve raw bunu kapsamıyorsa → indir
                if auto_download and required_range_start and required_range_end:
                    if not _covers_range(df, required_range_start, required_range_end):
                        _download(symbol, tf, required_range_start, required_range_end, market)
                        df = _load_raw(symbol, tf, start_date, end_date, market, auto_download=False)
                if df is not None and not df.empty:
                    return tf, df

    # Else download preferred raw (only if required_range given)
    preferred = candidates[0]
    if preferred in RAW_TIMEFRAMES and auto_download:
        if required_range_start and required_range_end:
            _download(symbol, preferred, required_range_start, required_range_end, market)
            df = _load_raw(symbol, preferred, start_date, end_date, market, auto_download=False)
            if df is not None and not df.empty:
                return preferred, df

    return None, None


def _is_fresh(raw_df: pd.DataFrame, derived_df: pd.DataFrame) -> bool:
    if raw_df is None or raw_df.empty or derived_df is None or derived_df.empty:
        return False
    return raw_df["timestamp"].iloc[-1] <= derived_df["timestamp"].iloc[-1]


def _resample_ohlcv(df: pd.DataFrame, timeframe: str) -> pd.DataFrame:
    rule = RESAMPLE_RULES.get(timeframe)
    if not rule:
        raise ValueError(f"Invalid timeframe for resample: {timeframe}")

    tmp = df.copy()
    tmp["timestamp"] = pd.to_datetime(tmp["timestamp"])
    tmp = tmp.set_index("timestamp")

    resampled = tmp.resample(rule).agg({
        "open": "first",
        "high": "max",
        "low": "min",
        "close": "last",
        "volume": "sum",
    }).dropna()

    return resampled.reset_index()


def _filter_dates(df: pd.DataFrame, start_date, end_date) -> pd.DataFrame:
    if df is None or df.empty:
        return df
    if start_date:
        df = df[df["timestamp"] >= pd.to_datetime(start_date)]
    if end_date:
        df = df[df["timestamp"] <= pd.to_datetime(end_date)]
    return df.reset_index(drop=True)


# ============================================================
# DOWNLOADER (subprocess)
# ============================================================
def _download(symbol: str, timeframe: str, start_date, end_date, market: str) -> None:
    """
    downloader_async.py'yi çağırır.
    Beklenen çıktı:
      {DATA_ROOT}/{symbol}_{timeframe}_{market}.csv

    Backward-compat:
      Eğer downloader eski isimle kaydediyorsa:
      {DATA_ROOT}/{symbol}_{timeframe}.csv -> rename to expected
    """
    if not start_date or not end_date:
        raise ValueError("start_date and end_date are required for auto-download in manager.py")

    script = os.path.abspath(os.path.join(os.path.dirname(__file__), "downloader_async.py"))
    if not os.path.exists(script):
        raise FileNotFoundError(f"downloader_async.py not found at: {script}")

    cmd = [
        sys.executable, script,
        "--market", market,
        "--symbol", symbol,
        "--interval", timeframe,
        "--start", str(start_date),
        "--end", str(end_date),
        "--data-root", DATA_ROOT,
    ]

    subprocess.run(cmd, check=True)

    expected = _raw_path(symbol, timeframe, market)
    if os.path.exists(expected):
        return

    # ✅ fallback: downloader eski isimle yazmış olabilir (market suffix yok)
    legacy = os.path.join(DATA_ROOT, f"{symbol}_{timeframe}.csv")
    if os.path.exists(legacy):
        # overwrite varsa kaldır (bozuk/yarım olabilir)
        try:
            if os.path.exists(expected):
                os.remove(expected)
        except Exception:
            pass

        os.replace(legacy, expected)  # atomic rename
        return

    raise FileNotFoundError(
        f"[DATA] Download finished but expected CSV not found: {expected}\n"
        f"Also legacy path not found: {legacy}\n"
        f"Downloader may be saving to a different folder or name. Ensure downloader uses --data-root and consistent naming."
    )

