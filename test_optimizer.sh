#!/bin/bash

echo "🧪 Starting Edge Case Tests..."
echo ""

# Test 1: Yetersiz veri (sadece 30 gün)
echo "📊 Test 1: Insufficient data (30 days)..."
echo '{
  "coins": ["XRPUSDT"],
  "interval": "1h",
  "startDate": "2025-11-01",
  "endDate": "2025-12-01",
  "nTrials": 10,
  "initialBalance": 10000,
  "positionType": "BOTH",
  "stopLoss": 2,
  "takeProfit": 5,
  "indicators": {
    "rsi": {"enabled": true, "period": 14, "oversold": 30, "overbought": 70}
  }
}' | python engine/optimizer/optimizer.py

echo ""
echo "---"
echo ""

# Test 2: Sadece 1 indikatör
echo "📊 Test 2: Only RSI indicator..."
echo '{
  "coins": ["BTCUSDT"],
  "interval": "1h",
  "startDate": "2024-12-01",
  "endDate": "2025-12-05",
  "nTrials": 20,
  "initialBalance": 10000,
  "positionType": "BOTH",
  "stopLoss": 2,
  "takeProfit": 5,
  "indicators": {
    "rsi": {"enabled": true, "period": 14, "oversold": 30, "overbought": 70}
  }
}' | python engine/optimizer/optimizer.py

echo ""
echo "---"
echo ""

# Test 3: Çok sıkı parametreler (hiç trade açmayabilir)
echo "📊 Test 3: Very strict parameters..."
echo '{
  "coins": ["ETHUSDT"],
  "interval": "1h",
  "startDate": "2024-12-01",
  "endDate": "2025-12-05",
  "nTrials": 20,
  "initialBalance": 10000,
  "positionType": "BOTH",
  "stopLoss": 0.5,
  "takeProfit": 20,
  "indicators": {
    "rsi": {"enabled": true, "period": 14, "oversold": 10, "overbought": 90},
    "bb": {"enabled": true, "period": 20, "std": 2}
  }
}' | python engine/optimizer/optimizer.py

echo ""
echo "---"
echo ""

# Test 4: Yüksek leverage + trailing stop
echo "📊 Test 4: High leverage + trailing stop..."
echo '{
  "coins": ["SOLUSDT"],
  "interval": "1h",
  "startDate": "2024-12-01",
  "endDate": "2025-12-05",
  "nTrials": 20,
  "initialBalance": 10000,
  "positionType": "BOTH",
  "leverage": 10,
  "trailingStop": true,
  "trailingPercent": 1,
  "stopLoss": 2,
  "takeProfit": 5,
  "indicators": {
    "rsi": {"enabled": true, "period": 14, "oversold": 30, "overbought": 70},
    "atr": {"enabled": true, "period": 14}
  }
}' | python engine/optimizer/optimizer.py

echo ""
echo "---"
echo ""

# Test 5: Birden fazla coin
echo "📊 Test 5: Multiple coins..."
echo '{
  "coins": ["BTCUSDT", "ETHUSDT", "XRPUSDT"],
  "interval": "1h",
  "startDate": "2024-12-01",
  "endDate": "2025-12-05",
  "nTrials": 30,
  "initialBalance": 10000,
  "positionType": "BOTH",
  "stopLoss": 2,
  "takeProfit": 5,
  "indicators": {
    "rsi": {"enabled": true, "period": 14, "oversold": 30, "overbought": 70},
    "bb": {"enabled": true, "period": 20, "std": 2}
  }
}' | python engine/optimizer/optimizer.py

echo ""
echo "🎉 All tests completed!"
