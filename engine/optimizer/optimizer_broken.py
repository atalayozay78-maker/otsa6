import warnings
warnings.filterwarnings("ignore")

import sys
import json
import os
import math
import random
import numpy as np
import pandas as pd
from joblib import Parallel, delayed
from itertools import product

# ============================================================
# DEBUG LOGS
# ============================================================
def debug(*msg):
    print("DEBUG:", *msg, file=sys.stderr)

debug("🚀 Advanced Optimizer v2.0 Started")

# ============================================================
# PATH FIX
# ============================================================
PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
ENGINE_ROOT = os.path.join(PROJECT_ROOT, "engine")

sys.path.insert(0, PROJECT_ROOT)
sys.path.insert(0, ENGINE_ROOT)
sys.path.insert(0, os.path.join(ENGINE_ROOT, "strategies"))
sys.path.insert(0, os.path.join(ENGINE_ROOT, "optimizer"))

# ============================================================
# GLOBAL CONFIG
# ============================================================
MAX_WORKERS = 6
pd.options.mode.copy_on_write = True

# ✅ GLOBAL DATAFRAME FOR MULTIPROCESSING
_GLOBAL_DF = None
_GLOBAL_CONFIG = None

def _set_global_df(df):
    global _GLOBAL_DF
    _GLOBAL_DF = df.copy()

def _get_global_df():
    return _GLOBAL_DF

def _set_global_config(config):
    global _GLOBAL_CONFIG
    _GLOBAL_CONFIG = config

def _get_global_config():
    return _GLOBAL_CONFIG

# ============================================================
# DEFAULT SETTINGS
# ============================================================
DEFAULT_SETTINGS = {
    "initial_balance": 10000,
    "position_size_mode": "percentage",
    "position_size_fixed": 100,
    "position_size_percentage": 10,
    "leverage": 1,
    "margin_mode": "cross",
    "trading_mode": "spot",
    "allow_short": False,
    "funding_rate": 0.0001,
    "maker_fee": 0.0002,
    "taker_fee": 0.0004,
}

# ============================================================
# RISK PROFILES
# ============================================================
RISK_PROFILES = {
    "safe": {
        "atr_sl_mult_range": (1.5, 3.0),
        "atr_tp_mult_range": (2.0, 4.0),
        "entry_mode_pool": [0, 1],
        "trend_filter_enabled": True,
        "range_filter_enabled": True,
        "rsi_oversold_range": (25, 32),
        "rsi_overbought_range": (68, 75),
        "bb_std_range": (2.0, 2.5),
    },
    "balanced": {
        "atr_sl_mult_range": (1.0, 2.5),
        "atr_tp_mult_range": (2.0, 5.0),
        "entry_mode_pool": [0, 1, 2, 4],
        "trend_filter_enabled": None,
        "range_filter_enabled": None,
        "rsi_oversold_range": (25, 35),
        "rsi_overbought_range": (65, 75),
        "bb_std_range": (1.8, 2.8),
    },
    "aggressive": {
        "atr_sl_mult_range": (0.5, 2.0),
        "atr_tp_mult_range": (3.0, 6.0),
        "entry_mode_pool": [0, 1, 2, 3, 4],
        "trend_filter_enabled": False,
        "range_filter_enabled": False,
        "rsi_oversold_range": (20, 35),
        "rsi_overbought_range": (65, 80),
        "bb_std_range": (1.5, 3.0),
    },
}

