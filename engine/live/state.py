import json
import os

STATE_PATH = "engine/live/state.json"

DEFAULT_STATE = {
    "in_position": False,
    "side": None,            # LONG / SHORT
    "entry_price": None,
    "entry_ts": None,
    "pnl": 0.0
}

def load_state():
    if not os.path.exists(STATE_PATH):
        return DEFAULT_STATE.copy()
    with open(STATE_PATH, "r") as f:
        return json.load(f)

def save_state(state):
    with open(STATE_PATH, "w") as f:
        json.dump(state, f, indent=2)
