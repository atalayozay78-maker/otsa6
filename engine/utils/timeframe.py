# engine/utils/timeframe.py

def resolve_higher_timeframe(timeframe: str, user_htf: str | None = None) -> str:
    """
    Kullanıcı HTF verdiyse onu kullanır
    Yoksa timeframe'e göre otomatik seçer
    """

    if user_htf:
        return user_htf

    tf_map = {
        "5m": "15m",
        "15m": "1h",
        "30m": "2h",
        "1h": "4h",
        "2h": "8h",
        "4h": "1d",
        "1d": "1w"
    }

    if timeframe not in tf_map:
        raise ValueError(f"HTF map yok: {timeframe}")

    return tf_map[timeframe]
