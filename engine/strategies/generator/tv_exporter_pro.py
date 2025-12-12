import os

TV_FOLDER = "engine/strategies/pinescripts"

# ============================================================
# PRO Pine Template (BEAST uyumlu dev template)
# ============================================================

PINE_TEMPLATE = """
//@version=5
strategy("AutoStrategy PRO – BEAST Engine",
     overlay=true,
     initial_capital=1000,
     commission_type=strategy.commission.percent,
     commission_value=0.04)

// ==========================================================
// INPUTS — BEAST PARAMETER SET
// ==========================================================

// ---------- RSI ----------
rsi_period           = {rsi_period}
rsi_oversold         = {rsi_oversold}
rsi_overbought       = {rsi_overbought}
rsi_smoothing        = {rsi_smoothing}
rsi_source_opt       = "{rsi_source_opt}"
rsi_bias             = {rsi_bias}
rsi_midline          = {rsi_midline}
rsi_pullback         = {rsi_pullback}
rsi_div_sens         = {rsi_div_sens}

// ---------- MACD ----------
macd_fast            = {macd_fast}
macd_slow            = {macd_slow}
macd_signal          = {macd_signal}
macd_hist_th         = {macd_hist_th}
macd_hist_slope      = {macd_hist_slope}
macd_zero_filter     = {macd_zero_filter}
macd_trend_confirm   = {macd_trend_confirm}
macd_mtf             = {macd_mtf}

// ---------- SUPER TREND ----------
st_period            = {st_period}
st_multiplier        = {st_multiplier}
st_smoothing         = {st_smoothing}
st_sensitivity       = {st_sensitivity}
st_volatility_factor = {st_volatility_factor}
st_dual_mtf          = {st_dual_mtf}

// ---------- ATR ----------
atr_period           = {atr_period}
atr_sl_mult          = {atr_sl_mult}
atr_tp_mult          = {atr_tp_mult}
atr_smoothing        = {atr_smoothing}
atr_regime_filter    = {atr_regime_filter}
atr_range_filter     = {atr_range_filter}

// ---------- BOLLINGER ----------
bb_period            = {bb_period}
bb_std               = {bb_std}
bb_dyn_std           = {bb_dyn_std}
bb_squeeze_factor    = {bb_squeeze_factor}

// ---------- STOCH ----------
stoch_period         = {stoch_period}
stoch_smooth         = {stoch_smooth}
stoch_k              = {stoch_k}
stoch_d              = {stoch_d}
stoch_ob             = {stoch_ob}
stoch_os             = {stoch_os}

// ---------- CCI ----------
cci_period           = {cci_period}
cci_smooth           = {cci_smooth}
cci_high_th          = {cci_high_th}
cci_low_th           = {cci_low_th}

// ---------- ROC ----------
roc_period           = {roc_period}
roc2_period          = {roc2_period}
roc_smooth           = {roc_smooth}

// ---------- VOLUME / VOLATILITY ----------
vol_spike_th         = {vol_spike_th}
vol_ma_period        = {vol_ma_period}
volatility_filter    = {volatility_filter}
volatility_th        = {volatility_th}
range_compression    = {range_compression}
wick_ratio           = {wick_ratio}

// ---------- RISK ----------
risk_dyn_tp          = {risk_dyn_tp}
risk_dyn_sl          = {risk_dyn_sl}
risk_vol_scale       = {risk_vol_scale}
risk_rr              = {risk_rr}
risk_candle_body     = {risk_candle_body}
risk_trend_bias      = {risk_trend_bias}

// ---------- TREND ----------
trend_slope          = {trend_slope}
trend_mtf            = {trend_mtf}
trend_bias           = {trend_bias}
trend_power          = {trend_power}

// ---------- Entry Mode ----------
entry_mode           = {entry_mode}

// ==========================================================
// INTERNAL LOGIC (Entry / Exit / Plot)
// ==========================================================

{full_logic}
"""


# ============================================================
# logic_block — PINE LOGIC KISMI (EKLİ TAM VERSİYON)
# ============================================================

