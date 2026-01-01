from datetime import datetime, timedelta

def floor_time_to_tf(dt, timeframe_min):
    discard = timedelta(
        minutes=dt.minute % timeframe_min,
        seconds=dt.second,
        microseconds=dt.microsecond
    )
    return dt - discard

def current_candle_close(timeframe_min):
    now = datetime.utcnow()
    open_time = floor_time_to_tf(now, timeframe_min)
    close_time = open_time + timedelta(minutes=timeframe_min)
    return close_time.strftime("%Y-%m-%d %H:%M")
