import json
import os

TV_FOLDER = "engine/strategies/pinescripts"

TEMPLATE = """
//------------------------------------------------------------
// Auto-generated TradingView Strategy
// Strategy: {name}
//------------------------------------------------------------
@version=5
strategy("{name}", overlay=true, margin_long=100, margin_short=100)

// INPUTS
rsi_period      = {rsi_period}
rsi_overbought  = {rsi_overbought}
rsi_oversold    = {rsi_oversold}

macd_fast       = {macd_fast}
macd_slow       = {macd_slow}
macd_signal_len = {macd_signal}

st_period       = {st_period}
st_mult         = {st_multiplier}

atr_period      = {atr_period}

//------------------------------------------------------------
// INDICATORS
//------------------------------------------------------------

rsi_val = ta.rsi(close, rsi_period)
macd_line = ta.ema(close, macd_fast) - ta.ema(close, macd_slow)
macd_signal = ta.ema(macd_line, macd_signal_len)

// Supertrend
[supertrend_line, supertrend_dir] = ta.supertrend(st_mult, st_period)

// Entry mode
entry_mode = {entry_mode}

//------------------------------------------------------------
// LONG LOGIC
//------------------------------------------------------------
long_cond = false

if entry_mode == 0
    long_cond := (rsi_val < rsi_oversold and macd_line > macd_signal and supertrend_dir == 1)
if entry_mode == 1
    long_cond := (macd_line > macd_signal and rsi_val < rsi_oversold and supertrend_dir == 1)
if entry_mode == 2
    long_cond := (supertrend_dir == 1)
if entry_mode == 3
    long_cond := (rsi_val > 50 and macd_line > macd_signal and supertrend_dir == 1)
if entry_mode == 4
    long_cond := (ta.ema(close, 21) > ta.ema(close, 50))

//------------------------------------------------------------
// SHORT LOGIC
//------------------------------------------------------------
short_cond = false

if entry_mode == 0
    short_cond := (rsi_val > rsi_overbought and macd_line < macd_signal and supertrend_dir == -1)
if entry_mode == 1
    short_cond := (macd_line < macd_signal and rsi_val > rsi_overbought and supertrend_dir == -1)
if entry_mode == 2
    short_cond := (supertrend_dir == -1)
if entry_mode == 3
    short_cond := (rsi_val < 50 and macd_line < macd_signal and supertrend_dir == -1)
if entry_mode == 4
    short_cond := (ta.ema(close, 21) < ta.ema(close, 50))

//------------------------------------------------------------
// EXECUTION
//------------------------------------------------------------
if long_cond
    strategy.entry("Long", strategy.long)

if short_cond
    strategy.entry("Short", strategy.short)
"""

def generate_pine_script(name, params):
    os.makedirs(TV_FOLDER, exist_ok=True)
    file_path = os.path.join(TV_FOLDER, f"{name}.pine")

    code = TEMPLATE.format(name=name, **params)

    with open(file_path, "w") as f:
        f.write(code)

    return file_path


def export_top_strategies(results):
    """Optimizer top5 sonuçlarından PineScript üretir"""
    safe = []
    for r in results:
        if "return" in r:
            safe.append(r)

    top5 = sorted(safe, key=lambda x: x["return"], reverse=True)[:5]

    files = []
    for i, r in enumerate(top5):
        name = f"Pine_AutoStrategy_{i+1}"
        files.append(generate_pine_script(name, r["params"]))

    return files
