from engine.live.state import load_state, save_state
from engine.strategy.strategy import calculate_atr
from engine.live.trade_logger import log_trade


def open_position(side, price, ts, df):
    state = load_state()

    if state.get("in_position"):
        return state, "ALREADY_IN_POSITION"

    # --- ATR hesapla ---
    atr_series = calculate_atr(df)
    if atr_series is None or len(atr_series) == 0:
        return state, "ATR_NOT_READY"

    atr = atr_series.iloc[-1]

    # NaN / invalid guard
    if atr is None or atr != atr or atr <= 0:
        return state, "ATR_NOT_READY"

    sl_mult = 1.5
    tp_mult = 2.0

    if side == "LONG":
        sl = price - atr * sl_mult
        tp = price + atr * tp_mult
    else:
        sl = price + atr * sl_mult
        tp = price - atr * tp_mult

    state.update({
        "in_position": True,
        "side": side,
        "entry_price": float(price),
        "entry_ts": ts,
        "sl": float(sl),
        "tp": float(tp)
    })

    save_state(state)
    return state, f"OPEN_{side}_SL={sl:.2f}_TP={tp:.2f}"


def check_sl_tp(price):
    state = load_state()

    if not state.get("in_position"):
        return state, None

    side = state["side"]
    sl = state["sl"]
    tp = state["tp"]

    hit = None

    if side == "LONG":
        if price <= sl:
            hit = "SL"
        elif price >= tp:
            hit = "TP"
    else:  # SHORT
        if price >= sl:
            hit = "SL"
        elif price <= tp:
            hit = "TP"

    return state, hit


def close_position(price, ts, reason):
    state = load_state()

    if not state.get("in_position"):
        return state, "NO_POSITION"

    entry = state["entry_price"]
    side = state["side"]

    pnl = (price - entry) if side == "LONG" else (entry - price)
    state["pnl"] += pnl

    # 📒 CSV LOG (KAPANIŞTA)
    log_trade(
        side=side,
        entry_price=entry,
        exit_price=price,
        pnl=pnl,
        reason=reason
    )

    state.update({
        "in_position": False,
        "side": None,
        "entry_price": None,
        "entry_ts": None,
        "sl": None,
        "tp": None
    })

    save_state(state)
    return state, f"CLOSE_{side}_{reason}_PNL={pnl:.2f}"
