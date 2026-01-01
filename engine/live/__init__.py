import csv
import os
from datetime import datetime

LOG_DIR = "engine/live/logs"
LOG_FILE = os.path.join(LOG_DIR, "trades.csv")

HEADERS = [
    "timestamp",
    "side",
    "entry_price",
    "exit_price",
    "pnl",
    "reason"
]

def log_trade(side, entry_price, exit_price, pnl, reason):
    os.makedirs(LOG_DIR, exist_ok=True)

    file_exists = os.path.isfile(LOG_FILE)

    with open(LOG_FILE, mode="a", newline="") as f:
        writer = csv.writer(f)

        if not file_exists:
            writer.writerow(HEADERS)

        writer.writerow([
            datetime.utcnow().isoformat(),
            side,
            round(entry_price, 4),
            round(exit_price, 4),
            round(pnl, 4),
            reason
        ])