# ============================================================
# PARAMETER GENERATION - RANDOM
# ============================================================
def generate_params_random(risk_profile="balanced"):
    """Generate random parameters based on risk profile"""
    profile = RISK_PROFILES.get(risk_profile, RISK_PROFILES["balanced"])
    
    rsi_period = random.randint(10, 20)
    rsi_oversold = random.uniform(*profile["rsi_oversold_range"])
    rsi_overbought = random.uniform(*profile["rsi_overbought_range"])
    
    ema_fast = random.randint(8, 15)
    ema_slow = random.randint(20, 50)
    
    macd_fast = random.randint(8, 15)
    macd_slow = random.randint(20, 30)
    macd_signal = random.randint(7, 12)
    
    bb_period = random.randint(15, 25)
    bb_std = random.uniform(*profile["bb_std_range"])
    
    atr_period = random.randint(10, 20)
    atr_sl_mult = random.uniform(*profile["atr_sl_mult_range"])
    atr_tp_mult = random.uniform(*profile["atr_tp_mult_range"])
    
    st_period = random.randint(8, 15)
    st_mult = random.uniform(2.0, 4.0)
    
    entry_mode = random.choice(profile["entry_mode_pool"])
    
    if profile["trend_filter_enabled"] is None:
        trend_filter = random.choice([True, False])
    else:
        trend_filter = profile["trend_filter_enabled"]
    
    if profile["range_filter_enabled"] is None:
        range_filter = random.choice([True, False])
    else:
        range_filter = profile["range_filter_enabled"]
    
    return {
        "rsi_period": rsi_period,
        "rsi_oversold": rsi_oversold,
        "rsi_overbought": rsi_overbought,
        "ema_fast": ema_fast,
        "ema_slow": ema_slow,
        "macd_fast": macd_fast,
        "macd_slow": macd_slow,
        "macd_signal": macd_signal,
        "bb_period": bb_period,
        "bb_std": bb_std,
        "atr_period": atr_period,
        "atr_sl_mult": atr_sl_mult,
        "atr_tp_mult": atr_tp_mult,
        "st_period": st_period,
        "st_mult": st_mult,
        "entry_mode": entry_mode,
        "trend_filter_enabled": trend_filter,
        "range_filter_enabled": range_filter,
    }

# ============================================================
# PARAMETER GENERATION - GRID
# ============================================================
def generate_params_grid(risk_profile="balanced"):
    """Generate grid search parameters"""
    profile = RISK_PROFILES.get(risk_profile, RISK_PROFILES["balanced"])
    
    grid = {
        "rsi_period": [10, 14, 20],
        "rsi_oversold": [25, 30, 35],
        "rsi_overbought": [65, 70, 75],
        "ema_fast": [8, 12],
        "ema_slow": [20, 30, 50],
        "macd_fast": [8, 12],
        "macd_slow": [20, 26],
        "macd_signal": [7, 9],
        "bb_period": [15, 20],
        "bb_std": [2.0, 2.5],
        "atr_period": [10, 14],
        "atr_sl_mult": [1.0, 1.5, 2.0],
        "atr_tp_mult": [2.0, 3.0, 4.0],
        "st_period": [10, 12],
        "st_mult": [2.5, 3.0],
        "entry_mode": profile["entry_mode_pool"],
        "trend_filter_enabled": [True, False] if profile["trend_filter_enabled"] is None else [profile["trend_filter_enabled"]],
        "range_filter_enabled": [True, False] if profile["range_filter_enabled"] is None else [profile["range_filter_enabled"]],
    }
    
    keys = grid.keys()
    values = grid.values()
    combinations = [dict(zip(keys, v)) for v in product(*values)]
    
    debug(f"📊 Grid Search: {len(combinations)} total combinations")
    
    if len(combinations) > 1000:
        debug(f"⚠️ Too many combinations, sampling 1000 random ones")
        combinations = random.sample(combinations, 1000)
    
    return combinations

# ============================================================
# POSITION SIZE CALCULATOR
# ============================================================
def calculate_position_size(balance, config):
    """Calculate position size based on config"""
    if config["position_size_mode"] == "fixed":
        return config["position_size_fixed"]
    else:
        return balance * (config["position_size_percentage"] / 100)

# ============================================================
# LIQUIDATION PRICE CALCULATOR
# ============================================================
def calculate_liquidation_price(entry_price, leverage, direction="long", margin_ratio=0.01):
    """Calculate liquidation price for futures"""
    if direction == "long":
        liq_price = entry_price * (1 - (1 / leverage) + margin_ratio)
    else:
        liq_price = entry_price * (1 + (1 / leverage) - margin_ratio)
    return liq_price

