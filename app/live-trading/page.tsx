'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Play, Square, TrendingUp, TrendingDown, DollarSign, Activity } from 'lucide-react';

interface Position {
  coin: string;
  side: 'LONG' | 'SHORT';
  entryPrice: number;
  currentPrice: number;
  quantity: number;
  pnl: number;
  pnlPercent: number;
  timestamp: string;
}

interface Trade {
  id: string;
  coin: string;
  side: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  timestamp: string;
  status: 'success' | 'failed';
}

export default function LiveTradingPage() {
  const [isRunning, setIsRunning] = useState(false);
  const [selectedStrategy, setSelectedStrategy] = useState<any>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [totalPnL, setTotalPnL] = useState(0);
  const [balance, setBalance] = useState(1000);
  const [openPositions, setOpenPositions] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);

  // Strategies sayfasından gelen stratejiyi yükle
  useEffect(() => {
    const savedStrategy = localStorage.getItem('selected_live_strategy');
    if (savedStrategy) {
      try {
        const strategy = JSON.parse(savedStrategy);
        setSelectedStrategy(strategy);
        addLog(`✅ Strateji yüklendi: ${strategy.coin} - ROI: ${strategy.roi}%`);
        // Kullanıldıktan sonra temizle
        localStorage.removeItem('selected_live_strategy');
      } catch (e) {
        console.error('Strateji yüklenemedi:', e);
      }
    }

    // Bot çalışıyor mu kontrol et
    fetch('/api/live-trade/status')
      .then(res => res.json())
      .then(status => {
        if (status.running) {
          setIsRunning(true);
          setBalance(status.balance || 0);
          setOpenPositions(status.positions || 0);
          addLog('✅ Bot zaten çalışıyor!');
        }
      })
      .catch(err => console.error('Status check error:', err));
  }, []);


  // Status polling - Her 5 saniyede bir bakiye ve pozisyon sayısını güncelle
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/live-trade/status');
        const status = await res.json();

        if (status.balance !== undefined) {
          setBalance(status.balance);
        }
        if (status.positions !== undefined) {
          setOpenPositions(status.positions);
        }
      } catch (err) {
        console.error('Status error:', err);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [isRunning]);
  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString('tr-TR');
    setLogs(prev => [`[${timestamp}] ${message}`, ...prev].slice(0, 100));
  };

  const startTrading = async () => {
    if (!selectedStrategy) {
      addLog('❌ Lütfen bir strateji seçin!');
      return;
    }

    setIsRunning(true);
    addLog('🚀 Live trading başlatıldı!');
    addLog(`📊 Strateji: ${selectedStrategy.coin} - ROI: ${selectedStrategy.roi}%`);

    try {
      const response = await fetch('/api/live-trade/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategy: selectedStrategy })
      });

      const data = await response.json();
      if (data.success) {
        addLog('✅ Bot başarıyla başlatıldı!');
      }
    } catch (error) {
      addLog('❌ Hata: ' + error);
      setIsRunning(false);
    }
  };

  const stopTrading = async () => {
    setIsRunning(false);
    addLog('⏹️ Live trading durduruldu!');

    try {
      await fetch('/api/live-trade/stop', { method: 'POST' });
    } catch (error) {
      addLog('❌ Durdurma hatası: ' + error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">🤖 Live Trading</h1>
            <p className="text-gray-400">Gerçek zamanlı otomatik trading</p>
          </div>
          <div className="flex items-center gap-4">
            <Badge variant={isRunning ? "default" : "secondary"} className="text-lg px-4 py-2">
              {isRunning ? '🟢 ÇALIŞIYOR' : '🔴 DURDURULDU'}
            </Badge>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Toplam P&L</p>
                  <p className={`text-2xl font-bold ${totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    ${totalPnL.toFixed(2)}
                  </p>
                </div>
                <DollarSign className={totalPnL >= 0 ? 'text-green-400' : 'text-red-400'} size={32} />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Bakiye</p>
                  <p className="text-2xl font-bold text-white">${balance.toFixed(2)}</p>
                </div>
                <Activity className="text-blue-400" size={32} />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Açık Pozisyonlar</p>
                  <p className="text-2xl font-bold text-white">{positions.length}</p>
                </div>
                <TrendingUp className="text-purple-400" size={32} />
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">Toplam İşlem</p>
                  <p className="text-2xl font-bold text-white">{trades.length}</p>
                </div>
                <TrendingDown className="text-orange-400" size={32} />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Strategy Selection */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">📊 Strateji Seçimi</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="text-gray-400 text-sm">
                Advantage Optimizer'dan en iyi stratejiyi seçin
              </div>
              
              <Button 
                onClick={() => window.location.href = '/strategies'}
                variant="outline"
                className="w-full"
              >
                📊 Strategies'e Git
              </Button>

              {selectedStrategy && (
                <div className="p-4 bg-gray-700/50 rounded-lg space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Coin:</span>
                    <span className="text-white font-bold">{selectedStrategy.coin}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">ROI:</span>
                    <span className="text-green-400 font-bold">{selectedStrategy.roi}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Win Rate:</span>
                    <span className="text-blue-400 font-bold">{selectedStrategy.winRate}%</span>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  onClick={startTrading}
                  disabled={isRunning || !selectedStrategy}
                  className="flex-1 bg-green-600 hover:bg-green-700"
                >
                  <Play className="mr-2" size={16} />
                  Başlat
                </Button>
                <Button
                  onClick={stopTrading}
                  disabled={!isRunning}
                  variant="destructive"
                  className="flex-1"
                >
                  <Square className="mr-2" size={16} />
                  Durdur
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Positions */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">📈 Açık Pozisyonlar</CardTitle>
            </CardHeader>
            <CardContent>
              {positions.length === 0 ? (
                <div className="text-center text-gray-400 py-8">
                  Henüz açık pozisyon yok
                </div>
              ) : (
                <div className="space-y-2">
                  {positions.map((pos, idx) => (
                    <div key={idx} className="p-3 bg-gray-700/50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <div>
                          <span className="text-white font-bold">{pos.coin}</span>
                          <Badge className="ml-2" variant={pos.side === 'LONG' ? 'default' : 'destructive'}>
                            {pos.side}
                          </Badge>
                        </div>
                        <div className="text-right">
                          <div className={`font-bold ${pos.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                            ${pos.pnl.toFixed(2)} ({pos.pnlPercent.toFixed(2)}%)
                          </div>
                          <div className="text-gray-400 text-sm">
                            Entry: ${pos.entryPrice.toFixed(4)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Trades & Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Trades */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">💰 Son İşlemler</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {trades.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">
                    Henüz işlem yapılmadı
                  </div>
                ) : (
                  trades.map((trade) => (
                    <div key={trade.id} className="p-3 bg-gray-700/50 rounded-lg flex justify-between items-center">
                      <div>
                        <span className="text-white font-bold">{trade.coin}</span>
                        <Badge className="ml-2" variant={trade.side === 'BUY' ? 'default' : 'destructive'}>
                          {trade.side}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <div className="text-white">${trade.price.toFixed(4)}</div>
                        <div className="text-gray-400 text-sm">{trade.timestamp}</div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          {/* Logs */}
          <Card className="bg-gray-800/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">📝 Loglar</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-black/50 rounded-lg p-4 font-mono text-sm max-h-96 overflow-y-auto">
                {logs.length === 0 ? (
                  <div className="text-gray-500">Henüz log yok...</div>
                ) : (
                  logs.map((log, idx) => (
                    <div key={idx} className="text-gray-300 mb-1">
                      {log}
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
