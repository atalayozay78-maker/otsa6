import optuna
import json
import sys
import ccxt
import pandas as pd
import numpy as np

optuna.logging.set_verbosity(optuna.logging.ERROR)

def fetch_data_once(symbol, timeframe, start, end):
    exchange = ccxt.binance()
    ohlcv = []
    current = start

    while current < end:
        try:
            batch = exchange.fetch_ohlcv(symbol, timeframe, current, limit=1000)
            if not batch:
                break
            ohlcv.extend(batch)
            current = batch[-1][0] + 1
        except:
            break

    df = pd.DataFrame(ohlcv, columns=["timestamp","open","high","low","close","volume"])
    return df

def calculate_rsi(prices, period=14):
    deltas = np.diff(prices)
    seed = deltas[: period + 1]

    up = seed[seed >= 0].sum() / period
    down = -seed[seed < 0].sum() / period
    rs = up / down if down != 0 else 0

    rsi = np.zeros_like(prices)
    rsi[:period] = 100 - 100 / (1 + rs)

    for i in range(period, len(prices)):
        delta = deltas[i - 1]
        up_val = max(delta, 0)
        down_val = max(-delta, 0)
        up = (up * (period - 1) + up_val) / period
        down = (down * (period - 1) + down_val) / period
        rs = up / down if down != 0 else 0
        rsi[i] = 100 - 100 / (1 + rs)

    return rsi

def run_backtest_local(df, period, oversold, overbought, initial_balance, position_size_pct):
    rsi = calculate_rsi(df["close"].values, period)

    balance = initial_balance
    position = None
    trades = []

    for i in range(period + 1, len(df)):
        price = df["close"].iloc[i]

        if position is None and rsi[i] < oversold and rsi[i - 1] >= oversold:
            pos_val = balance * (position_size_pct / 100)
            size = pos_val / price
            position = {"entry_price": price, "size": size}
            balance -= pos_val

        elif position and rsi[i] > overbought and rsi[i - 1] <= overbought:
            exit_val = position["size"] * price
            pnl = exit_val - (position["size"] * position["entry_price"])
            balance += exit_val
            trades.append({"pnl": pnl})
            position = None

    final_balance = balance + (position["size"] * df["close"].iloc[-1] if position else 0)
    total_ret = ((final_balance / initial_balance) - 1) * 100
    win_rate = (
        len([t for t in trades if t["pnl"] > 0]) / len(trades) * 100 if trades else 0
    )

    return {
        "total_return": total_ret,
        "win_rate": win_rate,
        "trades": len(trades),
    }

trial_results = []

def objective(trial):
    period = trial.suggest_int("period", 7, 30)
    oversold = trial.suggest_int("oversold", 20, 40)
    overbought = trial.suggest_int("overbought", 60, 80)

    result = run_backtest_local(
        global_df,
        period,
        oversold,
        overbought,
        initial_balance,
        position_size_pct,
    )

    trial_results.append({
        "params": {
            "period": period,
            "oversold": oversold,
            "overbought": overbought
        },
        "return": result["total_return"],
        "winRate": result["win_rate"],
        "trades": result["trades"]
    })

    score = (
        0.50 * result["total_return"] +
        0.20 * result["win_rate"]
    )

    return score

if __name__ == "__main__":
    symbol = sys.argv[1]
    timeframe = sys.argv[2]
    exchange = ccxt.binance()
    start = exchange.parse8601(sys.argv[3])
    end = exchange.parse8601(sys.argv[4])

    position_size_pct = 10
    initial_balance = 1000

    global_df = fetch_data_once(symbol, timeframe, start, end)

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=50)

    trial_results_sorted = sorted(trial_results, key=lambda x: x["return"], reverse=True)
    top5 = trial_results_sorted[:5]

    output = {
        "bestParams": study.best_params,
        "bestReturn": study.best_value,
        "results": top5
    }

    print(json.dumps(output))