# ============================================================
# FEATURE CALCULATION
# ============================================================
def add_features(df, params):
    """Add technical indicators to dataframe"""
    df = df.copy()
    
    delta = df['close'].diff()
    gain = (delta.where(delta > 0, 0)).rolling(window=params['rsi_period']).mean()
    loss = (-delta.where(delta < 0, 0)).rolling(window=params['rsi_period']).mean()
    rs = gain / loss
    df['rsi'] = 100 - (100 / (1 + rs))
    
    df['ema_fast'] = df['close'].ewm(span=params['ema_fast'], adjust=False).mean()
    df['ema_slow'] = df['close'].ewm(span=params['ema_slow'], adjust=False).mean()
    
    ema_fast = df['close'].ewm(span=params['macd_fast'], adjust=False).mean()
    ema_slow = df['close'].ewm(span=params['macd_slow'], adjust=False).mean()
    df['macd'] = ema_fast - ema_slow
    df['macd_signal'] = df['macd'].ewm(span=params['macd_signal'], adjust=False).mean()
    df['macd_hist'] = df['macd'] - df['macd_signal']
    
    df['bb_middle'] = df['close'].rolling(window=params['bb_period']).mean()
    bb_std = df['close'].rolling(window=params['bb_period']).std()
    df['bb_upper'] = df['bb_middle'] + (bb_std * params['bb_std'])
    df['bb_lower'] = df['bb_middle'] - (bb_std * params['bb_std'])
    
    high_low = df['high'] - df['low']
    high_close = np.abs(df['high'] - df['close'].shift())
    low_close = np.abs(df['low'] - df['close'].shift())
    ranges = pd.concat([high_low, high_close, low_close], axis=1)
    true_range = np.max(ranges, axis=1)
    df['atr'] = true_range.rolling(window=params['atr_period']).mean()
    
    return df.dropna()