logic_block = """
// ==========================================================
// INTERNAL CALCULATIONS
// ==========================================================

// PRICE SOURCES
src_close  = close
src_hlc3   = hlc3
src_ohlc4  = (open + high + low + close) / 4
rsi_src    = rsi_source_opt == "close" ? src_close : rsi_source_opt == "hlc3" ? src_hlc3 : src_ohlc4

// RSI
rsi_val = ta.rsi(rsi_src, rsi_period) + rsi_bias

// MACD
macd_line = ta.ema(src_close, macd_fast) - ta.ema(src_close, macd_slow)
macd_signal_line = ta.ema(macd_line, macd_signal)
macd_hist = macd_line - macd_signal_line

// SUPER TREND
atr_val = ta.atr(st_period)
upperBand = (high + low) / 2 + st_multiplier * atr_val
lowerBand = (high + low) / 2 - st_multiplier * atr_val
trend = close > upperBand ? 1 : close < lowerBand ? -1 : nz(trend[1], 1)

// BOLLINGER
basis = ta.sma(close, bb_period)
dev = ta.stdev(close, bb_period)
bb_upper = basis + dev * bb_std
bb_lower = basis - dev * bb_std

// VOLUME SPIKE
vol_ma = ta.sma(volume, vol_ma_period)
vol_spike = volume / vol_ma

// TREND FILTER (EMA Ribbon)
ema21 = ta.ema(close, 21)
ema50 = ta.ema(close, 50)
ema200 = ta.ema(close, 200)
trend_fast = ema21 > ema50 ? 1 : ema21 < ema50 ? -1 : 0

// RANGE FILTER
range_width = (bb_upper - bb_lower) / basis


// ==========================================================
// ENTRY ENGINE
// ==========================================================

long_signal  = false
short_signal = false

if entry_mode == 0
    long_signal  := rsi_val < rsi_oversold and macd_line > macd_signal_line
    short_signal := rsi_val > rsi_overbought and macd_line < macd_signal_line

if entry_mode == 1
    long_signal  := macd_line > macd_signal_line
    short_signal := macd_line < macd_signal_line

if entry_mode == 2
    long_signal  := trend == 1
    short_signal := trend == -1

if entry_mode == 3
    long_signal  := vol_spike > vol_spike_th and rsi_val > rsi_midline
    short_signal := vol_spike > vol_spike_th and rsi_val < rsi_midline

if entry_mode == 4
    long_signal  := ema21 > ema50
    short_signal := ema21 < ema50

// TREND FILTER
if trend_bias
    long_signal  := long_signal  and trend_fast == 1
    short_signal := short_signal and trend_fast == -1

// RANGE FILTER
if range_width > range_compression
    long_signal  := false
    short_signal := false


// ==========================================================
// DYNAMIC EXIT ENGINE
// ==========================================================

tp_price_long  = close + atr_val * atr_tp_mult * risk_rr
sl_price_long  = close - atr_val * atr_sl_mult

tp_price_short = close - atr_val * atr_tp_mult * risk_rr
sl_price_short = close + atr_val * atr_sl_mult


// ==========================================================
// EXECUTION
// ==========================================================

if long_signal
    strategy.entry("Long", strategy.long)

if short_signal
    strategy.entry("Short", strategy.short)

// EXIT
strategy.exit("TP/SL Long",  "Long",  stop=sl_price_long,  limit=tp_price_long)
strategy.exit("TP/SL Short", "Short", stop=sl_price_short, limit=tp_price_short)


// ==========================================================
// PLOTTING
// ==========================================================
plot(ema21,  "EMA21", color=color.new(color.blue, 0))
plot(ema50,  "EMA50", color=color.new(color.orange, 0))
plot(ema200, "EMA200", color=color.new(color.red, 0))

plot(sl_price_long,  "SL Long", color=color.red)
plot(tp_price_long,  "TP Long", color=color.green)
plot(sl_price_short, "SL Short", color=color.red)
plot(tp_price_short, "TP Short", color=color.green)
"""


# ============================================================
# EXPORTER — Tek Pine Script üretir
# ============================================================

def export_pro_pine(name: str, params: dict, logic_block: str):
    os.makedirs(TV_FOLDER, exist_ok=True)

    pine_code = PINE_TEMPLATE.format(
        **params,
        full_logic=logic_block
    )

    path = os.path.join(TV_FOLDER, f"{name}.pine")
    with open(path, "w") as f:
        f.write(pine_code)

    return path


# ============================================================
# TOP 5 EXPORTER
# ============================================================

def export_top_pro_strategies(results, logic_block: str):
    out_files = []
    top5 = sorted(results, key=lambda x: x["return"], reverse=True)[:5]

    for i, r in enumerate(top5):
        name = f"AutoStrategy_PRO_{i+1}"
        params = r["params"]
        f = export_pro_pine(name, params, logic_block)
        out_files.append(f)

    return out_files
