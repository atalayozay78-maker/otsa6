"use client";

import { useState } from "react";
import { BellIcon, SunIcon, MoonIcon } from "@heroicons/react/24/outline";

export default function Topbar() {
  const [dark, setDark] = useState(true);

  return (
    <div className="h-14 border-b border-gray-800 flex items-center justify-between px-6 bg-[#0d0d0d]">
      
      {/* Sol */}
      <div className="font-semibold text-lg">UltraFastTrader</div>

      {/* Sağ */}
      <div className="flex items-center gap-5">
        
        {/* Bildirim */}
        <button className="hover:text-yellow-400">
          <BellIcon className="w-6 h-6" />
        </button>

        {/* Tema Toggle */}
        <button onClick={() => setDark(!dark)}>
          {dark ? (
            <SunIcon className="w-6 h-6 hover:text-yellow-400" />
          ) : (
            <MoonIcon className="w-6 h-6 hover:text-yellow-400" />
          )}
        </button>

        {/* Avatar */}
        <div className="w-8 h-8 rounded-full bg-yellow-500 text-black flex items-center justify-center font-bold">
          K
        </div>
      </div>

    </div>
  );
}
