'use client';

import { useState, useEffect } from 'react';

// UI Components (Shadcn)
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';

// Toast system
import { toast } from 'sonner';

// Icons
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

interface ApiKeyModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function ApiKeyModal({ open, onClose, onSaved }: ApiKeyModalProps) {
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setSecretKey] = useState('');
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [testResult, setTestResult] = useState<'success' | 'error' | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  // ==========================================
  // ✔️ Modal açıldığında kayıtlı anahtarları yükle
  // ==========================================
  useEffect(() => {
    if (open) {
      loadSavedKeys();
      setTestResult(null);
    }
  }, [open]);

  async function loadSavedKeys() {
    try {
      setLoadingKeys(true);

      const res = await fetch("/api/binance/save-keys");
      const data = await res.json();

      if (data.ok && data.apiKey && data.apiSecret) {
        setApiKey(data.apiKey);
        setSecretKey(data.apiSecret);
      }
    } catch (err) {
      console.error("Load error:", err);
    } finally {
      setLoadingKeys(false);
    }
  }

  // ==========================================
  // ✔️ API Test
  // ==========================================
  async function testApiConnection() {
    if (!apiKey || !apiSecret) {
      toast.error("Lütfen API Key ve Secret girin");
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const res = await fetch("/api/binance/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, apiSecret }),
      });

      const data = await res.json();

      if (data.ok) {
        setTestResult("success");
        toast.success("Binance bağlantısı başarılı!");
      } else {
        setTestResult("error");
        toast.error("Bağlantı hatası: " + (data.error || "Bilinmeyen hata"));
      }
    } catch (err) {
      toast.error("Sunucu hatası");
      setTestResult("error");
    }

    setTesting(false);
  }

  // ==========================================
  // ✔️ SAVE BUTTON
  // ==========================================
  async function handleSaveKeys() {
    if (!apiKey || !apiSecret) {
      toast.error("Lütfen API Key ve Secret girin");
      return;
    }

    setSaving(true);

    try {
      const res = await fetch("/api/binance/save-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, apiSecret }),
      });

      const data = await res.json();

      if (data.ok) {
        toast.success("API Key ve Secret kaydedildi!");
        onSaved();
        onClose();
      } else {
        toast.error("Kayıt başarısız: " + (data.error || "Bilinmeyen hata"));
      }
    } catch (err) {
      toast.error("Sunucu hatası");
    }

    setSaving(false);
  }

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] bg-slate-900 border-slate-800">
        <DialogHeader>
          <DialogTitle className="text-xl text-white">Binance API Bağlantısı</DialogTitle>
          <DialogDescription className="text-slate-400">
            Binance API Key ve Secret girerek bağlantı kurabilirsin.
          </DialogDescription>
        </DialogHeader>

        {/* LOADING EXISTING KEYS */}
        {loadingKeys ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-yellow-500" />
          </div>
        ) : (
          <>
            {/* API KEY */}
            <div className="space-y-2 mt-2">
              <Label className="text-white">API Key *</Label>
              <Input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            {/* API SECRET */}
            <div className="space-y-2 mt-4">
              <Label className="text-white">API Secret *</Label>
              <Input
                type="password"
                value={apiSecret}
                onChange={(e) => setSecretKey(e.target.value)}
                className="bg-slate-800 border-slate-700 text-white"
              />
            </div>

            {/* TEST RESULT */}
            {testResult && (
              <div
                className={`flex items-center gap-2 mt-3 p-3 rounded-lg ${
                  testResult === "success"
                    ? "bg-green-500/10 border border-green-500/40"
                    : "bg-red-500/10 border border-red-500/40"
                }`}
              >
                {testResult === "success" ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-400" />
                    <span className="text-green-400 text-sm">API bağlantısı başarılı!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-400" />
                    <span className="text-red-400 text-sm">API bağlantı hatası!</span>
                  </>
                )}
              </div>
            )}

            {/* TEST BUTTON */}
            <Button
              onClick={testApiConnection}
              disabled={testing}
              variant="outline"
              className="w-full mt-4 border-blue-500/40 text-blue-400"
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Test ediliyor...
                </>
              ) : (
                "🧪 Test Connection"
              )}
            </Button>

            {/* SAVE BUTTON */}
            <Button
              onClick={handleSaveKeys}
              disabled={saving}
              className="w-full mt-4 bg-yellow-500 hover:bg-yellow-600"
            >
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Kaydediliyor...
                </>
              ) : (
                "💾 Save Keys"
              )}
            </Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default ApiKeyModal;
