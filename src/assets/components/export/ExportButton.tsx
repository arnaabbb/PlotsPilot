import React from "react";
import { Download } from "lucide-react";

interface Props {
  onExportPNG: () => void;
  onExportPDF: () => void;
}

export const ExportButton: React.FC<Props> = ({ onExportPNG, onExportPDF }) => {
  return (
    <div className="flex items-center gap-2">
      <button
        onClick={onExportPNG}
        className="flex items-center gap-1.5 text-xs font-semibold bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-3 py-1.5 rounded-lg transition shadow-2xs cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" /> PNG
      </button>
      <button
        onClick={onExportPDF}
        className="flex items-center gap-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition shadow-2xs cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" /> PDF Report
      </button>
    </div>
  );
};