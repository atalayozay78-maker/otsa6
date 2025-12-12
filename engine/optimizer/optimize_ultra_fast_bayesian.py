#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import optuna
import ccxt
import numpy as np
import pandas as pd
import json
import sys

optuna.logging.set_verbosity(optuna.logging.ERROR)


# ------------------------------
#        OHLCV FETCHER
# ------------------------------
def fetch_data(symbol, timeframe, since, until):
    ex = ccxt.binance()
    all_data = []
    cursor = since

    while cursor < until:
        try:
            batch = ex.fetch_ohlcv(symbol, timeframe, since=cursor, limit=1000)
            if not batch:
                break
            all_data.extend(batch)
            cursor = batch[-1][0] + 1
        except Exception:
            break

    df = pd.DataFrame(all_data, columns=["timestamp","open","high","low","close","volume"])
    return df


# ------------------------------
#        RSI CALC
# ------------------------------
def calc_rsi(series, period=14):
    delta = series.diff()

    up = delta.clip(lower=0)
    down = -1 * delta.clip(upper=0)

    ma_up = up.rolling(period).mean()
    ma_down = down.rolling(period).mean()

    rs = ma_up / ma_down
    rsi = 100 - (100 / (1 + rs))
    return rsi.fillna(50)


# ------------------------------
#      BOLLINGER CALC
# ------------------------------
def calc_bbands(series, period=20, dev=2):
    ma = series.rolling(period).mean()
    std = series.rolling(period).std()

    upper = ma + dev * std
    lower = ma - dev * std
    return upper, ma, lower


# ------------------------------
#        MACD CALC
# ------------------------------
def calc_macd(series, fast=12, slow=26, signal=9):
    exp1 = series.ewm(span=fast).mean()
    exp2 = series.ewm(span=slow).mean()
    macd = exp1 - exp2
    sig = macd.ewm(span=signal).mean()
    hist = macd - sig
    return macd, sig, hist


# ------------------------------
#        CORE BACKTEST
# ------------------------------
def run_backtest(df, params, initial_balance=1000, position_pct=10):
    close = df["close"].values
    ts = df["timestamp"].values

    bal = initial_balance
    pos = None
    trades = []
    equity = [bal]

    # indicators
    rsi = calc_rsi(df["close"], params["rsi_period"])
    macd, macd_sig, macd_hist = calc_macd(df["close"])
    bb_upper, bb_mid, bb_lower = calc_bbands(df["close"])

    for i in range(len(df)):
        price = close[i]

        # Signal Logic
        buy_signal = (
            (rsi.iloc[i] < params["rsi_oversold"]) or
            (macd_hist.iloc[i] > 0) or
            (price <= bb_lower.iloc[i])
        )

        sell_signal = (
            (rsi.iloc[i] > params["rsi_overbought"]) or
            (macd_hist.iloc[i] < 0) or
            (price >= bb_upper.iloc[i])
        )

        # BUY
        if buy_signal and pos is None:
            size_value = bal * (position_pct / 100)
            size = size_value / price
            pos = {"entry": price, "size": size, "ts": ts[i]}
            bal -= size_value

        # SELL
        elif sell_signal and pos is not None:
            exit_val = pos["size"] * price
            pnl = exit_val - (pos["size"] * pos["entry"])
            bal += exit_val

            trades.append({
                "entry": pos["entry"],
                "exit": price,
                "pnl": pnl,
                "entry_time": int(pos["ts"]),
                "exit_time": int(ts[i])
            })

            pos = None

        equity.append(bal)

    # final stats
    final_balance = bal
    total_return = ((final_balance / initial_balance) - 1) * 100
    win_rate = 0
    if len(trades) > 0:
        win_rate = len([t for t in trades if t["pnl"] > 0]) / len(trades) * 100

    return {
        "return": total_return,
        "wins": win_rate,
        "trades": trades,
    }


# ------------------------------
#       OBJECTIVE FUNCTION
# ------------------------------
def objective(trial):
    params = {
        "rsi_period": trial.suggest_int("rsi_period", 7, 30),
        "rsi_oversold": trial.suggest_int("rsi_oversold", 20, 35),
        "rsi_overbought": trial.suggest_int("rsi_overbought", 65, 80),
    }

    out = run_backtest(global_df, params)

    score = (
        out["return"] * weight_profit -
        out["wins"] * weight_loss
    )

    trial.set_user_attr("stats", out)
    return score


# ------------------------------
#           MAIN
# ------------------------------
if __name__ == "__main__":
    symbol = sys.argv[1]
    timeframe = sys.argv[2]
    start = ccxt.binance().parse8601(sys.argv[3])
    end = ccxt.binance().parse8601(sys.argv[4])

    global_df = fetch_data(symbol, timeframe, start, end)

    weight_profit = 1.0
    weight_loss = 0.5

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=40)

    best = study.best_params
    stats = study.best_trial.user_attrs["stats"]

    output = {
        "bestParams": best,
        "bestStats": stats,
    }

    print(json.dumps(output))

