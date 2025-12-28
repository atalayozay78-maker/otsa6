#!/usr/bin/env python3
import sys
import os
import json
from math import sqrt
from typing import Optional, Dict, Any, List, Tuple

import pandas as pd
import optuna

optuna.logging.set_verbosity(optuna.logging.WARNING)

# ============================================================
# PATH FIX
# ============================================================
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
if ROOT not in sys.path:
    sys.path.append(ROOT)

from engine.strategy.strategy import decide_entry
from engine.data_manager.manager import get_ohlcv


# ============================================================
# TF → HTF RESOLVER (user override possible)
# ============================================================
def resolve_higher_timeframe(timeframe: str, user_htf: Optional[str]) -> Optional[str]:
    if user_htf:
        return user_htf

    tf_map = {
        "1m": "5m",
        "3m": "15m",
        "5m": "15m",
        "15m": "1h",
        "30m": "2h",
        "1h": "4h",
        "2h": "6h",
        "4h": "1d",
        "6h": "1d",
        "8h": "1d",
        "12h": "1d",
        "1d": "1w",
    }
    return tf_map.get(timeframe)


# ============================================================
# POSITION SIZING
# ============================================================
def resolve_position_sizing(config: Dict[str, Any]) -> Tuple[str, float]:
    ps = config.get("positionSizing") or {}
    mode = (ps.get("mode") or "balance_percent").lower()
    value = float(ps.get("value", 100))

    if mode == "balance_percent":
        value = max(0.0, min(100.0, value))
    elif mode == "fixed_usdt":
        value = max(0.0, value)
    elif mode == "all_in":
        # legacy shortcut
        mode, value = "balance_percent", 100.0
    else:
        mode, value = "balance_percent", 100.0

    return mode, value


def calc_entry_usdt(balance: float, mode: str, value: float) -> float:
    if balance <= 0:
        return 0.0
    if mode == "balance_percent":
        return balance * (value / 100.0)
    if mode == "fixed_usdt":
        return min(balance, value)
    return balance


# ============================================================
# FEES + SLIPPAGE
# ============================================================
# config JSON:
# "fees": {"taker":0.0004, "maker":0.0002, "slippage":0.0001}
# rates are fractions (0.0004 = 0.04%)
def resolve_fees(config: Dict[str, Any]) -> Dict[str, float]:
    f = config.get("fees") or {}

    taker = float(f.get("taker", 0.0004))       # realistic default (taker)
    maker = float(f.get("maker", 0.0002))       # keep for debug
    slippage = float(f.get("slippage", 0.0001)) # 0.01%

    # safety clamps
    taker = max(0.0, taker)
    maker = max(0.0, maker)
    slippage = max(0.0, slippage)

    return {"taker": taker, "maker": maker, "slippage": slippage}


def calc_fee(notional_usdt: float, fee_rate: float) -> float:
    return abs(float(notional_usdt)) * float(fee_rate)


def apply_slippage_entry(price: float, side: str, slippage: float) -> float:
    # entry: LONG worse -> up, SHORT worse -> down
    if side == "LONG":
        return price * (1.0 + slippage)
    return price * (1.0 - slippage)


def apply_slippage_exit(price: float, side: str, slippage: float) -> float:
    # exit: LONG sell worse -> down, SHORT buyback worse -> up
    if side == "LONG":
        return price * (1.0 - slippage)
    return price * (1.0 + slippage)


# ============================================================
# METRICS
# ============================================================
def buy_and_hold_return(df: pd.DataFrame) -> float:
    if df is None or len(df) < 2:
        return float("nan")
    entry = float(df["close"].iloc[0])
    exit_ = float(df["close"].iloc[-1])
    if entry == 0:
        return float("nan")
    return (exit_ - entry) / entry * 100.0


def max_drawdown_from_equity(equity: List[float]) -> float:
    if not equity:
        return 0.0
    peak = equity[0]
    mdd = 0.0
    for v in equity:
        if v > peak:
            peak = v
        dd = (v - peak) / peak  # negative
        if dd < mdd:
            mdd = dd
    return mdd * 100.0  # percent (negative)


