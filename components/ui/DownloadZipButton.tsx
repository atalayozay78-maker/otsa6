"use client";

export default function DownloadZipButton({ filePath }: { filePath: string }) {
  const downloadZip = async () => {
    if (!filePath) {
      alert("ZIP yolu yok – optimizer çalıştırılmadı!");
      return;
    }

    const url = `/api/backtest/strategy-package?file=${filePath}`;
    const res = await fetch(url);

    if (!res.ok) {
      alert("ZIP indirilemedi!");
      return;
    }

    const blob = await res.blob();
    const link = document.createElement("a");
    link.href = window.URL.createObjectURL(blob);
    link.download = "strategy_package.zip";
    link.click();
  };

  return (
    <button
      onClick={downloadZip}
      className="px-4 py-2 bg-[#0066ff] text-white font-semibold rounded-md shadow-sm hover:bg-[#0052cc] transition"
    >
      📦 Export Strategy Package (ZIP)
    </button>
  );
}
