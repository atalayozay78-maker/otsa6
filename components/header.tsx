'use client';

import { useState, useEffect } from 'react';
import { Wallet, Settings, TrendingUp } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { ApiKeyModal } from './api-key-modal';

interface HeaderProps {
  onOpenSettings: () => void;
}

export function Header({ onOpenSettings }: HeaderProps) {
  const [openModal, setOpenModal] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between px-4 py-3 bg-slate-900 border-b border-slate-800">

        {/* LEFT */}
        <div className="flex items-center gap-3">
          <TrendingUp className="w-6 h-6 text-yellow-400" />
          <span className="text-xl font-semibold text-white">UltraFast Trader</span>
        </div>

        {/* RIGHT BUTTONS */}
        <div className="flex items-center gap-3">
          
          {/* API KEY BUTTON */}
          <Button
            variant="outline"
            className="border-blue-500/40 text-blue-400"
            onClick={() => setOpenModal(true)}
          >
            <Wallet className="w-4 h-4 mr-2" />
            API Keys
          </Button>

          {/* SETTINGS BUTTON */}
          <Button
            variant="outline"
            className="border-slate-600 text-slate-300"
            onClick={onOpenSettings}
          >
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>

        </div>
      </div>

      <ApiKeyModal
        open={openModal}
        onClose={() => setOpenModal(false)}
        onSaved={() => {}}
      />
    </>
  );
}

export default Header;