def sharpe_from_trade_returns(trade_returns: List[float]) -> float:
    n = len(trade_returns)
    if n < 2:
        return 0.0

    mean_r = sum(trade_returns) / n
    var = sum((r - mean_r) ** 2 for r in trade_returns) / (n - 1)
    std = sqrt(var) if var > 0 else 0.0
    if std == 0.0:
        return 0.0
    return (mean_r / std) * sqrt(n)


# ============================================================
# BACKTEST
# - sizing: balance_percent / fixed_usdt
# - fees: taker (market-like)
# - slippage: applied to entry/exit prices
# ============================================================
def backtest(
    df: pd.DataFrame,
    df_htf: pd.DataFrame,
    config: Dict[str, Any],
    indicators: Dict[str, Any],
    params: Dict[str, Any],
    position_type: str = "BOTH",
) -> Dict[str, Any]:
    fees_cfg = resolve_fees(config)
    fee_rate = fees_cfg["taker"]
    slippage = fees_cfg["slippage"]

    if df is None or len(df) < 200:
        return {
            "return": -999.0,
            "trades": 0,
            "long_trades": 0,
            "short_trades": 0,
            "win_rate": 0.0,
            "max_drawdown": 0.0,
            "trade_sharpe_ratio": 0.0,
            "total_fees_usdt": 0.0,
            "fees_pct": 0.0,
            "fee_rate": fee_rate,
            "slippage": slippage,
        }

    balance = float(config.get("initialBalance", 10000))
    initial_balance = balance

    leverage = float(config.get("leverage", 1))
    stop_loss = float(params["stop_loss"]) / 100.0
    take_profit = float(params["take_profit"]) / 100.0

    sizing_mode, sizing_value = resolve_position_sizing(config)

    total_fees_usdt = 0.0

    position = None
    trades_closed = 0
    wins = 0
    long_closed = 0
    short_closed = 0

    equity_curve = [balance]
    trade_returns: List[float] = []

    start_i = 100 if len(df) > 100 else 1

    for i in range(start_i, len(df)):
        df_slice = df.iloc[:i]

        # ===== HTF SLICE (LOOKAHEAD YOK)
        df_htf_slice = None
        if df_htf is not None and len(df_htf) > 0:
            ts = df_slice["timestamp"].iloc[-1]
            df_htf_slice = df_htf[df_htf["timestamp"] <= ts]
            if len(df_htf_slice) < 50:
                equity_curve.append(balance)
                continue

        # ===== ENTRY
        if position is None:
            direction = decide_entry(
                df=df_slice,
                df_htf=df_htf_slice,
                indicators=indicators,
                params=params,
                position_type=position_type,
            )

            if direction is None:
                equity_curve.append(balance)
                continue

            entry_price_raw = float(df_slice["close"].iloc[-1])

            # sizing
            entry_usdt = calc_entry_usdt(balance, sizing_mode, sizing_value)
            entry_usdt = min(entry_usdt, balance)  # ✅ safety
            if entry_usdt <= 0:
                equity_curve.append(balance)
                continue

            entry_price = apply_slippage_entry(entry_price_raw, direction, slippage)

            # entry fee (on entry notional)
            fee_entry = calc_fee(entry_usdt, fee_rate)
            if fee_entry >= balance:
                equity_curve.append(balance)
                continue

            balance -= fee_entry
            total_fees_usdt += fee_entry

            position = {
                "type": direction,
                "entry": entry_price,
                "entry_usdt": entry_usdt,
            }

            equity_curve.append(balance)
            continue

        # ===== EXIT
        price_raw = float(df_slice["close"].iloc[-1])
        price = apply_slippage_exit(price_raw, position["type"], slippage)

        entry_price = float(position["entry"])
        entry_usdt = float(position.get("entry_usdt", 0.0))

        if entry_usdt <= 0:
            position = None
            equity_curve.append(balance)
            continue

        pnl = (price - entry_price) / entry_price
        if position["type"] == "SHORT":
            pnl = -pnl

        if pnl <= -stop_loss or pnl >= take_profit:
            trade_r = pnl * leverage
            pnl_usdt = entry_usdt * trade_r

            # ✅ exit notional approx: entry + pnl (clamp)
            exit_notional = max(0.0, entry_usdt + pnl_usdt)
            fee_exit = calc_fee(exit_notional, fee_rate)
            total_fees_usdt += fee_exit

            # apply pnl then fee
            balance += pnl_usdt
            balance -= fee_exit

            trades_closed += 1
            trade_returns.append(trade_r)

            if (pnl_usdt - fee_exit) > 0:
                wins += 1

            if position["type"] == "LONG":
                long_closed += 1
            else:
                short_closed += 1

            position = None

        equity_curve.append(balance)

    total_return = (balance - initial_balance) / initial_balance * 100.0
    win_rate = (wins / trades_closed * 100.0) if trades_closed > 0 else 0.0
    max_dd = max_drawdown_from_equity(equity_curve)
    trade_sharpe = sharpe_from_trade_returns(trade_returns)

    fees_pct = (total_fees_usdt / initial_balance * 100.0) if initial_balance > 0 else 0.0

    return {
        "return": total_return,
        "trades": trades_closed,
        "long_trades": long_closed,
        "short_trades": short_closed,
        "win_rate": win_rate,
        "max_drawdown": max_dd,
        "trade_sharpe_ratio": trade_sharpe,
        "total_fees_usdt": total_fees_usdt,
        "fees_pct": fees_pct,
        "fee_rate": fee_rate,
        "slippage": slippage,
    }


