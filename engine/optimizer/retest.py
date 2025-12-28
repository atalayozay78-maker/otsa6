#!/usr/bin/env python3
import sys, json, os, pandas as pd
from optimizer import backtest, normalize_best_params
from engine.strategy.strategy import decide_entry

DATA_ROOT = os.path.join(os.getcwd(), "data_backup_20251206_041237")
MAX_BARS = 3000

def get_csv(symbol, tf, start, end):
    df = pd.read_csv(os.path.join(DATA_ROOT, f"{symbol}_{tf}.csv"))
    df["timestamp"] = pd.to_datetime(df["timestamp"], utc=True).dt.tz_localize(None)
    if start: df = df[df["timestamp"] >= pd.to_datetime(start)]
    if end: df = df[df["timestamp"] <= pd.to_datetime(end)]
    return df.reset_index(drop=True)

def main():
    body = json.loads(sys.stdin.read())

    coin = body["coins"][0]
    tf = body["timeframe"]
    htf = body.get("higherTimeframe")
    indicators = body["indicators"]
    params = normalize_best_params(body["params"])
    cfg = body

    df = get_csv(coin, tf, body["startDate"], body["endDate"])
    if len(df) > MAX_BARS:
        df = df.tail(MAX_BARS)

    df_htf = None
    if htf:
        df_htf = get_csv(coin, htf, body["startDate"], body["endDate"])

    result = backtest(
        df,
        cfg,
        indicators,
        trial_params=params,
        df_htf=df_htf,
        return_trades=True
    )

    print(f"data: {json.dumps({'type':'result','data':result})}\n")
    print(f"data: {json.dumps({'type':'done'})}\n")

if __name__ == "__main__":
    main()
