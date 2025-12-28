def open_position(signal):
    print(f"🧾 [EXECUTION] open_position called with signal={signal}")
    # Şimdilik fake order
    return {
        "symbol": "BTCUSDT",
        "side": signal,
        "price": None,
        "status": "OPEN"
    }
