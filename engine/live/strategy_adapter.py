import pandas as pd
from engine.strategy.strategy import decide_entry

def resample_to_htf(df: pd.DataFrame, rule="1h"):
    df = df.copy()
    df["ts"] = pd.to_datetime(df["ts"], unit="ms")
    df.set_index("ts", inplace=True)

    htf = df.resample(rule).agg({
        "open": "first",
        "high": "max",
        "low": "min",
        "close": "last",
        "volume": "sum"
    }).dropna()

    return htf.reset_index(drop=True)


def get_live_signal(df_ltf: pd.DataFrame):
    # --- HTF üret ---
    df_htf = resample_to_htf(df_ltf, rule="1h")

    if len(df_htf) < 50:
        return "NONE"

    indicators = {
        "rsi": True,
        "ema": True,
        "macd": True,
        "bb": False,
        "atr": True,
        "adx": True
    }

    params = {
        "rsi_period": 14,
        "rsi_oversold": 30,
        "rsi_overbought": 70,
        "ema_fast": 12,
        "ema_slow": 26,
        "macd_fast": 12,
        "macd_slow": 26,
        "macd_signal": 9,
        "atr_period": 14,
        "adx_period": 14,
        "htf_mode": "trend"
    }

    try:
        signal = decide_entry(
            df=df_ltf,
            df_htf=df_htf,
            indicators=indicators,
            params=params,
            position_type="BOTH"
        )
    except Exception as e:
        print("❌ STRATEGY ERROR:", e)
        return "ERROR"

    return signal or "NONE"
