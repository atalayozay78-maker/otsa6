#!/usr/bin/env python3
import sys
import os
import json
from math import sqrt
from typing import Optional, Dict, Any, List, Tuple

import optuna
from joblib import parallel_backend
from joblib import parallel_backend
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
# TF → HTF RESOLVER
# ============================================================
def resolve_higher_timeframe(timeframe: str, user_htf: Optional[str]) -> Optional[str]:
    if user_htf:
        return user_htf

    return {
        "1m": "5m",
        "3m": "15m",
        "5m": "15m",
        "15m": "1h",
        "30m": "2h",
        "1h": "4h",
        "2h": "6h",
        "4h": "1d",
        "6h": "1d",
        "12h": "1d",
        "1d": "1w",
    }.get(timeframe)


# ============================================================
# POSITION SIZING
# ============================================================
def resolve_position_sizing(config: Dict[str, Any]) -> Tuple[str, float]:
    ps = config.get("positionSizing") or {}
    mode = ps.get("mode") or "balance_percent"
    value = ps.get("value")
    
    if value is None:
        value = 100.0
    
    return mode.lower(), float(value)


def calc_entry_usdt(balance: float, mode: str, value: float) -> float:
    return balance * (value / 100.0) if mode == "balance_percent" else balance


# ============================================================
# METRICS
# ============================================================
def max_drawdown(equity: List[float]) -> float:
    peak = equity[0]
    mdd = 0.0
    for v in equity:
        peak = max(peak, v)
        mdd = min(mdd, (v - peak) / peak)
    return mdd * 100.0


def sharpe(trades: List[float]) -> float:
    if len(trades) < 2:
        return 0.0
    mean = sum(trades) / len(trades)
    var = sum((r - mean) ** 2 for r in trades) / (len(trades) - 1)
    std = sqrt(var) if var > 0 else 0.0
    return (mean / std) * sqrt(len(trades)) if std > 0 else 0.0


# ============================================================
# BACKTEST (NO_RESULT KILLER FIX)
# ============================================================
def backtest(df, df_htf, config, indicators, params):
    if df is None or df_htf is None or len(df) < 200:
        return None

    balance = float(config.get("initialBalance", 10000))
    initial_balance = balance
    leverage = float(config.get("leverage", 1))
    sizing_mode, sizing_value = resolve_position_sizing(config)

    position = None
    equity = [balance]
    trade_returns = []

    wins = long_trades = short_trades = 0

    for i in range(100, len(df)):
        df_slice = df.iloc[:i]

        # 🔑 HTF SLICE (LOOKAHEAD SAFE)
        htf_index = df_slice.index[-1]
        df_htf_slice = df_htf[df_htf.index <= htf_index]

        if len(df_htf_slice) < 50:
            equity.append(balance)
            continue

        if position is None:
            side = decide_entry(
                df_slice,
                df_htf_slice,
                indicators,
                params,
                "BOTH"
            )

            if side is None:
                equity.append(balance)
                continue

            position = {
                "side": side,
                "entry": df_slice["close"].iloc[-1],
                "usdt": calc_entry_usdt(balance, sizing_mode, sizing_value),
            }
            equity.append(balance)
            continue

        price = df_slice["close"].iloc[-1]
        
        # ATR bazlı SL/TP hesapla
        from engine.strategy.strategy import calculate_atr
        atr = calculate_atr(df_slice, params.get("atr_period", 14)).iloc[-1]
        
        sl_distance = atr * params["sl_atr_multiplier"]
        tp_distance = atr * params["tp_atr_multiplier"]
        
        # Price-based SL/TP
        if position["side"] == "LONG":
            sl_price = position["entry"] - sl_distance
            tp_price = position["entry"] + tp_distance
            hit_sl = price <= sl_price
            hit_tp = price >= tp_price
        else:  # SHORT
            sl_price = position["entry"] + sl_distance
            tp_price = position["entry"] - tp_distance
            hit_sl = price >= sl_price
            hit_tp = price <= tp_price
        
        if hit_sl or hit_tp:
            # PnL hesapla
            pnl = (price - position["entry"]) / position["entry"]
            if position["side"] == "SHORT":
                pnl = -pnl
            trade_r = pnl * leverage
            balance += position["usdt"] * trade_r
            trade_returns.append(trade_r)

            if trade_r > 0:
                wins += 1
            if position["side"] == "LONG":
                long_trades += 1
            else:
                short_trades += 1

            position = None

        equity.append(balance)

    # 🚑 KRİTİK FIX: trade yoksa bile sonuç dön
    return {
        "strategy_return": (balance - initial_balance) / initial_balance * 100.0,
        "trades": len(trade_returns),
        "long_trades": long_trades,
        "short_trades": short_trades,
        "win_rate": (wins / len(trade_returns) * 100.0) if trade_returns else 0.0,
        "max_drawdown": max_drawdown(equity),
        "trade_sharpe_ratio": sharpe(trade_returns),
    }


