'use client';

import { useEffect, useState } from "react";

export default function ApiStatus() {
  const [status, setStatus] = useState<"ok" | "error" | "loading">("loading");

  useEffect(() => {
    async function check() {
      try {
        const res = await fetch("/api/binance/test-connection", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ apiKey: "", apiSecret: "" }), // sadece ping
        });

        const data = await res.json();
        if (data.ok) setStatus("ok");
        else setStatus("error");
      } catch {
        setStatus("error");
      }
    }
    check();
  }, []);

  return (
    <div className="text-sm font-medium">
      {status === "loading" && (
        <span className="text-yellow-400">• Checking...</span>
      )}
      {status === "ok" && (
        <span className="text-green-400">• API Connected</span>
      )}
      {status === "error" && (
        <span className="text-red-400">• API Disconnected</span>
      )}
    </div>
  );
}
