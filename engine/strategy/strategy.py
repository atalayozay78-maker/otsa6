# ============================================================
# strategy_core.py
# SINGLE SOURCE OF TRUTH
# Optimizer / Retest / LiveTrader ortak motor
# ============================================================

import pandas as pd
import numpy as np

print(">>> STRATEGY.PY LOADED <<<")

# ============================================================
# POSITION TYPE RESOLVER (HTF BASED)
# ============================================================

def resolve_position_type(position_type: str, trend_up: bool):
    """
    HTF trendine göre pozisyon yönünü kilitler
    """
    position_type = (position_type or "BOTH").upper()

    if trend_up:
        return "LONG" if position_type in ("LONG", "BOTH") else None
    else:
        return "SHORT" if position_type in ("SHORT", "BOTH") else None


# ============================================================
# INDICATOR SIGNALS (OY VERENLER)
# ============================================================

def calculate_signals(df: pd.DataFrame, indicators: dict, params: dict):
    signals = []

    close = df["close"]
    high = df["high"]
    low = df["low"]
    volume = df["volume"]

    # ================= 1️⃣ RSI =================
    if indicators.get("rsi"):
        p = int(params.get("rsi_period", 14))
        os = float(params.get("rsi_oversold", 30))
        ob = float(params.get("rsi_overbought", 70))

        delta = close.diff()
        gain = delta.clip(lower=0).rolling(p).mean()
        loss = (-delta.clip(upper=0)).rolling(p).mean()
        rs = gain / loss
        rsi = 100 - (100 / (1 + rs))

        if rsi.iloc[-1] < os:
            signals.append("BUY")
        elif rsi.iloc[-1] > ob:
            signals.append("SELL")

    # ================= 2️⃣ EMA CROSS =================
    if indicators.get("ema"):
        fast = int(params.get("ema_fast", 12))
        slow = int(params.get("ema_slow", 26))

        ema_f = close.ewm(span=fast, adjust=False).mean()
        ema_s = close.ewm(span=slow, adjust=False).mean()

        if ema_f.iloc[-2] <= ema_s.iloc[-2] and ema_f.iloc[-1] > ema_s.iloc[-1]:
            signals.append("BUY")
        elif ema_f.iloc[-2] >= ema_s.iloc[-2] and ema_f.iloc[-1] < ema_s.iloc[-1]:
            signals.append("SELL")

    # ================= 3️⃣ SMA CROSS =================
    if indicators.get("sma"):
        fast = int(params.get("sma_fast", 20))
        slow = int(params.get("sma_slow", 50))

        sma_f = close.rolling(fast).mean()
        sma_s = close.rolling(slow).mean()

        if sma_f.iloc[-2] <= sma_s.iloc[-2] and sma_f.iloc[-1] > sma_s.iloc[-1]:
            signals.append("BUY")
        elif sma_f.iloc[-2] >= sma_s.iloc[-2] and sma_f.iloc[-1] < sma_s.iloc[-1]:
            signals.append("SELL")

    # ================= 4️⃣ MACD =================
    if indicators.get("macd"):
        f = int(params.get("macd_fast", 12))
        s = int(params.get("macd_slow", 26))
        sig = int(params.get("macd_signal", 9))

        ema_f = close.ewm(span=f).mean()
        ema_s = close.ewm(span=s).mean()
        macd = ema_f - ema_s
        macd_sig = macd.ewm(span=sig).mean()

        if macd.iloc[-2] <= macd_sig.iloc[-2] and macd.iloc[-1] > macd_sig.iloc[-1]:
            signals.append("BUY")
        elif macd.iloc[-2] >= macd_sig.iloc[-2] and macd.iloc[-1] < macd_sig.iloc[-1]:
            signals.append("SELL")

    # ================= 5️⃣ BOLLINGER =================
    if indicators.get("bb"):
        p = int(params.get("bb_period", 20))
        std = float(params.get("bb_std", 2))

        mid = close.rolling(p).mean()
        dev = close.rolling(p).std()
        upper = mid + dev * std
        lower = mid - dev * std

        if close.iloc[-1] < lower.iloc[-1]:
            signals.append("BUY")
        elif close.iloc[-1] > upper.iloc[-1]:
            signals.append("SELL")

    # ================= 6️⃣ STOCHASTIC =================
    if indicators.get("stoch"):
        p = int(params.get("stoch_k", 14))
        low_min = low.rolling(p).min()
        high_max = high.rolling(p).max()
        k = 100 * (close - low_min) / (high_max - low_min)

        if k.iloc[-1] < 20:
            signals.append("BUY")
        elif k.iloc[-1] > 80:
            signals.append("SELL")

    # ================= 7️⃣ VWAP =================
    if indicators.get("vwap"):
        vwap = (close * volume).cumsum() / volume.cumsum()
        signals.append("BUY" if close.iloc[-1] > vwap.iloc[-1] else "SELL")

    # ================= 8️⃣ OBV =================
    if indicators.get("obv"):
        obv = (np.sign(close.diff()) * volume).fillna(0).cumsum()
        signals.append("BUY" if obv.iloc[-1] > obv.iloc[-2] else "SELL")

    # ================= 9️⃣ PSAR (BASİT) =================
    if indicators.get("psar"):
        hl2 = (high + low) / 2
        signals.append("BUY" if close.iloc[-1] > hl2.iloc[-1] else "SELL")

    # ================= 🔟 CCI =================
    if indicators.get("cci"):
        p = int(params.get("cci_period", 20))
        tp = (high + low + close) / 3
        sma = tp.rolling(p).mean()
        mad = (tp - sma).abs().rolling(p).mean()
        cci = (tp - sma) / (0.015 * mad)

        if cci.iloc[-1] < -100:
            signals.append("BUY")
        elif cci.iloc[-1] > 100:
            signals.append("SELL")

    return signals


