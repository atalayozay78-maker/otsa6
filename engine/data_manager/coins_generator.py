#!/usr/bin/env python3
# ============================================================
# coins_generator.py
# - Generates a clean symbol list for Binance USD-M Futures (USDT-margined)
# - Output format: BTCUSDT (no slash, no :USDT)
# ============================================================

from __future__ import annotations

import os
import argparse
import asyncio
from typing import List

import ccxt.async_support as ccxt


def _to_plain_symbol(ccxt_symbol: str) -> str:
    # "BTC/USDT:USDT" -> "BTCUSDT"
    s = ccxt_symbol.upper()
    s = s.split(":")[0]         # "BTC/USDT"
    s = s.replace("/", "")      # "BTCUSDT"
    return s


async def main_async(out_path: str) -> None:
    ex = ccxt.binanceusdm({"enableRateLimit": True})
    try:
        await ex.load_markets()
        symbols: List[str] = []
        for sym, m in ex.markets.items():
            # USDT-margined perpetual futures
            # ccxt unified keys differ by version; these are the safe ones:
            if m.get("quote") != "USDT":
                continue
            if not m.get("swap", False):      # perpetual swap
                continue
            if m.get("active") is False:
                continue

            symbols.append(_to_plain_symbol(sym))

        symbols = sorted(set(symbols))

        os.makedirs(os.path.dirname(out_path) or ".", exist_ok=True)
        with open(out_path, "w", encoding="utf-8") as f:
            for s in symbols:
                f.write(s + "\n")

        print(f"[OK] wrote {len(symbols)} symbols -> {out_path}")
        print("sample:", symbols[:20])

    finally:
        await ex.close()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(os.getcwd(), "coins_usdm.txt"))
    args = ap.parse_args()
    asyncio.run(main_async(args.out))


if __name__ == "__main__":
    main()