# ============================================================
# OPTUNA
# ============================================================
def optimize_with_optuna(
    df: pd.DataFrame,
    df_htf: pd.DataFrame,
    config: Dict[str, Any],
    indicators: Dict[str, Any],
    n_trials: int,
) -> Dict[str, Any]:
    best_result: Optional[Dict[str, Any]] = None

    def better(a: Dict[str, Any], b: Dict[str, Any]) -> bool:
        if a["return"] != b["return"]:
            return a["return"] > b["return"]
        if a["trade_sharpe_ratio"] != b["trade_sharpe_ratio"]:
            return a["trade_sharpe_ratio"] > b["trade_sharpe_ratio"]
        return a["max_drawdown"] > b["max_drawdown"]

    def objective(trial):
        nonlocal best_result

        params: Dict[str, Any] = {
            "stop_loss": trial.suggest_float("stop_loss", 1.0, 5.0, step=0.5),
            "take_profit": trial.suggest_float("take_profit", 3.0, 15.0, step=0.5),
        }

        if indicators.get("rsi"):
            params["rsi_period"] = trial.suggest_int("rsi_period", 10, 20, step=2)
            params["rsi_oversold"] = trial.suggest_int("rsi_oversold", 20, 40, step=5)
            params["rsi_overbought"] = trial.suggest_int("rsi_overbought", 60, 80, step=5)

        if indicators.get("ema"):
            params["ema_fast"] = trial.suggest_int("ema_fast", 8, 16, step=2)
            params["ema_slow"] = trial.suggest_int("ema_slow", 20, 30, step=2)

        if indicators.get("macd"):
            params["macd_fast"] = trial.suggest_int("macd_fast", 8, 16, step=2)
            params["macd_slow"] = trial.suggest_int("macd_slow", 20, 30, step=2)
            params["macd_signal"] = trial.suggest_int("macd_signal", 7, 11, step=2)

        if indicators.get("bb"):
            params["bb_period"] = trial.suggest_int("bb_period", 15, 30, step=5)
            params["bb_std"] = trial.suggest_float("bb_std", 1.5, 3.0, step=0.5)

        result = backtest(df, df_htf, config, indicators, params, position_type="BOTH")

        if result["trades"] == 0:
            return -999.0

        snap = {**result, "best_params": params}
        if best_result is None or better(snap, best_result):
            best_result = snap

        return float(result["return"])

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=int(n_trials), show_progress_bar=False)

    if best_result is None:
        return {
            "strategy_return": -999.0,
            "trades": 0,
            "long_trades": 0,
            "short_trades": 0,
            "win_rate": 0.0,
            "max_drawdown": 0.0,
            "sharpe_ratio": 0.0,
            "trade_sharpe_ratio": 0.0,
            "total_fees_usdt": 0.0,
            "fees_pct": 0.0,
            "fee_rate": resolve_fees(config)["taker"],
            "slippage": resolve_fees(config)["slippage"],
            "best_params": {},
        }

    return {
        "strategy_return": best_result["return"],
        "trades": best_result["trades"],
        "long_trades": best_result["long_trades"],
        "short_trades": best_result["short_trades"],
        "win_rate": best_result["win_rate"],
        "max_drawdown": best_result["max_drawdown"],
        "sharpe_ratio": best_result["trade_sharpe_ratio"],        # backward compat
        "trade_sharpe_ratio": best_result["trade_sharpe_ratio"],  # explicit
        "total_fees_usdt": best_result.get("total_fees_usdt", 0.0),
        "fees_pct": best_result.get("fees_pct", 0.0),
        "fee_rate": best_result.get("fee_rate", resolve_fees(config)["taker"]),
        "slippage": best_result.get("slippage", resolve_fees(config)["slippage"]),
        "best_params": best_result.get("best_params", {}),
    }


