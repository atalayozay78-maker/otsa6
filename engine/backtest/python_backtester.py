# python_backtester.py
import numpy as np
import pandas as pd

# ==========================================
# INDICATORS
# ==========================================

def rsi_indicator(close, period=14, overbought=70, oversold=30):
    close = np.array(close)
    deltas = np.diff(close)
    rsi = np.zeros_like(close)

    seed = deltas[: period + 1]
    up = seed[seed >= 0].sum() / period
    down = -seed[seed < 0].sum() / period
    rs = up / down if down > 0 else 0
    rsi[:period] = 100 - (100 / (1 + rs))

    for i in range(period, len(close)):
        delta = deltas[i - 1]
        up_val = max(delta, 0)
        down_val = max(-delta, 0)

        up = (up * (period - 1) + up_val) / period
        down = (down * (period - 1) + down_val) / period

        rs = up / down if down > 0 else 0
        rsi[i] = 100 - (100 / (1 + rs))

    signals = []
    for value in rsi:
        if np.isnan(value):
            signals.append("HOLD")
        elif value < oversold:
            signals.append("BUY")
        elif value > overbought:
            signals.append("SELL")
        else:
            signals.append("HOLD")

    return rsi, signals


def ema(arr, period):
    arr = np.array(arr)
    alpha = 2 / (period + 1)
    ema_vals = np.zeros_like(arr)
    ema_vals[0] = arr[0]
    for i in range(1, len(arr)):
        ema_vals[i] = alpha * arr[i] + (1 - alpha) * ema_vals[i - 1]
    return ema_vals


def macd_indicator(close, fast=12, slow=26, signal_p=9):
    close = np.array(close)
    fast_ema = ema(close, fast)
    slow_ema = ema(close, slow)
    macd_line = fast_ema - slow_ema
    signal_line = ema(macd_line, signal_p)
    histogram = macd_line - signal_line

    signals = []
    for i in range(len(histogram)):
        if i == 0 or np.isnan(histogram[i]):
            signals.append("HOLD")
        elif histogram[i] > 0 and histogram[i - 1] < 0:
            signals.append("BUY")
        elif histogram[i] < 0 and histogram[i - 1] > 0:
            signals.append("SELL")
        else:
            signals.append("HOLD")

    return histogram, signals


def bollinger_indicator(close, length=20, dev=2.0):
    close = pd.Series(close)
    mid = close.rolling(length).mean()
    std = close.rolling(length).std()

    upper = mid + dev * std
    lower = mid - dev * std

    signals = []
    for p, u, l in zip(close, upper, lower):
        if np.isnan(u) or np.isnan(l):
            signals.append("HOLD")
        elif p <= l:
            signals.append("BUY")
        elif p >= u:
            signals.append("SELL")
            signals.append("SELL")
        else:
            signals.append("HOLD")

    return upper.values, mid.values, lower.values, signals

# ==========================================
# BACKTEST ENGINE
# ==========================================

def run_backtest(ohlcv, strategy="rsi", indicators=None, initial_balance=1000,
                 position_size_type="percentage", position_size_value=10,
                 commission_rate=0.001):

    timestamps = [candle[0] for candle in ohlcv]
    close = [candle[4] for candle in ohlcv]

    # ------------------------------------------
    # Indicator selection
    # ------------------------------------------
    if strategy == "rsi":
        params = indicators[0].get("params", {})
        period = params.get("period", 14)
        overbought = params.get("overbought", 70)
        oversold = params.get("oversold", 30)
        _, signals = rsi_indicator(close, period, overbought, oversold)

    elif strategy == "macd":
        histogram, signals = macd_indicator(close)

    elif strategy == "bollinger":
        _, _, _, signals = bollinger_indicator(close)

    else:
        raise Exception("Unknown strategy")

    # ------------------------------------------
    # Execution model (BUY/SELL)
    # ------------------------------------------
    balance = initial_balance
    in_position = False
    entry_price = 0
    position_amount = 0
    entry_value = 0

    trades = []
    equity = [balance]

    for i, signal in enumerate(signals):
        price = close[i]

        if signal == "BUY" and not in_position:
            if position_size_type == "percentage":
                position_value = balance * (position_size_value / 100)
            else:
                position_value = min(position_size_value, balance)

            commission = position_value * commission_rate
            total_cost = position_value + commission

            if total_cost > balance:
                equity.append(balance)
                continue

            amount = position_value / price
            balance -= total_cost

            in_position = True
            entry_price = price
            position_amount = amount
            entry_value = position_value

            trades.append({
                "type": "BUY",
                "price": price,
                "amount": amount,
                "timestamp": timestamps[i],
                "balance": balance,
                "commission": commission
            })

        elif signal == "SELL" and in_position:
            exit_value = position_amount * price
            commission = exit_value * commission_rate
            net_exit = exit_value - commission

            profit = net_exit - entry_value
            balance += net_exit

            trades.append({
                "type": "SELL",
                "price": price,
                "amount": position_amount,
                "timestamp": timestamps[i],
                "balance": balance,
                "profit": profit,
                "commission": commission
            })

            in_position = False
            entry_price = 0
            entry_value = 0

        equity.append(balance)

    # ------------------------------------------
    # Metrics
    # ------------------------------------------
    sell_trades = [t for t in trades if t["type"] == "SELL"]
    win_trades = [t for t in sell_trades if t["profit"] > 0]
    loss_trades = [t for t in sell_trades if t["profit"] < 0]

    total_return = balance - initial_balance
    total_return_percent = (total_return / initial_balance) * 100
    win_rate = (len(win_trades) / len(sell_trades) * 100) if sell_trades else 0

    peak = equity[0]
    max_dd = 0
    for val in equity:
        if val > peak:
            peak = val
        dd = (peak - val) / peak * 100
        if dd > max_dd:
            max_dd = dd

    # Sharpe
    returns = np.diff(equity) / np.array(equity[:-1])
    sharpe = np.mean(returns) / np.std(returns) * np.sqrt(365) if np.std(returns) > 0 else 0

    return {
        "totalReturn": total_return,
        "totalReturnPercent": total_return_percent,
        "winRate": win_rate,
        "maxDrawdown": max_dd,
        "sharpeRatio": sharpe,
        "totalTrades": len(sell_trades),
        "winningTrades": len(win_trades),
        "losingTrades": len(loss_trades),
        "trades": trades,
        "equity": equity,
        "timestamps": timestamps
    }