# ============================================================
# BACKTEST ENGINE
# ============================================================
def run_backtest(df, params, config):
    """Run backtest with advanced features"""
    balance = config["initial_balance"]
    initial_balance = balance
    position = None
    trades = []
    equity_curve = [balance]
    
    leverage = config["leverage"]
    trading_mode = config["trading_mode"]
    allow_short = config["allow_short"]
    funding_rate = config["funding_rate"]
    maker_fee = config["maker_fee"]
    taker_fee = config["taker_fee"]
    
    funding_intervals = 0
    
    for i in range(len(df)):
        row = df.iloc[i]
        
        if trading_mode == "futures" and position is not None:
            funding_intervals += 1
            if funding_intervals >= 8:
                funding_fee = position['size'] * funding_rate
                balance -= funding_fee
                funding_intervals = 0
        
        if position is None:
            entry_signal = False
            direction = "long"
            
            if params['entry_mode'] == 0:
                if row['rsi'] < params['rsi_oversold']:
                    entry_signal = True
                    direction = "long"
                elif allow_short and row['rsi'] > params['rsi_overbought']:
                    entry_signal = True
                    direction = "short"
                    
            elif params['entry_mode'] == 1:
                if row['macd_hist'] > 0:
                    entry_signal = True
                    direction = "long"
                elif allow_short and row['macd_hist'] < 0:
                    entry_signal = True
                    direction = "short"
                    
            elif params['entry_mode'] == 2:
                if row['ema_fast'] > row['ema_slow']:
                    entry_signal = True
                    direction = "long"
                elif allow_short and row['ema_fast'] < row['ema_slow']:
                    entry_signal = True
                    direction = "short"
                    
            elif params['entry_mode'] == 4:
                if row['close'] < row['bb_lower']:
                    entry_signal = True
                    direction = "long"
                elif allow_short and row['close'] > row['bb_upper']:
                    entry_signal = True
                    direction = "short"
            
            if entry_signal:
                position_size = calculate_position_size(balance, config)
                
                if trading_mode == "futures":
                    position_value = position_size * leverage
                    margin_required = position_size
                else:
                    position_value = position_size
                    margin_required = position_size
                
                if margin_required > balance:
                    continue
                
                entry_fee = position_value * taker_fee
                balance -= entry_fee
                
                if trading_mode == "futures":
                    liq_price = calculate_liquidation_price(row['close'], leverage, direction)
                else:
                    liq_price = 0
                
                position = {
                    'entry_price': row['close'],
                    'entry_index': i,
                    'direction': direction,
                    'size': position_value,
                    'margin': margin_required,
                    'stop_loss': row['close'] - (row['atr'] * params['atr_sl_mult']) if direction == "long" else row['close'] + (row['atr'] * params['atr_sl_mult']),
                    'take_profit': row['close'] + (row['atr'] * params['atr_tp_mult']) if direction == "long" else row['close'] - (row['atr'] * params['atr_tp_mult']),
                    'liquidation_price': liq_price,
                }
        
        elif position is not None:
            exit_signal = False
            exit_price = row['close']
            exit_reason = "signal"
            
            direction = position['direction']
            
            if trading_mode == "futures":
                if direction == "long" and row['low'] <= position['liquidation_price']:
                    exit_signal = True
                    exit_price = position['liquidation_price']
                    exit_reason = "liquidation"
                elif direction == "short" and row['high'] >= position['liquidation_price']:
                    exit_signal = True
                    exit_price = position['liquidation_price']
                    exit_reason = "liquidation"
            
            if not exit_signal:
                if direction == "long":
                    if row['low'] <= position['stop_loss']:
                        exit_signal = True
                        exit_price = position['stop_loss']
                        exit_reason = "stop_loss"
                    elif row['high'] >= position['take_profit']:
                        exit_signal = True
                        exit_price = position['take_profit']
                        exit_reason = "take_profit"
                else:
                    if row['high'] >= position['stop_loss']:
                        exit_signal = True
                        exit_price = position['stop_loss']
                        exit_reason = "stop_loss"
                    elif row['low'] <= position['take_profit']:
                        exit_signal = True
                        exit_price = position['take_profit']
                        exit_reason = "take_profit"
            
            if not exit_signal:
                if params['entry_mode'] == 0:
                    if direction == "long" and row['rsi'] > params['rsi_overbought']:
                        exit_signal = True
                    elif direction == "short" and row['rsi'] < params['rsi_oversold']:
                        exit_signal = True
                        
                elif params['entry_mode'] == 1:
                    if direction == "long" and row['macd_hist'] < 0:
                        exit_signal = True
                    elif direction == "short" and row['macd_hist'] > 0:
                        exit_signal = True
                        
                elif params['entry_mode'] == 2:
                    if direction == "long" and row['ema_fast'] < row['ema_slow']:
                        exit_signal = True
                    elif direction == "short" and row['ema_fast'] > row['ema_slow']:
                        exit_signal = True
            
            if exit_signal:
                quantity = position['size'] / position['entry_price']
                if direction == "long":
                    pnl = (exit_price - position['entry_price']) * quantity
                else:
                    pnl = (position['entry_price'] - exit_price) * quantity
                
                exit_fee = position['size'] * (maker_fee if exit_reason == "signal" else taker_fee)
                pnl -= exit_fee
                
                if exit_reason == "liquidation":
                    pnl = -position['margin']
                
                pnl_pct = (pnl / position['margin']) * 100
                balance += pnl + position['margin']
                
                trades.append({
                    'entry_price': position['entry_price'],
                    'exit_price': exit_price,
                    'direction': direction,
                    'pnl': pnl,
                    'pnl_pct': pnl_pct,
                    'exit_reason': exit_reason,
                })
                
                equity_curve.append(balance)
                position = None
    
    if len(trades) == 0:
        return {
            'trades': 0,
            'total_return_percent': 0,
            'win_rate': 0,
            'max_drawdown': 0,
            'sharpe_ratio': 0,
        }
    
    wins = len([t for t in trades if t['pnl'] > 0])
    win_rate = wins / len(trades)
    total_return = ((balance - initial_balance) / initial_balance) * 100
    
    peak = equity_curve[0]
    max_dd = 0
    for eq in equity_curve:
        if eq > peak:
            peak = eq
        dd = ((peak - eq) / peak) * 100
        if dd > max_dd:
            max_dd = dd
    
    returns = [t['pnl_pct'] for t in trades]
    sharpe = (np.mean(returns) / np.std(returns)) if np.std(returns) > 0 else 0
    
    return {
        'trades': len(trades),
        'total_return_percent': total_return,
        'win_rate': win_rate,
        'max_drawdown': max_dd,
        'sharpe_ratio': sharpe,
        'final_balance': balance,
    }

