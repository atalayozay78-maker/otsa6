print("🚨 BEN BU RUNNER'IM:", __file__)

import time
import ccxt
import pandas as pd

from engine.live.time_guard import current_candle_close
from engine.live.config import TIMEFRAME_MIN
from engine.live.strategy_adapter import get_live_signal
from engine.live.paper_executor import (
    open_position,
    close_position,
    check_sl_tp
)
from engine.live.state import load_state

SYMBOL = "BTC/USDT"
TF = "5m"

print("🔥 LIVE PAPER TRADING + ATR SL/TP LOOP STARTED")

def main():
    exchange = ccxt.binance({"enableRateLimit": True})
    last_candle_ts = None

    while True:
        candle_ts = current_candle_close(TIMEFRAME_MIN)

        if candle_ts != last_candle_ts:
            print(f"\n🕯️ NEW CANDLE CLOSED → {candle_ts}")

            ohlcv = exchange.fetch_ohlcv(SYMBOL, timeframe=TF, limit=200)
            df = pd.DataFrame(
                ohlcv,
                columns=["ts", "open", "high", "low", "close", "volume"]
            )

            price = df["close"].iloc[-1]
            signal = get_live_signal(df)
            state = load_state()

            print("📊 SIGNAL:", signal, "| PRICE:", price)

            # --- SL / TP CHECK ---
            if state["in_position"]:
                _, hit = check_sl_tp(price)
                if hit:
                    state, msg = close_position(price, candle_ts, hit)
                    print("🔴", msg)

            # --- ENTRY ---
            if not state["in_position"] and signal in ("LONG", "SHORT"):
                state, msg = open_position(signal, price, candle_ts, df)
                print("🟢", msg)

            print("📒 STATE:", load_state())
            last_candle_ts = candle_ts

        else:
            print(f"⏳ WAITING → {candle_ts}")

        time.sleep(1)

if __name__ == "__main__":
    main()