# ============================================================
# FILTERS (OY VERMEZ)
# ============================================================

def volatility_filter(df, indicators, params):
    if not indicators.get("atr"):
        return True

    p = int(params.get("atr_period", 14))
    high, low, close = df["high"], df["low"], df["close"]

    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs()
    ], axis=1).max(axis=1)

    atr = tr.rolling(p).mean()
    return atr.iloc[-1] > atr.mean()


def trend_strength_filter(df, indicators, params):
    if not indicators.get("adx"):
        return True

    p = int(params.get("adx_period", 14))
    high, low, close = df["high"], df["low"], df["close"]

    up = high.diff()
    down = low.diff().abs()

    plus_dm = np.where((up > down) & (up > 0), up, 0)
    minus_dm = np.where((down > up) & (down > 0), down, 0)

    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs()
    ], axis=1).max(axis=1)

    atr = tr.rolling(p).mean()
    plus_di = 100 * (pd.Series(plus_dm).rolling(p).mean() / atr)
    minus_di = 100 * (pd.Series(minus_dm).rolling(p).mean() / atr)

    return abs(plus_di.iloc[-1] - minus_di.iloc[-1]) > 10


# ============================================================
# %50 AGGREGATION
# ============================================================

def aggregate_signals(signals, position_type):
    if not signals or position_type is None:
        return None

    buy = signals.count("BUY")
    sell = signals.count("SELL")
    total = len(signals)

    if buy / total >= 0.5 and position_type == "LONG":
        return "LONG"

    if sell / total >= 0.5 and position_type == "SHORT":
        return "SHORT"

    return None


# ============================================================
# FINAL ENTRY DECISION
# ============================================================

def decide_entry(
    df: pd.DataFrame,
    df_htf: pd.DataFrame,
    indicators: dict,
    params: dict,
    position_type="BOTH"
):
    # ❌ HTF yoksa giriş yok
    if df_htf is None or len(df_htf) < 50:
        return None

    ema = df_htf["close"].ewm(span=50, adjust=False).mean()
    trend_up = df_htf["close"].iloc[-1] > ema.iloc[-1]

    resolved_position_type = resolve_position_type(position_type, trend_up)
    if resolved_position_type is None:
        return None

    if not volatility_filter(df, indicators, params):
        return None

    if not trend_strength_filter(df, indicators, params):
        return None

    signals = calculate_signals(df, indicators, params)
    return aggregate_signals(signals, resolved_position_type)

