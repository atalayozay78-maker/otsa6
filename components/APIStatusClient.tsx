"use client";

import { useEffect, useState } from "react";

export default function APIStatusClient() {
  const [connected, setConnected] = useState<boolean>(false);

  useEffect(() => {
    // Backend bağlantısını kontrol et
    async function checkBackendConnection() {
      try {
        const backendUrl = localStorage.getItem("uft_backend_url") || "http://localhost:8000";
        
        const res = await fetch(`${backendUrl}/`, {
          method: "GET",
          mode: "cors", // ✅ CORS mode ekle
          credentials: "omit", // ✅ Credentials gönderme
          headers: {
            "Accept": "application/json",
          },
        });

        const data = await res.json();

        if (data.status) {
          setConnected(true);
          localStorage.setItem("api_connected", "true");
        } else {
          setConnected(false);
          localStorage.setItem("api_connected", "false");
        }
      } catch (err) {
        console.error("Backend connection error:", err);
        setConnected(false);
        localStorage.setItem("api_connected", "false");
      }
    }

    // İlk kontrol
    checkBackendConnection();

    // Her 10 saniyede bir kontrol et
    const interval = setInterval(checkBackendConnection, 10000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div
      className="
        fixed 
        top-4 
        right-4 
        z-[1000]
        px-3 
        py-2 
        rounded-lg 
        bg-[#161b22] 
        border 
        border-[#30363d] 
        flex 
        items-center 
        gap-2 
        shadow-lg
      "
    >
      <span
        className={`
          h-3 w-3 rounded-full 
          ${connected ? "bg-green-400" : "bg-red-400"}
        `}
      ></span>

      <span className="text-sm font-semibold">
        {connected ? "API Connected" : "API Disconnected"}
      </span>
    </div>
  );
}
