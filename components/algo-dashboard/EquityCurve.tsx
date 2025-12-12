"use client";

import { useEffect, useRef } from "react";

export default function HeatmapGrid({ gridLevels = [] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // --- SAFETY CHECK (en kritik satır) ---
    if (!gridLevels || gridLevels.length === 0) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#444";
      ctx.font = "14px sans-serif";
      ctx.fillText("No Grid Levels Found", 10, 20);
      return;
    }

    canvas.width = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    // Dinamik hücre boyutu
    const cellWidth = canvas.width / Math.max(gridLevels.length, 1);
    const cellHeight = canvas.height / 3; // 3 katman (profit / neutral / loss)

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Heatmap çizimi
    gridLevels.forEach((level, i) => {
      const x = i * cellWidth;

      let color = "#444";

      if (level.intensity >= 0.7) color = "#ff3d3d";      // yüksek risk
      else if (level.intensity >= 0.4) color = "#ffb03d"; // orta risk
      else color = "#3dff74";                             // düşük risk

      ctx.fillStyle = color;
      ctx.fillRect(x, 0, cellWidth, cellHeight);
    });
  }, [gridLevels]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-48 border border-gray-700 rounded-xl"
    />
  );
}
