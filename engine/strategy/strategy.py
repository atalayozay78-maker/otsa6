# ============================================================
# strategy.py
# SINGLE SOURCE OF TRUTH – VETO MODEL
# ============================================================

import pandas as pd
import numpy as np
import os

if os.environ.get("API_MODE") != "1":
    print(">>> STRATEGY.PY LOADED (VETO MODEL) <<<")


# ============================================================
# HTF POSITION RESOLVER (VETO LOGIC)
# ============================================================

def resolve_position_type(position_type: str, trend_up: bool, htf_mode: str):
    """
    htf_mode:
      - trend  : HTF yönü KİLİT (veto)
      - filter : HTF sadece ENGELLEYİCİ (scalp)
    """
    position_type = (position_type or "BOTH").upper()
    htf_mode = (htf_mode or "trend").lower()

    # HTF FILTER → sadece veto eder, yön seçmez
    if htf_mode == "filter":
        return position_type

    # HTF TREND → yön kilidi
    if position_type == "BOTH":
        return "LONG" if trend_up else "SHORT"

    if position_type == "LONG" and not trend_up:
        return None

    if position_type == "SHORT" and trend_up:
        return None

    return position_type


# ============================================================
# INDICATOR SIGNALS (LTF – OY VERENLER)
# ============================================================

def calculate_signals(df: pd.DataFrame, indicators: dict, params: dict):
    signals = []
    close = df["close"]

    # ===================== RSI =====================
    if indicators.get("rsi"):
        p = int(params.get("rsi_period", 14))
        os = float(params.get("rsi_oversold", 30))
        ob = float(params.get("rsi_overbought", 70))

        delta = close.diff()
        gain = delta.clip(lower=0).rolling(p).mean()
        loss = (-delta.clip(upper=0)).rolling(p).mean()
        rs = gain / loss.replace(0, 1e-9)
        rsi = 100 - (100 / (1 + rs))

        if rsi.iloc[-1] < os:
            signals.append("BUY")
        elif rsi.iloc[-1] > ob:
            signals.append("SELL")

    # ===================== EMA CROSS =====================
    if indicators.get("ema"):
        fast = int(params.get("ema_fast", 12))
        slow = int(params.get("ema_slow", 26))

        ema_f = close.ewm(span=fast).mean()
        ema_s = close.ewm(span=slow).mean()

        if ema_f.iloc[-2] <= ema_s.iloc[-2] and ema_f.iloc[-1] > ema_s.iloc[-1]:
            signals.append("BUY")
        elif ema_f.iloc[-2] >= ema_s.iloc[-2] and ema_f.iloc[-1] < ema_s.iloc[-1]:
            signals.append("SELL")

    # ===================== MACD =====================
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

    # ===================== BOLLINGER BANDS =====================
    if indicators.get("bb"):
        p = int(params.get("bb_period", 20))
        mult = float(params.get("bb_mult", 2))

        ma = close.rolling(p).mean()
        std = close.rolling(p).std()
        upper = ma + mult * std
        lower = ma - mult * std

        if close.iloc[-1] < lower.iloc[-1]:
            signals.append("BUY")
        elif close.iloc[-1] > upper.iloc[-1]:
            signals.append("SELL")

    return signals


# ============================================================
# VETO FILTERS (OY YOK – ENGELLEYİCİ)
# ============================================================

def volatility_veto(df, indicators, params):
    if not indicators.get("atr"):
        return False

    p = int(params.get("atr_period", 14))
    high, low, close = df["high"], df["low"], df["close"]

    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs()
    ], axis=1).max(axis=1)

    atr = tr.rolling(p).mean()
    return atr.iloc[-1] < atr.mean() * 0.7  # düşük volatilite veto


def trend_strength_veto(df, indicators, params):
    if not indicators.get("adx"):
        return False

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

    return abs(plus_di.iloc[-1] - minus_di.iloc[-1]) < 10  # zayıf trend veto


# ============================================================
# SIGNAL AGGREGATION (LTF OYLAMA)
# ============================================================

def aggregate_signals(signals, position_type):
    if not signals or position_type is None:
        return None

    buy = signals.count("BUY")
    sell = signals.count("SELL")

    if buy > sell and position_type in ("LONG", "BOTH"):
        return "LONG"

    if sell > buy and position_type in ("SHORT", "BOTH"):
        return "SHORT"

    return None


# ============================================================
# FINAL ENTRY DECISION (VETO MODEL)
# ============================================================

def decide_entry(
    df: pd.DataFrame,
    df_htf: pd.DataFrame,
    indicators: dict,
    params: dict,
    position_type="BOTH"
):
    # HTF YOKSA → TRADE YOK
    if df_htf is None or len(df_htf) < 50:
        return None

    # HTF TREND
    ema = df_htf["close"].ewm(span=50).mean()
    trend_up = df_htf["close"].iloc[-1] > ema.iloc[-1]

    htf_mode = params.get("htf_mode", "trend")

    resolved_position_type = resolve_position_type(
        position_type,
        trend_up,
        htf_mode
    )

    if resolved_position_type is None:
        return None  # HTF veto

    # VETO FILTERLER
    if volatility_veto(df, indicators, params):
        return None

    if trend_strength_veto(df, indicators, params):
        return None

    # LTF OYLAMA
    signals = calculate_signals(df, indicators, params)
    return aggregate_signals(signals, resolved_position_type)


# ============================================================
# ATR CALCULATION (for SL/TP)
# ============================================================

def calculate_atr(df: pd.DataFrame, period: int = 14):
    """Calculate Average True Range"""
    high, low, close = df["high"], df["low"], df["close"]
    
    tr = pd.concat([
        high - low,
        (high - close.shift()).abs(),
        (low - close.shift()).abs()
    ], axis=1).max(axis=1)
    
    atr = tr.rolling(period).mean()
    return atr
