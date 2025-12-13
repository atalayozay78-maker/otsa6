'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Play, TrendingUp, TrendingDown, Calendar, Clock } from 'lucide-react';
import { toast } from 'sonner';

interface SavedStrategy {
  id: string;
  name?: string;
  coin: string;
  timeframe?: string;
  higherTimeframe?: string;
  startDate?: string;
  endDate?: string;
  roi: number;
  winRate: number;
  trades: number;
  maxDrawdown: number;
  sharpeRatio: number;
  longTrades?: number;
  shortTrades?: number;
  indicators: any;
  params: any;
  isRetest?: boolean;
  leverage?: number;
  positionType?: string;
  savedAt: string;
}

export default function StrategiesPage() {
  const [strategies, setStrategies] = useState<SavedStrategy[]>([]);
  const [selectedStrategy, setSelectedStrategy] = useState<SavedStrategy | null>(null);
  const [selectedCoin, setSelectedCoin] = useState<string>('ALL');
  const [retestStrategy, setRetestStrategy] = useState<SavedStrategy | null>(null);
  const [retestStartDate, setRetestStartDate] = useState<string>('');
  const [retestEndDate, setRetestEndDate] = useState<string>('');
  const [isRetesting, setIsRetesting] = useState(false);
  const [showRetestModal, setShowRetestModal] = useState(false);

  const openRetestModal = (strategy: SavedStrategy) => {
    setRetestStrategy(strategy);
    setRetestStartDate(strategy.startDate || '2024-12-01');
    setRetestEndDate(strategy.endDate || '2025-12-09');
    setShowRetestModal(true);
  };

  const flattenIndicators = (indicators: any) => {
    const flat: any = {};
    ["entry", "exit"].forEach(t => {
      if (indicators?.[t]) {
        Object.entries(indicators[t]).forEach(([k, v]: [string, any]) => {
          if (v?.enabled) flat[k] = true;
        });
      }
    });
    return flat;
  };
 const runRetest = async () => {
  if (!retestStrategy) return;

  setIsRetesting(true);
  toast.info('🔄 Retest başlatılıyor...');

  try {
    const positionSizeType =
      retestStrategy.params?.position_size_type ??
      retestStrategy.params?.positionSizeType ??
      "balanced";

    const fixedUsdt =
      retestStrategy.params?.fixed_usdt ??
      retestStrategy.params?.fixedUsdt ??
      1000;

    const balancedPercent =
      retestStrategy.params?.balanced_percent ??
      retestStrategy.params?.balancedPercent ??
      10; // optimizer’da kullandığın default %10

    const params = {
      ...retestStrategy.params,
      position_size_type: positionSizeType,
      fixed_usdt: fixedUsdt,
      balanced_percent: balancedPercent,
    };

    const body = {
      coins: [retestStrategy.coin],
      indicators: (() => {
        const flat: any = {};
        ["entry", "exit"].forEach(t => {
          if (retestStrategy.indicators?.[t]) {
            Object.entries(retestStrategy.indicators[t]).forEach(([k, v]) => {
              if (v?.enabled) flat[k] = true;
            });
          }
        });
        return flat;
      })(),
      params,
      startDate: retestStartDate,
      endDate: retestEndDate,
      timeframe: retestStrategy.timeframe,
      higherTimeframe: retestStrategy.higherTimeframe,
      positionType: (retestStrategy.positionType || "both").toLowerCase(),
      enabledIndicatorsCount: retestStrategy.enabledIndicatorsCount || (() => {
        const flat: any = {};
        ["entry", "exit"].forEach(t => {
          if (retestStrategy.indicators?.[t]) {
            Object.entries(retestStrategy.indicators[t]).forEach(([k, v]) => {
              if (v?.enabled) flat[k] = true;
            });
          }
        });
        return Object.keys(flat).length;
      })(),
      leverage: retestStrategy.params?.leverage || 1,
      nTrials: 1 // Retest: sadece backtest
    };

    console.log("📥 Retest request payload:", body);

    const response = await fetch('/api/retest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error("API request failed");
    }

    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let result = null;

    while (true) {
      const { done, value } = await reader!.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("data: ")) {
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === "result") {
              result = data.data;
              console.log("🎉 RESULT GELDI:", result);

              setTimeout(() => toast.success(`✅ Retest tamamlandı! ROI: ${result.return.toFixed(2)}%`), 100);

              const newStrategy = {
                isRetest: true,
                leverage: retestStrategy.params?.leverage || retestStrategy.leverage || 1,
                ...retestStrategy,
                id: Date.now().toString(),
                startDate: retestStartDate,
                endDate: retestEndDate,
                roi: result.return,
                winRate: result.winRate,
                trades: result.trades,
                maxDrawdown: result.maxDrawdown,
                sharpeRatio: result.sharpeRatio,
                longTrades: result.longTrades,
                shortTrades: result.shortTrades,
                enabledIndicatorsCount: (() => {
                  const flat: any = {};
                  ["entry", "exit"].forEach(t => {
                    if (retestStrategy.indicators?.[t]) {
                      Object.entries(retestStrategy.indicators[t]).forEach(([k, v]) => {
                        if (v?.enabled) flat[k] = true;
                      });
                    }
                  });
                  return Object.keys(flat).length;
                })()
              };
              const strategies = JSON.parse(localStorage.getItem("advantage_strategies") || "[]");
              strategies.push(newStrategy);
              localStorage.setItem("advantage_strategies", JSON.stringify(strategies));

              loadStrategies();
              setShowRetestModal(false);
              setIsRetesting(false);
            } else if (data.type === "log") {
              console.log(data.message);
            }
          } catch (e) {
            console.error("Parse error:", e);
          }
        }
      }
    }
  } catch (error) {
    console.error("Retest error:", error);
    toast.error("❌ Retest sırasında hata!");
  } finally {
    setIsRetesting(false);
  }
};


  useEffect(() => {
    loadStrategies();
  }, []);

  const loadStrategies = () => {
    const saved = localStorage.getItem('advantage_strategies');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // En yeni önce sırala
        const sorted = parsed.sort((a: SavedStrategy, b: SavedStrategy) => 
          new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
        );
        setStrategies(sorted);
      } catch (e) {
        console.error('Strategies yüklenemedi:', e);
      }
    }
  };

  const deleteStrategy = (id: string) => {
    const updated = strategies.filter(s => s.id !== id);
    setStrategies(updated);
    localStorage.setItem('advantage_strategies', JSON.stringify(updated));
    toast.success('✅ Strateji silindi!');
    if (selectedStrategy?.id === id) {
      setSelectedStrategy(null);
    }
  };

  const clearAll = () => {
    if (confirm('Tüm stratejileri silmek istediğinize emin misiniz?')) {
      setStrategies([]);
      setSelectedStrategy(null);
      localStorage.removeItem('advantage_strategies');
      toast.success('✅ Tüm stratejiler silindi!');
    }
  };

  const sendToLiveTrading = (strategy: SavedStrategy) => {
    localStorage.setItem('selected_live_strategy', JSON.stringify(strategy));
    toast.success('✅ Strateji Live Trading\'e gönderildi!');
    window.location.href = '/live-trading';
  };

  // Coin listesi
  const coins = ['ALL', ...Array.from(new Set(strategies.map(s => s.coin)))];

  // Filtrelenmiş stratejiler
  const filteredStrategies = selectedCoin === 'ALL' 
    ? strategies 
    : strategies.filter(s => s.coin === selectedCoin);

  // Coin'e göre gruplama
  const groupedByCoin = filteredStrategies.reduce((acc, strategy) => {
    if (!acc[strategy.coin]) acc[strategy.coin] = [];
    acc[strategy.coin].push(strategy);
    return acc;
  }, {} as Record<string, SavedStrategy[]>);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">💾 Kayıtlı Stratejiler</h1>
            <p className="text-gray-400">
              Advantage Optimizer'da optimizasyon çalıştırın, stratejiler otomatik kaydedilecek.
            </p>
          </div>
          {strategies.length > 0 && (
            <Button onClick={clearAll} variant="destructive">
              <Trash2 className="mr-2" size={16} />
              Tümünü Sil
            </Button>
          )}
        </div>

        {/* Coin Filter */}
        {strategies.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {coins.map(coin => (
              <Button
                key={coin}
                onClick={() => setSelectedCoin(coin)}
                variant={selectedCoin === coin ? 'default' : 'outline'}
                size="sm"
              >
                {coin} {coin !== 'ALL' && `(${strategies.filter(s => s.coin === coin).length})`}
              </Button>
            ))}
          </div>
        )}

        {strategies.length === 0 ? (
          <Card className="bg-gray-800/50 border-gray-700">
            <CardContent className="p-12 text-center">
              <div className="text-gray-400 space-y-4">
                <p className="text-xl">Henüz kayıtlı strateji yok.</p>
                <p className="text-sm">
                  Advantage Optimizer'da optimizasyon çalıştırın, stratejiler otomatik kaydedilecek.
                </p>
                <Button onClick={() => window.location.href = '/advanced-optimizer'}>
                  🔍 Optimizer'a Git
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Strategy List - Coin'e göre gruplu */}
            <div className="space-y-6">
              {Object.entries(groupedByCoin).map(([coin, coinStrategies]) => (
                <div key={coin} className="space-y-3">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    💰 {coin}
                    <Badge variant="secondary">{coinStrategies.length} strateji</Badge>
                  </h2>
                  
                  {coinStrategies.map((strategy) => (
                    <Card
                      key={strategy.id}
                      className={`cursor-pointer transition-all ${strategy.isRetest ? "border-2 border-green-500" : ""} ${
                        selectedStrategy?.id === strategy.id
                          ? 'bg-blue-600/20 border-blue-400'
                          : 'bg-gray-800/50 border-gray-700 hover:bg-gray-700/50'
                      }`}
                      onClick={() => setSelectedStrategy(strategy)}
                    >
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="text-lg font-bold text-white mb-1">
                              {strategy.name || `${strategy.coin} Strategy`}
                              {strategy.isRetest && (
                                <Badge className="bg-green-500 text-white ml-2">🔄 Retest</Badge>
                              )}
                            </h3>
                            <div className="flex gap-3 text-xs text-gray-400">
                              {strategy.timeframe && (
                                <span className="flex items-center gap-1">
                                  <Clock size={12} />
                                  {strategy.timeframe}
                                </span>
                              )}
                              {strategy.higherTimeframe && (
                                <span className="flex items-center gap-1 text-purple-400">
                                  📊 HTF: {strategy.higherTimeframe}
                                </span>
                              )}
                              <span className="flex items-center gap-1">
                                <Calendar size={12} />
                                {new Date(strategy.savedAt).toLocaleDateString('tr-TR')}
                              </span>
                            </div>
                            {strategy.startDate && strategy.endDate && (
                              <p className="text-xs text-gray-500 mt-1">
                                📅 {strategy.startDate} → {strategy.endDate}
                              </p>
                            )}
                          </div>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteStrategy(strategy.id);
                            }}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>

                        <div className="grid grid-cols-4 gap-2 text-sm mb-3">
                          <div className="bg-gray-700/50 rounded p-2">
                            <p className="text-gray-400 text-xs">ROI</p>
                            <p className="text-green-400 font-bold">{typeof strategy.roi === 'number' ? strategy.roi.toFixed(2) : '0.00'}%</p>
                          </div>
                          <div className="bg-gray-700/50 rounded p-2">
                            <p className="text-gray-400 text-xs">Win Rate</p>
                            <p className="text-blue-400 font-bold">{typeof strategy.winRate === 'number' ? strategy.winRate.toFixed(1) : '0.00'}%</p>
                          </div>
                          <div className="bg-gray-700/50 rounded p-2">
                            <p className="text-gray-400 text-xs">Trades</p>
                            <p className="text-purple-400 font-bold">{strategy.trades || 0}</p>
                          </div>
                          <div className="bg-gray-700/50 rounded p-2">
                            <p className="text-gray-400 text-xs">Sharpe</p>
                            <p className="text-orange-400 font-bold">{typeof strategy.sharpeRatio === 'number' ? strategy.sharpeRatio.toFixed(2) : '0.00'}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs mb-3">
                          <div className="bg-gray-700/30 rounded p-2 text-center">
                            <p className="text-gray-400">Drawdown</p>
                            <p className="text-red-400 font-bold">{typeof strategy.maxDrawdown === 'number' ? strategy.maxDrawdown.toFixed(2) : '0.00'}%</p>
                          </div>
                          {strategy.longTrades !== undefined && (
                            <div className="bg-gray-700/30 rounded p-2 text-center">
                              <p className="text-gray-400">Long</p>
                              <p className="text-green-400 font-bold flex items-center justify-center gap-1">
                                <TrendingUp size={12} />
                                {strategy.longTrades}
                              </p>
                            </div>
                          )}
                          {strategy.shortTrades !== undefined && (
                            <div className="bg-gray-700/30 rounded p-2 text-center">
                              <p className="text-gray-400">Short</p>
                              <p className="text-red-400 font-bold flex items-center justify-center gap-1">
                                <TrendingDown size={12} />
                                {strategy.shortTrades}
                              </p>
                            </div>
                          )}
                        </div>


                        <div className="grid grid-cols-2 gap-2">
                          <Button
                            variant="outline"
                            className="border-blue-500 text-blue-400 hover:bg-blue-600/20"
                            onClick={(e) => {
                              e.stopPropagation();
                              openRetestModal(strategy);
                            }}
                          >
                            🔄 Retest
                          </Button>
                          <Button
                            className="bg-green-600 hover:bg-green-700"
                            onClick={(e) => {
                              e.stopPropagation();
                              sendToLiveTrading(strategy);
                            }}
                          >
                            <Play className="mr-2" size={16} />
                            Live Trade
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ))}
            </div>

            {/* Strategy Details */}
            <div className="sticky top-6">
              {!selectedStrategy ? (
                <Card className="bg-gray-800/50 border-gray-700">
                  <CardContent className="p-12 text-center">
                    <p className="text-gray-400 text-xl">👈 Sol taraftan bir strateji seçin</p>
                    <p className="text-gray-500 text-sm mt-2">Detayları görebilirsiniz</p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* Strategy Info Card */}
                  <Card className="bg-gray-800/50 border-gray-700">
                    <CardHeader>
                      <CardTitle className="text-white">ℹ️ Strateji Bilgileri</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {selectedStrategy.higherTimeframe && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">📊 Higher Timeframe</span>
                          <span className="text-purple-400 font-bold">{selectedStrategy.higherTimeframe}</span>
                        </div>
                      )}
                      {selectedStrategy.leverage && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">⚡ Leverage</span>
                          <span className="text-yellow-400 font-bold">{selectedStrategy.leverage}x</span>
                        </div>
                      )}
                      {selectedStrategy.positionType && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">📈 Position Type</span>
                          <span className="text-cyan-400 font-bold">{selectedStrategy.positionType}</span>
                        </div>
                      )}
                      {selectedStrategy.params?.stop_loss && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">🛑 Stop Loss</span>
                          <span className="text-red-400 font-bold">{selectedStrategy.params.stop_loss}%</span>
                        </div>
                      )}
                      {selectedStrategy.params?.take_profit && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">🎯 Take Profit</span>
                          <span className="text-green-400 font-bold">{selectedStrategy.params.take_profit}%</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                  <Card className="bg-gray-800/50 border-gray-700">
                    <CardHeader>
                      <CardTitle className="text-white">📊 Performans Metrikleri</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                        <span className="text-gray-400">ROI</span>
                        <span className="text-green-400 font-bold text-lg">
                          {typeof selectedStrategy.roi === 'number' ? selectedStrategy.roi.toFixed(2) : '0.00'}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                        <span className="text-gray-400">Win Rate</span>
                        <span className="text-blue-400 font-bold text-lg">
                          {typeof selectedStrategy.winRate === 'number' ? selectedStrategy.winRate.toFixed(1) : '0.00'}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                        <span className="text-gray-400">Total Trades</span>
                        <span className="text-purple-400 font-bold text-lg">
                          {selectedStrategy.trades || 0}
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                        <span className="text-gray-400">Max Drawdown</span>
                        <span className="text-red-400 font-bold text-lg">
                          {typeof selectedStrategy.maxDrawdown === 'number' ? selectedStrategy.maxDrawdown.toFixed(2) : '0.00'}%
                        </span>
                      </div>
                      <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                        <span className="text-gray-400">Sharpe Ratio</span>
                        <span className="text-orange-400 font-bold text-lg">
                          {typeof selectedStrategy.sharpeRatio === 'number' ? selectedStrategy.sharpeRatio.toFixed(2) : '0.00'}
                        </span>
                      </div>
                      {selectedStrategy.longTrades !== undefined && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">Long Trades</span>
                          <span className="text-green-400 font-bold text-lg flex items-center gap-2">
                            <TrendingUp size={18} />
                            {selectedStrategy.longTrades}
                          </span>
                        </div>
                      )}
                      {selectedStrategy.shortTrades !== undefined && (
                        <div className="flex justify-between items-center p-3 bg-gray-700/50 rounded">
                          <span className="text-gray-400">Short Trades</span>
                          <span className="text-red-400 font-bold text-lg flex items-center gap-2">
                            <TrendingDown size={18} />
                            {selectedStrategy.shortTrades}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="bg-gray-800/50 border-gray-700">
                    <CardHeader>
                      <CardTitle className="text-white">🎯 İndikatörler</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {selectedStrategy.indicators && Object.entries(selectedStrategy.indicators).map(([key, value]: [string, any]) => (
                          <div key={key} className="flex justify-between items-center p-2 bg-gray-700/50 rounded">
                            <span className="text-gray-400 text-sm">{key}</span>
                            <Badge variant={value?.enabled ? 'default' : 'secondary'}>
                              {value?.enabled ? '✓ Aktif' : '✗ Pasif'}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  <Card className="bg-gray-800/50 border-gray-700">
                    <CardHeader>
                      <CardTitle className="text-white">⚙️ Parametreler</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 gap-2 max-h-96 overflow-y-auto">
                        {selectedStrategy.params && Object.entries(selectedStrategy.params).map(([key, value]) => (
                          <div key={key} className="p-2 bg-gray-700/50 rounded text-sm">
                            <span className="text-gray-400">{key}:</span>{' '}
                            <span className="text-white font-mono">{String(value)}</span>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

      {/* Retest Modal */}
      {showRetestModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 border border-gray-700 rounded-lg p-6 max-w-md w-full mx-4">
            <h2 className="text-2xl font-bold text-white mb-4">
              🔄 Retest: {retestStrategy?.coin}
            </h2>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-2">Başlangıç Tarihi</label>
                <input
                  type="date"
                  value={retestStartDate}
                  onChange={(e) => setRetestStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              </div>
              
              <div>
                <label className="block text-sm text-gray-400 mb-2">Bitiş Tarihi</label>
                <input
                  type="date"
                  value={retestEndDate}
                  onChange={(e) => setRetestEndDate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded text-white"
                />
              </div>

              <div className="bg-gray-700/50 rounded p-3 text-sm text-gray-400">
                <p>⚠️ Retest 1 iterasyon ile çalışacak (sadece backtest)</p>
                <p className="mt-1">Yeni tarih aralığında strateji test edilecek</p>
              </div>
              
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowRetestModal(false)}
                  disabled={isRetesting}
                >
                  İptal
                </Button>
                <Button
                  className="flex-1 bg-blue-600 hover:bg-blue-700"
                  onClick={runRetest}
                  disabled={isRetesting}
                >
                  {isRetesting ? '⏳ Test ediliyor...' : '🚀 Başlat'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