# ============================================================
# MAIN
# ============================================================
def main():
    body = json.loads(sys.stdin.read() or "{}")

    symbol = body.get("symbol") or (body.get("coins") or [None])[0]
    timeframe = body.get("timeframe", "1h")
    user_htf = body.get("higherTimeframe")
    n_trials = int(body.get("nTrials", 100))

    indicators = body.get("indicators", {}) or {}
    config = body

    if not symbol:
        print(json.dumps({"error": "symbol missing"}, ensure_ascii=False))
        return

    higher_tf = resolve_higher_timeframe(timeframe, user_htf)
    if not higher_tf:
        print(json.dumps({"error": f"higherTimeframe could not be resolved for timeframe={timeframe}"}, ensure_ascii=False))
        return

    start_date = body.get("startDate")
    end_date = body.get("endDate")

    market = (body.get("market") or "usdm").strip().lower()

    df = get_ohlcv(symbol, timeframe, start_date, end_date, market=market)
    df_htf = get_ohlcv(symbol, higher_tf, start_date, end_date, market=market)

    if df is None or df_htf is None or len(df) == 0 or len(df_htf) == 0:
        print(json.dumps({"error": "Data missing", "market": market, "symbol": symbol, "timeframe": timeframe, "higherTimeframe": higher_tf}, ensure_ascii=False))
        return

    buy_hold = buy_and_hold_return(df)

    result = optimize_with_optuna(df=df, df_htf=df_htf, config=config, indicators=indicators, n_trials=n_trials)

    sizing_mode, sizing_value = resolve_position_sizing(config)
    fees = resolve_fees(config)

    out = {
        "market": market,
        "symbol": symbol,
        "timeframe": timeframe,
        "higherTimeframe": higher_tf,
        "positionSizing": {"mode": sizing_mode, "value": sizing_value},
        "fees": fees,  # debug/echo
        "fee_rate": result.get("fee_rate", fees["taker"]),
        "slippage": result.get("slippage", fees["slippage"]),
        "strategy_return": result["strategy_return"],
        "buy_hold_return": buy_hold,
        "trades": result["trades"],
        "long_trades": result["long_trades"],
        "short_trades": result["short_trades"],
        "win_rate": result["win_rate"],
        "max_drawdown": result["max_drawdown"],
        "sharpe_ratio": result["sharpe_ratio"],
        "trade_sharpe_ratio": result["trade_sharpe_ratio"],
        "total_fees_usdt": result.get("total_fees_usdt", 0.0),
        "fees_pct": result.get("fees_pct", 0.0),
        "best_params": result["best_params"],
    }

    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
