import pandas as pd
import numpy as np

CSV_PATH = "engine/live/logs/trades.csv"


def max_drawdown(equity):
    peak = equity[0]
    max_dd = 0

    for x in equity:
        if x > peak:
            peak = x
        dd = peak - x
        if dd > max_dd:
            max_dd = dd

    return max_dd


def main():
    df = pd.read_csv(CSV_PATH)

    if df.empty:
        print("❌ Trade yok")
        return

    df["pnl"] = df["pnl"].astype(float)

    total = len(df)
    wins = df[df["pnl"] > 0]
    losses = df[df["pnl"] <= 0]

    win_rate = len(wins) / total * 100
    avg_win = wins["pnl"].mean() if not wins.empty else 0
    avg_loss = losses["pnl"].mean() if not losses.empty else 0

    expectancy = (win_rate / 100) * avg_win + (1 - win_rate / 100) * avg_loss

    df["equity"] = df["pnl"].cumsum()
    equity_curve = df["equity"].tolist()
    dd = max_drawdown(equity_curve)

    sl_count = (df["reason"] == "SL").sum()
    tp_count = (df["reason"] == "TP").sum()

    print("\n📊 PAPER TRADING PERFORMANCE")
    print("=" * 35)
    print(f"Total trades     : {total}")
    print(f"Win rate         : {win_rate:.2f}%")
    print(f"Avg win          : {avg_win:.2f}")
    print(f"Avg loss         : {avg_loss:.2f}")
    print(f"Expectancy       : {expectancy:.2f}")
    print(f"Max drawdown     : {dd:.2f}")
    print(f"TP count         : {tp_count}")
    print(f"SL count         : {sl_count}")
    print("=" * 35)


if __name__ == "__main__":
    main()