def evaluate(p):
    """Evaluate parameters using global DataFrame and config"""
    try:
        df = _get_global_df()
        config = _get_global_config()
        
        if df is None or config is None:
            return None
        
        f = add_features(df, p)
        r = run_backtest(f, p, config)
        
        if r["trades"] < 5:
            return None
        
        if r["total_return_percent"] < -50:
            return None
        
        score = (
            r["total_return_percent"] * 0.50
            + r["win_rate"] * 100 * 0.20
            - r["max_drawdown"] * 0.20
            + r["sharpe_ratio"] * 0.10
        )
        
        return {
            "params": p,
            "score": score,
            "return": r["total_return_percent"],
            "winRate": r["win_rate"],
            "trades": r["trades"],
            "drawdown": r["max_drawdown"],
            "sharpe": r["sharpe_ratio"],
        }
    except Exception as e:
        debug(f"Evaluation error: {str(e)}")
        return None

# ============================================================
# MAIN OPTIMIZER
# ============================================================
def ultra_optimize(df, iterations=60, workers=6, risk_profile="balanced", method="random", config=None):
    """
    Main optimization function
    
    Args:
        df: DataFrame with OHLCV data
        iterations: Number of iterations (for random search)
        workers: Number of parallel workers
        risk_profile: "safe", "balanced", or "aggressive"
        method: "random" or "grid"
        config: Trading configuration dict
    """
    if config is None:
        config = DEFAULT_SETTINGS
    
    debug(f"{'='*60}")
    debug(f"🚀 ADVANCED OPTIMIZER STARTED")
    debug(f"{'='*60}")
    debug(f"Method: {method}")
    debug(f"Risk Profile: {risk_profile}")
    debug(f"Iterations: {iterations}")
    debug(f"Workers: {workers}")
    debug(f"Data rows: {len(df)}")
    debug(f"Trading Mode: {config['trading_mode']}")
    debug(f"Leverage: {config['leverage']}x")
    debug(f"Position Size Mode: {config['position_size_mode']}")
    if config['position_size_mode'] == 'fixed':
        debug(f"Position Size: {config['position_size_fixed']} USDT")
    else:
        debug(f"Position Size: {config['position_size_percentage']}% of balance")
    debug(f"{'='*60}")
    
    _set_global_df(df)
    _set_global_config(config)
    
    if method == "grid":
        params_list = generate_params_grid(risk_profile)
    else:
        params_list = [generate_params_random(risk_profile) for _ in range(iterations)]
    
    debug(f"✅ Generated {len(params_list)} parameter sets")
    
    results = Parallel(n_jobs=workers, backend="threading")(
        delayed(evaluate)(p) for p in params_list
    )
    
    total_results = len(results)
    valid_results = len([r for r in results if r is not None])
    invalid_results = total_results - valid_results
    
    debug(f"\n{'='*60}")
    debug(f"OPTIMIZATION RESULTS")
    debug(f"{'='*60}")
    debug(f"Total iterations: {total_results}")
    debug(f"Valid results: {valid_results}")
    debug(f"Invalid results (filtered): {invalid_results}")
    debug(f"Success rate: {valid_results/total_results*100:.1f}%")
    debug(f"{'='*60}")
    
    results = [r for r in results if r is not None]
    
    if len(results) == 0:
        error_msg = f"No valid results found out of {total_results} iterations."
        debug(f"❌ ERROR: {error_msg}")
        raise Exception(error_msg)
    
    results_sorted = sorted(results, key=lambda x: x["score"], reverse=True)
    best = results_sorted[0]
    
    debug(f"\n{'='*60}")
    debug(f"BEST RESULT")
    debug(f"{'='*60}")
    debug(f"Score: {best['score']:.2f}")
    debug(f"Return: {best['return']:.2f}%")
    debug(f"Win Rate: {best['winRate']*100:.2f}%")
    debug(f"Trades: {best['trades']}")
    debug(f"Drawdown: {best['drawdown']:.2f}%")
    debug(f"Sharpe: {best['sharpe']:.2f}")
    debug(f"{'='*60}")
    
    return {
        "best_params": best["params"],
        "best_return": best["return"],
        "best_win_rate": best["winRate"] * 100,
        "best_trades": best["trades"],
        "best_drawdown": best["drawdown"],
        "best_sharpe": best["sharpe"],
        "results": results_sorted[:10],
    }
