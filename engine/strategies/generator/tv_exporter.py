import os
import json

PINE_FOLDER = "engine/strategies/pinescripts"

# Python → Pine param eşleştirme
PARAM_MAP = {
    "st_multiplier": "st_mult",
    "macd_signal": "macd_signal_len",
}

PINE_TEMPLATE = """
//@version=5
strategy("{name}", overlay=true, margin_long=100, margin_short=100)

// ------------------------------------------------------------
// PARAMETERS (Auto Generated)
// ------------------------------------------------------------
{inputs}

// ------------------------------------------------------------
// INDICATORS
// ------------------------------------------------------------
rsi_val     = ta.rsi(close, rsi_period)
macd_line   = ta.ema(close, macd_fast) - ta.ema(close, macd_slow)
macd_signal = ta.ema(macd_line, macd_signal_len)

[supertrend_line, supertrend_dir] = ta.supertrend(st_mult, st_period)

stoch_k = ta.stoch(high, low, close, stoch_period)
cci_val = ta.cci(high, low, close, cci_period)
roc_val = ta.roc(close, roc_period)
atr_val = ta.atr(atr_period)

basis  = ta.sma(close, bb_period)
dev    = bb_std * ta.stdev(close, bb_period)
bb_up  = basis + dev
bb_low = basis - dev

hma_val = ta.hma(close, hma_period)

// Trend filter
trend_fast = ta.ema(close, 50) > ta.ema(close, 200)

// Range filter
range_val = (bb_up - bb_low) / (basis + 0.000001)

// ------------------------------------------------------------
// ENTRY LOGIC
// ------------------------------------------------------------
long_cond  = false
short_cond = false

if entry_mode == 0
    long_cond  := (rsi_val < rsi_oversold and macd_line > macd_signal and supertrend_dir == 1)
    short_cond := (rsi_val > rsi_overbought and macd_line < macd_signal and supertrend_dir == -1)

if entry_mode == 1
    long_cond  := (macd_line > macd_signal and rsi_val < rsi_oversold and supertrend_dir == 1)
    short_cond := (macd_line < macd_signal and rsi_val > rsi_overbought and supertrend_dir == -1)

if entry_mode == 2
    long_cond  := (supertrend_dir == 1)
    short_cond := (supertrend_dir == -1)

if entry_mode == 3
    long_cond  := (rsi_val > 50 and macd_line > macd_signal and supertrend_dir == 1)
    short_cond := (rsi_val < 50 and macd_line < macd_signal and supertrend_dir == -1)

if entry_mode == 4
    long_cond  := (ta.ema(close, 21) > ta.ema(close, 50))
    short_cond := (ta.ema(close, 21) < ta.ema(close, 50))

// Trend filter aktifse
if trend_filter_enabled
    long_cond  := long_cond  and trend_fast
    short_cond := short_cond and trend_fast == false

// Range filter aktifse
if range_filter_enabled
    long_cond  := long_cond  and (range_val < 0.05)
    short_cond := short_cond and (range_val < 0.05)

// ------------------------------------------------------------
// EXECUTION
// ------------------------------------------------------------
if long_cond
    strategy.entry("Long",  strategy.long)

if short_cond
    strategy.entry("Short", strategy.short)
"""


def normalize_params(params):
    """Python param isimlerini Pine uyumlu hale getirir."""
    fixed = {}
    for key, value in params.items():
        pine_key = PARAM_MAP.get(key, key)
        fixed[pine_key] = value
    return fixed


def params_to_pine_inputs(params):
    """Pine Script input bloklarını üretir."""
    lines = []
    for k, v in params.items():
        if isinstance(v, bool):
            lines.append(f"{k} = input.bool({str(v).lower()}, '{k}')")
        elif isinstance(v, (int, float)):
            lines.append(f"{k} = input.float({v}, '{k}')")
        else:
            lines.append(f"{k} = input.string('{v}', '{k}')")
    return "\n".join(lines)


def generate_pine_script(name, params):
    os.makedirs(PINE_FOLDER, exist_ok=True)

    # Python → Pine param transform
    normalized = normalize_params(params)

    # Pine input block oluştur
    pine_inputs = params_to_pine_inputs(normalized)

    # Final Pine Script
    code = PINE_TEMPLATE.format(
        name=name,
        inputs=pine_inputs
    )

    out_file = os.path.join(PINE_FOLDER, f"{name}.pine")
    with open(out_file, "w") as f:
        f.write(code)

    return out_file