# ============================================================
# OPTUNA
# ============================================================
def optimize_with_optuna(df, df_htf, config, indicators, n_trials):
    best = None

    def objective(trial):
        nonlocal best

        # BASE PARAMS (ATR-based SL/TP)
        params = {
            "sl_atr_multiplier": trial.suggest_float("sl_atr_multiplier", 1.0, 3.0, step=0.5),
            "tp_atr_multiplier": trial.suggest_float("tp_atr_multiplier", 2.0, 6.0, step=0.5),
            "htf_mode": trial.suggest_categorical("htf_mode", ["trend", "filter"]),
            "atr_period": 14,  # Sabit ATR period
        }

        # RSI
        if indicators.get("rsi"):
            params["rsi_period"] = trial.suggest_int("rsi_period", 10, 20, step=2)
            params["rsi_oversold"] = trial.suggest_int("rsi_oversold", 20, 35, step=5)
            params["rsi_overbought"] = trial.suggest_int("rsi_overbought", 65, 80, step=5)

        # EMA
        if indicators.get("ema"):
            params["ema_fast"] = trial.suggest_int("ema_fast", 8, 16, step=2)
            params["ema_slow"] = trial.suggest_int("ema_slow", 20, 30, step=2)

        # MACD
        if indicators.get("macd"):
            params["macd_fast"] = trial.suggest_int("macd_fast", 8, 16, step=2)
            params["macd_slow"] = trial.suggest_int("macd_slow", 20, 30, step=2)
            params["macd_signal"] = trial.suggest_int("macd_signal", 7, 11, step=2)

        # BB
        if indicators.get("bb"):
            params["bb_period"] = trial.suggest_int("bb_period", 15, 25, step=5)
            params["bb_mult"] = trial.suggest_float("bb_mult", 1.5, 2.5, step=0.5)

        metrics = backtest(df, df_htf, config, indicators, params)
        if metrics is None:
            return -999.0

        score = metrics["strategy_return"]

        if best is None or score > best["strategy_return"]:
            best = {**metrics, "best_params": params.copy()}

        return score

    import tempfile
    import os
    
    # Temporary SQLite storage for parallel optimization
    db_path = os.path.join(tempfile.gettempdir(), f"optuna_{os.getpid()}.db")
    storage = f"sqlite:///{db_path}"
    
    study = optuna.create_study(
        direction="maximize",
        storage=storage,
        study_name="optimizer",
        load_if_exists=True
    )
    
    # PROGRESS CALLBACK
    def progress_callback(study, trial):
        completed = len(study.trials)
        progress = (completed / n_trials) * 100
        print(f"PROGRESS:{progress:.1f}", flush=True)
    
    # Paralel optimization (aggressive)
    study.optimize(
        objective, 
        n_trials=n_trials, 
        n_jobs=8,
        show_progress_bar=False,
        callbacks=[progress_callback]
    )
    return best


# ============================================================
# MAIN
# ============================================================
def main():
    body = json.loads(sys.stdin.read() or "{}")

    symbol = body.get("symbol") or (body.get("coins") or [None])[0]
    timeframe = body.get("timeframe", "1h")
    market = body.get("market", "usdm")
    n_trials = int(body.get("nTrials", 100))
    indicators = body.get("indicators", {}) or {}

    htf = resolve_higher_timeframe(timeframe, body.get("higherTimeframe"))
    if not htf:
        htf = resolve_higher_timeframe(timeframe, None)

    start_date = body.get("startDate")
    end_date = body.get("endDate")

    df = get_ohlcv(symbol, timeframe, start_date, end_date, market=market)
    df_htf = get_ohlcv(symbol, htf, start_date, end_date, market=market)

    result = optimize_with_optuna(df, df_htf, body, indicators, n_trials)

    if not result:
        print(json.dumps({"error": "no_result"}, ensure_ascii=False))
        return

    buy_hold_return = (
        (df["close"].iloc[-1] - df["close"].iloc[0]) / df["close"].iloc[0] * 100.0
        if df is not None and len(df) > 1 else 0.0
    )

    mode, value = resolve_position_sizing(body)

    out = {
        "market": market,
        "symbol": symbol,
        "timeframe": timeframe,
        "higherTimeframe": htf,
        "strategy_return": result["strategy_return"],
        "buy_hold_return": buy_hold_return,
        "trades": result["trades"],
        "long_trades": result["long_trades"],
        "short_trades": result["short_trades"],
        "win_rate": result["win_rate"],
        "max_drawdown": result["max_drawdown"],
        "trade_sharpe_ratio": result["trade_sharpe_ratio"],
        "positionSizing": f"{mode}:{int(value)}",
        "best_params": result["best_params"],
    }

    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()