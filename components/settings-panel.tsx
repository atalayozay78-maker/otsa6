"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SettingsPage() {
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [backendUrl, setBackendUrl] = useState("http://localhost:8000");
  const [lang, setLang] = useState("tr");
  const [loading, setLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  const [backendTestLoading, setBackendTestLoading] = useState(false);
  const [testnet, setTestnet] = useState(true);

  // ----------------------------
  // Load Saved Keys from API
  // ----------------------------
  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.apiKey) setApiKey(data.apiKey);
        if (data.apiSecret) setApiSecret(data.apiSecret);
        if (data.testnet !== undefined) setTestnet(data.testnet);
      })
      .catch(err => console.error('Settings load error:', err));

    const savedBackendUrl = localStorage.getItem("uft_backend_url") || "http://localhost:8000";
    const savedLang = localStorage.getItem("uft_lang") || "tr";
    setBackendUrl(savedBackendUrl);
    setLang(savedLang);
  }, []);
  // ----------------------------
  // Save Keys
  // ----------------------------
  async function handleSaveKeys() {
    if (!apiKey || !apiSecret) {
      toast.error("Lütfen API Key ve Secret girin");
      return;
    }

    if (!backendUrl) {
      toast.error("Lütfen Backend URL girin");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, apiSecret, testnet }),
      });

      const data = await res.json();

      if (data.success) {
        // also save locally
        localStorage.setItem("uft_api_key", apiKey);
        localStorage.setItem("uft_api_secret", apiSecret);
        localStorage.setItem("uft_backend_url", backendUrl);
        localStorage.setItem("uft_lang", lang);

        toast.success("Ayarlar başarıyla kaydedildi!");
      } else {
        toast.error("Kayıt yapılamadı: " + (data.error || "Bilinmeyen hata"));
      }
    } catch (err) {
      toast.error("Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  // ----------------------------
  // Test API Connection
  // ----------------------------
  async function testApiConnection() {
    if (!apiKey || !apiSecret) {
      toast.error("Lütfen API Key ve Secret girin");
      return;
    }

    setTestLoading(true);

    try {
      const res = await fetch("/api/binance/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, apiSecret, testnet }),
      });

      const data = await res.json();

      if (data.success) {
        toast.success("Binance bağlantısı başarılı!");
      } else {
        toast.error("Bağlantı hatası: " + (data.error || "Bilinmeyen hata"));
      }
    } catch (err) {
      toast.error("Bağlantı sırasında bir hata oluştu.");
    } finally {
      setTestLoading(false);
    }
  }

  // ----------------------------
  // Test Backend Connection
  // ----------------------------
  async function testBackendConnection() {
    if (!backendUrl) {
      toast.error("Lütfen Backend URL girin");
      return;
    }

    setBackendTestLoading(true);

    try {
      const res = await fetch(`${backendUrl}/`, {
        method: "GET",
      });

      const data = await res.json();

      if (data.status) {
        toast.success("Backend bağlantısı başarılı! ✅");
      } else {
        toast.error("Backend yanıt vermiyor");
      }
    } catch (err) {
      toast.error("Backend'e bağlanılamadı. URL'yi kontrol edin.");
    } finally {
      setBackendTestLoading(false);
    }
  }

  // ----------------------------
  // UI Render
  // ----------------------------
  return (
    <div className="p-8 max-w-2xl mx-auto text-white">
      <h1 className="text-3xl font-bold mb-6">Ayarlar</h1>

      {/* Uyarı */}
      <div className="bg-yellow-600/20 border border-yellow-500/50 text-yellow-300 p-4 rounded mb-6">
        <strong>Dikkat:</strong> Bot sadece REAL MODE ile çalışacaktır.
        API Key'in gerçek hesap olmalıdır.
      </div>

      {/* Backend API Panel */}
      <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 mb-6">
        <h2 className="text-xl font-semibold mb-4">🔧 Backend API Ayarları</h2>

        <div className="space-y-4">
          <div>
            <Label className="text-sm mb-1 block">Backend URL</Label>
            <Input
              type="text"
              value={backendUrl}
              onChange={(e) => setBackendUrl(e.target.value)}
              placeholder="http://localhost:8000"
              className="bg-slate-900 border-slate-700"
            />
            <p className="text-xs text-slate-400 mt-1">
              Optimizer ve Backtest için Python backend URL'si
            </p>
          </div>

          {/* Test Backend Button */}
          <Button
            onClick={testBackendConnection}
            disabled={backendTestLoading}
            className="bg-green-600 hover:bg-green-700"
          >
            {backendTestLoading ? "Test ediliyor..." : "Backend Bağlantısını Test Et"}
          </Button>
        </div>
      </div>

      {/* Binance API Panel */}
      <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 mb-6">
        <h2 className="text-xl font-semibold mb-4">🔑 Binance API Ayarları</h2>

        <div className="space-y-4">
          <div>
            <Label className="text-sm mb-1 block">API Key</Label>
            <Input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Binance API Key"
              className="bg-slate-900 border-slate-700"
            />
          </div>


          <div>
            <Label className="text-sm mb-1 block">API Secret</Label>
            <Input
              type="password"
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              placeholder="Binance Secret"
              className="bg-slate-900 border-slate-700"
            />
          </div>

          {/* Testnet Checkbox */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="testnet"
              checked={testnet}
              onChange={(e) => setTestnet(e.target.checked)}
              className="w-4 h-4"
            />
            <Label htmlFor="testnet" className="text-sm cursor-pointer">
              Testnet kullan (Gerçek para kullanılmaz)
            </Label>
          </div>

          {/* Test Button */}
          <Button
            onClick={testApiConnection}
            disabled={testLoading}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {testLoading ? "Bağlantı test ediliyor..." : "API Bağlantısını Test Et"}
          </Button>
        </div>
      </div>

      {/* Dil Ayarı */}
      <div className="bg-slate-800 p-6 rounded-lg border border-slate-700 mb-6">
        <h2 className="text-xl font-semibold mb-4">🌍 Dil Ayarı</h2>

        <select
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          className="w-full p-2 bg-slate-900 border border-slate-700 rounded"
        >
          <option value="tr">Türkçe</option>
          <option value="en">English</option>
        </select>
      </div>

      {/* Save Button */}
      <Button
        onClick={handleSaveKeys}
        disabled={loading}
        className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-3"
      >
        {loading ? "Kaydediliyor..." : "Ayarları Kaydet"}
      </Button>
    </div>
  );
}
