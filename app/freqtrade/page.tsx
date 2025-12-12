'use client';

import { useState, useEffect } from 'react';
import FreqtradePanel from "../components/FreqtradePanel";

export default function FreqtradePage() {
  const [results, setResults] = useState<any[]>([]);
  const [config, setConfig] = useState<any>({});

  // localStorage'dan son optimizer sonuçlarını al
  useEffect(() => {
    const savedResults = localStorage.getItem('lastOptimizerResults');
    const savedConfig = localStorage.getItem('lastOptimizerConfig');
    
    if (savedResults) {
      setResults(JSON.parse(savedResults));
    }
    
    if (savedConfig) {
      const parsedConfig = JSON.parse(savedConfig);
      setConfig(parsedConfig);
      console.log('📦 Config loaded:', parsedConfig);
      console.log('📊 Entry Indicators:', parsedConfig.entryIndicators);
      console.log('📉 Exit Indicators:', parsedConfig.exitIndicators);
    }
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-3xl">🤖</span>
            </div>
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Freqtrade Integration</h1>
              <p className="text-gray-400">Export optimizer sonuçlarını Freqtrade strategy'ye çevir</p>
            </div>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid grid-cols-3 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-900/50 to-blue-800/30 border border-blue-700/50 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">📧</span>
              <h3 className="text-lg font-bold text-white">1. Export Strategy</h3>
            </div>
            <p className="text-gray-300 text-sm">
              Optimizer sonuçlarını Python strategy dosyasına çevir
            </p>
          </div>

          <div className="bg-gradient-to-br from-green-900/50 to-green-800/30 border border-green-700/50 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">📊</span>
              <h3 className="text-lg font-bold text-white">2. Backtest</h3>
            </div>
            <p className="text-gray-300 text-sm">
              Freqtrade ile detaylı backtest çalıştır
            </p>
          </div>

          <div className="bg-gradient-to-br from-purple-900/50 to-purple-800/30 border border-purple-700/50 rounded-xl p-6">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-3xl">🚀</span>
              <h3 className="text-lg font-bold text-white">3. Live Trading</h3>
            </div>
            <p className="text-gray-300 text-sm">
              Canlı trading için hazır (yakında)
            </p>
          </div>
        </div>

        {/* Freqtrade Panel */}
        {results.length > 0 ? (
          <FreqtradePanel 
            results={results} 
            config={config}
            entryIndicators={config.entryIndicators}
            exitIndicators={config.exitIndicators}
          />
        ) : (
          <div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
            <div className="text-6xl mb-4">🔍</div>
            <h2 className="text-2xl font-bold text-white mb-3">
              Henüz Optimizer Sonucu Yok
            </h2>
            <p className="text-gray-400 mb-6">
              Önce Advanced Optimizer'da bir optimizasyon çalıştırın
            </p>
            <a
              href="/advanced-optimizer"
              className="inline-block px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 text-white rounded-lg font-medium transition-all"
            >
              🚀 Optimizer'a Git
            </a>
          </div>
        )}

        {/* Freqtrade Kurulum */}
        <div className="mt-8 bg-gray-800 rounded-xl p-6 border border-gray-700">
          <div className="flex items-center gap-3 mb-4">
            <span className="text-2xl">📚</span>
            <h2 className="text-xl font-bold text-white">Freqtrade Kurulum</h2>
          </div>

          <div className="space-y-4">
            <div>
              <p className="text-gray-300 mb-2">1. Freqtrade'i kur:</p>
              <pre className="bg-black/50 rounded p-3 text-sm text-green-400 overflow-x-auto">
                pip install freqtrade
              </pre>
            </div>

            <div>
              <p className="text-gray-300 mb-2">2. Klasör yapısı oluştur:</p>
              <pre className="bg-black/50 rounded p-3 text-sm text-green-400 overflow-x-auto">
                freqtrade create-userdir --userdir user_data
              </pre>
            </div>

            <div>
              <p className="text-gray-300 mb-2">3. Strategy dosyasını kopyala:</p>
              <pre className="bg-black/50 rounded p-3 text-sm text-green-400 overflow-x-auto">
                # Export Strategy butonuna tıklayın
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
