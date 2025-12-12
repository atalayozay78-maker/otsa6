"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectItem, SelectValue, SelectContent } from "@/components/ui/select";

export default function ParamsPanel() {
  const [mode, setMode] = useState("balanced");
  const [cpu, setCpu] = useState(6);
  const [iter, setIter] = useState(60);

  return (
    <div className="h-full bg-[#2A2E39] border border-[#3A3F4B] p-4 rounded-lg space-y-5 overflow-auto">
      <h2 className="text-lg font-semibold">⚙️ Optimizer Settings</h2>

      {/* Mode */}
      <div>
        <label className="text-sm text-slate-300">Mode</label>
        <Select value={mode} onValueChange={setMode}>
          <SelectTrigger className="bg-[#1E222D] border-[#3A3F4B]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-[#2A2E39] text-white">
            <SelectItem value="safe">SAFE</SelectItem>
            <SelectItem value="balanced">BALANCED</SelectItem>
            <SelectItem value="aggressive">AGGRESSIVE</SelectItem>
            <SelectItem value="beast">BEAST MODE</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Iterations */}
      <div>
        <label className="text-sm text-slate-300">Iterations</label>
        <Input
          type="number"
          className="bg-[#1E222D] border-[#3A3F4B]"
          value={iter}
          onChange={(e)=>setIter(Number(e.target.value))}
        />
      </div>

      {/* CPU */}
      <div>
        <label className="text-sm text-slate-300">CPU Workers</label>
        <Input
          type="number"
          className="bg-[#1E222D] border-[#3A3F4B]"
          value={cpu}
          onChange={(e)=>setCpu(Number(e.target.value))}
        />
      </div>

      <Button className="w-full bg-[#2962FF] hover:bg-[#0039CB]">
        🚀 Run Optimizer
      </Button>
    </div>
  );
}
