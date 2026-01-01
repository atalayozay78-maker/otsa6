import json
import subprocess
import sys

payload = {
    "symbol": "BTCUSDT",
    "timeframe": "1h",
    "market": "usdm",
    "nTrials": 5,
    "indicators": {
        "rsi": True,
        "ema": True
    },
    "initialBalance": 10000,
    "leverage": 5,
    "positionSizing": {
        "mode": "balance_percent",
        "value": 50
    }
}

print(">>> RUNNING OPTIMIZER WITH PAYLOAD")
print(json.dumps(payload, indent=2))

proc = subprocess.Popen(
    ["python", "optimizer.py"],
    stdin=subprocess.PIPE,
    stdout=subprocess.PIPE,
    stderr=subprocess.PIPE,
    text=True,
)

out, err = proc.communicate(json.dumps(payload))

print("\n===== STDERR =====")
print(err)

print("\n===== STDOUT =====")
print(out)
