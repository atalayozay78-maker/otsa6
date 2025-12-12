# ============================================================
# exit_engine.py — ULTRAFASTTRADER v1.0
# Full Hybrid Dynamic Exit Engine (C + A seçimi)
# ============================================================

import numpy as np


def detect_candle_patterns(df, i):
    """ Geniş Candle Pattern Seti
        (Minimal UI markerları için geri dönecek)
    """
    if i < 2:
        return None

    o = df["open"].iloc[i]
    h = df["high"].iloc[i]
    l = df["low"].iloc[i]
    c = df["close"].iloc[i]

    o1 = df["open"].iloc[i-1]
    c1 = df["close"].iloc[i-1]

    patterns = []

    # ------------------------------
    # Engulfing
    # ------------------------------
    if c > o and c1 < o1 and c > o1 and o < c1:
        patterns.append("bull_engulfing")

    if c < o and c1 > o1 and o > c1 and c < o1:
        patterns.append("bear_engulfing")

    # ------------------------------
    # Pinbar (long wick)
    # ------------------------------
    upper_wick = h - max(c, o)
    lower_wick = min(c, o) - l
    body = abs(c - o)

    if lower_wick > body * 2:
        patterns.append("hammer")

    if upper_wick > body * 2:
        patterns.append("shooting_star")

    # ------------------------------
    # Doji
    # ------------------------------
    if body < (h - l) * 0.1:
        patterns.append("doji")

    return patterns if patterns else None



def dynamic_exit_engine(i, df, position, entry_price, p):
    """
    FULL HYBRID EXIT ENGINE
    D: SuperTrend + ATR + RSI + MACD + Candle Patterns
    A: Minimal UI markers
    """

    if position == 0:
        return {"exit": False}

    price = df["close"].iloc[i]
    atr = df["atr"].iloc[i]
    st = df["supertrend"].iloc[i]
    rsi = df["rsi"].iloc[i]
    macd_line = df["macd_line"].iloc[i]
    macd_signal = df["macd_signal"].iloc[i]

    result = {
        "exit": False,
        "reason": "",
        "tp_price": None,
        "sl_price": None,
        "patterns": None
    }

    # ---------------------------------------------------------
    # 1) Candle Pattern Detection (C seçeneği)
    # ---------------------------------------------------------
    patterns = detect_candle_patterns(df, i)
    if patterns:
        result["patterns"] = patterns

    # ---------------------------------------------------------
    # 2) SuperTrend Flip Exit
    # ---------------------------------------------------------
    if position == 1 and st == -1:
        result["exit"] = True
        result["reason"] = "supertrend_flip"
        return result

    if position == -1 and st == 1:
        result["exit"] = True
        result["reason"] = "supertrend_flip"
        return result

    # ---------------------------------------------------------
    # 3) Momentum Exit (RSI + MACD)
    # ---------------------------------------------------------
    if position == 1:
        if rsi > 70 and macd_line < macd_signal:
            result["exit"] = True
            result["reason"] = "momentum_exit"
            return result

    if position == -1:
        if rsi < 30 and macd_line > macd_signal:
            result["exit"] = True
            result["reason"] = "momentum_exit"
            return result

    # ---------------------------------------------------------
    # 4) Dynamic ATR Stop
    # ---------------------------------------------------------
    sl_mult = p["atr_sl_mult"]
    tp_mult = p["atr_tp_mult"]

    long_tp = entry_price + atr * tp_mult
    long_sl = entry_price - atr * sl_mult

    short_tp = entry_price - atr * tp_mult
    short_sl = entry_price + atr * sl_mult

    if position == 1:
        if tp_mult > 0 and price >= long_tp:
            result["exit"] = True
            result["reason"] = "tp_hit"
            result["tp_price"] = long_tp
            return result
        if sl_mult > 0 and price <= long_sl:
            result["exit"] = True
            result["reason"] = "sl_hit"
            result["sl_price"] = long_sl
            return result

    if position == -1:
        if tp_mult > 0 and price <= short_tp:
            result["exit"] = True
            result["reason"] = "tp_hit"
            result["tp_price"] = short_tp
            return result
        if sl_mult > 0 and price >= short_sl:
            result["exit"] = True
            result["reason"] = "sl_hit"
            result["sl_price"] = short_sl
            return result

    # ---------------------------------------------------------
    # 5) Pattern Based Exit (C + A seçeneği)
    # ---------------------------------------------------------
    if patterns:
        # güçlü reversal patternleri, minimal mod
        if "bear_engulfing" in patterns and position == 1:
            result["exit"] = True
            result["reason"] = "pattern_exit"
            return result

        if "bull_engulfing" in patterns and position == -1:
            result["exit"] = True
            result["reason"] = "pattern_exit"
            return result

        if "shooting_star" in patterns and position == 1:
            result["exit"] = True
            result["reason"] = "pattern_exit"
            return result

        if "hammer" in patterns and position == -1:
            result["exit"] = True
            result["reason"] = "pattern_exit"
            return result

    return result

