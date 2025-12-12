import os
import json

STRATEGY_FOLDER = "engine/strategies/generated"

TEMPLATE = """
import pandas as pd
import numpy as np

def run_strategy(df, params):
    rsi_period = params.get("rsi_period", 14)
    rsi_overbought = params.get("rsi_overbought", 70)
    rsi_oversold = params.get("rsi_oversold", 30)

    macd_fast = params.get("macd_fast", 12)
    macd_slow = params.get("macd_slow", 26)
    macd_signal = params.get("macd_signal", 9)

    st_period = params.get("st_period", 10)
    st_multiplier = params.get("st_multiplier", 3)

    # Basit template - gerçek hesaplar optimizer_engine içinde
    df["rsi"] = df["close"].rolling(rsi_period).mean()
    df["macd"] = df["close"].rolling(macd_fast).mean() - df["close"].rolling(macd_slow).mean()
    df["macd_signal"] = df["macd"].rolling(macd_signal).mean()

    return df
"""


def generate_strategy_files(results):
    """
    Optimizer sonuçlarından Python AutoStrategy dosyaları üretir.
    results: [{"score": float, "params": dict}, ...]
    """

    # Önce score’a göre sırala
    top5 = sorted(results, key=lambda x: x["score"], reverse=True)[:5]

    os.makedirs(STRATEGY_FOLDER, exist_ok=True)

    files = []

    for i, r in enumerate(top5):
        name = f"AutoStrategy_{i+1}"
        file_path = os.path.join(STRATEGY_FOLDER, f"{name}.py")

        code = TEMPLATE.format()

        with open(file_path, "w") as f:
            f.write(code)

        files.append(file_path)

    return files
