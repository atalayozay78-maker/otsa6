"use client";

import { useState } from "react";

export default function TradeTable({ trades }) {
  const [sortKey, setSortKey] = useState("entryTime");
  const [sortDir, setSortDir] = useState("asc");

  function sortData(data) {
    return [...data].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];

      if (sortDir === "asc") return valA > valB ? 1 : -1;
      else return valA < valB ? 1 : -1;
    });
  }

  function handleSort(key) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const sortedTrades = sortData(trades);

  return (
    <div className="mt-6">
      <h2 className="text-lg font-bold mb-2 text-gray-200">
        Trade Summary
      </h2>

      <div className="overflow-auto border border-gray-700 rounded-lg">
        <table className="w-full text-sm text-gray-300">
          <thead className="bg-[#1a1f24]">
            <tr>
              {[
                "side", "entryPrice", "exitPrice", "pnl", "rr",
                "dcaCount", "gridCount", "mae", "mfe",
                "entryTime", "duration"
              ].map((col) => (
                <th
                  key={col}
                  onClick={() => handleSort(col)}
                  className="px-4 py-2 cursor-pointer hover:bg-[#23292f]"
                >
                  {col.toUpperCase()}
                  {sortKey === col ? (sortDir === "asc" ? " ▲" : " ▼") : ""}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {sortedTrades.map((t, i) => (
              <tr
                key={i}
                className={`border-t border-gray-800 ${
                  t.pnl > 0
                    ? "bg-green-800/10 hover:bg-green-800/20"
                    : "bg-red-800/10 hover:bg-red-800/20"
                }`}
              >
                <td className="px-4 py-2">{t.side}</td>
                <td className="px-4 py-2">{t.entryPrice.toFixed(2)}</td>
                <td className="px-4 py-2">{t.exitPrice.toFixed(2)}</td>

                <td
                  className={`px-4 py-2 font-bold ${
                    t.pnl >= 0 ? "text-green-400" : "text-red-400"
                  }`}
                >
                  {t.pnl.toFixed(2)} %
                </td>

                <td className="px-4 py-2">{t.rr.toFixed(2)}</td>
                <td className="px-4 py-2">{t.dcaCount}</td>
                <td className="px-4 py-2">{t.gridCount}</td>
                <td className="px-4 py-2">{t.mae.toFixed(2)}%</td>
                <td className="px-4 py-2">{t.mfe.toFixed(2)}%</td>

                <td className="px-4 py-2">{t.entryTime}</td>

                <td className="px-4 py-2">
                  {Math.round(t.duration / 60)} min
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
