"use client";

interface Props {
  filePath: string;
}

export default function DownloadZipButton({ filePath }: Props) {
  const download = () => {
    window.location.href = `/api/backtest/download/strategy-package?file=${filePath}`;
  };

  return (
    <button
      onClick={download}
      className="px-4 py-2 bg-green-600 hover:bg-green-700 rounded-lg"
    >
      📦 Download Strategy Package (ZIP)
    </button>
  );
}

