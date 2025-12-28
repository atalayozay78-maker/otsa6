# ============================================================
# engine/data_manager/manager.py
# TIMEFRAME DATA MANAGER
# Single source for OHLCV (raw + derived)
# - Data yoksa indirir
# - Eksik tarih varsa tamamlar
# - HTF ise otomatik üretir (1h -> 4h/12h/1d)
# ============================================================

import os
import time
import pandas as pd
from typing import Optional

# ============================================================
# CONFIG
# ============================================================

BASE_TIMEFRAME = "1h"

DATA_ROOT = os.path.join(os.getcwd(), "data_backup_20251206_041237")
DERIVED_ROOT = os.path.join(DATA_ROOT, "_derived")

os.makedirs(DATA_ROOT, exist_ok=True)
os.makedirs(DERIVED_ROOT, exist_ok=True)

# ============================================================
# TIMEFRAME MAP
# ============================================================
# 1) RAW indirilebilen timeframeler
RAW_TIMEFRAMES = {
    "1m", "3m", "5m", "15m", "30m",
    "1h", "2h", "4h", "6h", "8h", "12h",
    "1d"
}

# 2) 1h'den üretilecek HTF'ler (pandas resample rule!)
DERIVED_FROM_1H = {
    "4h": "4H",
    "12h": "12H",
    "1d": "1D",
}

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
    Main entry point for OHLCV.

    Davranış:
    - Eğer timeframe'in raw CSV'si varsa kullanır, yoksa indirir/tamamlar.
    - Eğer timeframe HTF (4h/12h/1d) ise 1h'den üretir ve cache'ler.
    """

    timeframe = (timeframe or "").strip()
    if timeframe not in RAW_TIMEFRAMES:
        raise ValueError(f"Unsupported timeframe: {timeframe}")

    # HTF isteniyorsa 1h bazlı üretim (cache'li)
    if timeframe in DERIVED_FROM_1H and timeframe != BASE_TIMEFRAME:
        return _load_or_generate_from_1h(symbol, timeframe, start_date, end_date)

    # Diğer tüm durumlarda: raw timeframe olarak indir/oku/tamamla
    return _load_or_download_raw(symbol, timeframe, start_date, end_date)


# ============================================================
# RAW HANDLER (ANY RAW TF)
# ============================================================

def _load_or_download_raw(symbol: str, timeframe: str, start_date, end_date) -> pd.DataFrame:
    """
    timeframe'e ait raw csv yoksa indirir.
    varsa ama istenen tarih aralığını kapsamıyorsa tamamlar.
    """
    path = os.path.join(DATA_ROOT, f"{symbol}_{timeframe}.csv")

    df = None
    if os.path.exists(path):
        try:
            df = pd.read_csv(path, parse_dates=["timestamp"])
        except Exception:
            df = None

    start = pd.to_datetime(start_date) if start_date else None
    end = pd.to_datetime(end_date) if end_date else None

    if df is None or df.empty or (start or end) and (not _covers_range(df, start, end)):
        print(f"[DATA] Downloading missing {timeframe} data → {symbol} ({start_date} → {end_date})")
        _download_ohlcv(symbol, timeframe, start, end, path)
        df = pd.read_csv(path, parse_dates=["timestamp"])

    df = df.sort_values("timestamp").reset_index(drop=True)
    return _filter_dates(df, start_date, end_date)


# ============================================================
# DERIVED HANDLER (4h / 12h / 1d FROM 1h)
# ============================================================

def _load_or_generate_from_1h(symbol: str, timeframe: str, start_date, end_date) -> pd.DataFrame:
    """
    1h raw datasını garanti eder (indirir/tamamlar).
    Sonra 4h/12h/1d üretir (cache).
    """
    derived_path = os.path.join(DERIVED_ROOT, f"{symbol}_{timeframe}.csv")

    # 1h'yi garanti altına al (tam aralığı kapsasın diye None None çekip full cache tutuyoruz)
    raw_1h = _load_or_download_raw(symbol, BASE_TIMEFRAME, None, None)
    if raw_1h is None or raw_1h.empty or len(raw_1h) < 50:
        # burada raise yerine boş dönmek daha güvenli
        return pd.DataFrame(columns=["timestamp", "open", "high", "low", "close", "volume"])

    # Cache varsa ve güncelse oku
    if os.path.exists(derived_path):
        try:
            df_cached = pd.read_csv(derived_path, parse_dates=["timestamp"])
            df_cached = df_cached.sort_values("timestamp").reset_index(drop=True)
            if _is_fresh(raw_1h, df_cached):
                return _filter_dates(df_cached, start_date, end_date)
        except Exception:
            pass

    # Yeniden üret
    df_new = _resample_ohlcv_from_1h(raw_1h, timeframe)
    df_new.to_csv(derived_path, index=False)
    return _filter_dates(df_new, start_date, end_date)


# ============================================================
# HELPERS
# ============================================================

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


def _is_fresh(raw_df: pd.DataFrame, derived_df: pd.DataFrame) -> bool:
    try:
        return raw_df["timestamp"].iloc[-1] <= derived_df["timestamp"].iloc[-1]
    except Exception:
        return False


def _resample_ohlcv_from_1h(df_1h: pd.DataFrame, timeframe: str) -> pd.DataFrame:
    rule = DERIVED_FROM_1H.get(timeframe)
    if not rule:
        raise ValueError(f"Invalid derived timeframe: {timeframe}")

    df = df_1h.copy()
    df = df.set_index("timestamp")

    resampled = df.resample(rule).agg({
        "open": "first",
        "high": "max",
        "low": "min",
        "close": "last",
        "volume": "sum",
    })

    return resampled.dropna().reset_index()


def _filter_dates(df: pd.DataFrame, start_date, end_date) -> pd.DataFrame:
    if df is None or df.empty:
        return pd.DataFrame(columns=["timestamp", "open", "high", "low", "close", "volume"])

    if start_date:
        df = df[df["timestamp"] >= pd.to_datetime(start_date)]
    if end_date:
        df = df[df["timestamp"] <= pd.to_datetime(end_date)]
    return df.reset_index(drop=True)


def _normalize_ccxt_symbol(symbol: str) -> str:
    """
    Futures USDT-M için normalize:
    - BTCUSDT -> BTC/USDT
    - BTC/USDT:USDT -> BTC/USDT
    - BTC/USDT -> BTC/USDT
    """
    s = (symbol or "").strip().upper()

    # ccxt futures bazen "BTC/USDT:USDT" verir, bunu sadeleştir
    if ":USDT" in s:
        s = s.split(":")[0]

    if "/" in s:
        return s

    if s.endswith("USDT") and len(s) > 4:
        return f"{s[:-4]}/USDT"

    return s



# ============================================================
# DOWNLOADER (BINANCE / CCXT SPOT)
# ============================================================

def _download_ohlcv(symbol: str, timeframe: str, start: Optional[pd.Timestamp], end: Optional[pd.Timestamp], csv_path: str):
    """
    Binance USDT-M Futures OHLCV indirir (ccxt.binanceusdm).
    Varolan csv varsa merge eder.
    """
    import ccxt

    ex = ccxt.binanceusdm({
        "enableRateLimit": True,
    })

    ccxt_symbol = _normalize_ccxt_symbol(symbol)

    since = int(start.timestamp() * 1000) if start is not None else None
    end_ts = int(end.timestamp() * 1000) if end is not None else None

    all_rows = []
    safety = 0

    while True:
        safety += 1
        if safety > 200000:
            break

        ohlcv = ex.fetch_ohlcv(ccxt_symbol, timeframe, since=since, limit=1000)
        if not ohlcv:
            break

        for row in ohlcv:
            ts = row[0]
            if end_ts is not None and ts > end_ts:
                break
            all_rows.append(row)

        last_ts = ohlcv[-1][0]
        since = last_ts + 1

        if end_ts is not None and since >= end_ts:
            break

    df_new = pd.DataFrame(all_rows, columns=["timestamp", "open", "high", "low", "close", "volume"])
    if df_new.empty:
        return

    df_new["timestamp"] = pd.to_datetime(df_new["timestamp"], unit="ms")
    df_new = df_new.drop_duplicates("timestamp").sort_values("timestamp")

    if os.path.exists(csv_path):
        try:
            df_old = pd.read_csv(csv_path, parse_dates=["timestamp"])
            df_all = pd.concat([df_old, df_new], ignore_index=True)
            df_all = df_all.drop_duplicates("timestamp").sort_values("timestamp")
            df_all.to_csv(csv_path, index=False)
            return
        except Exception:
            pass

    df_new.to_csv(csv_path, index=False)

