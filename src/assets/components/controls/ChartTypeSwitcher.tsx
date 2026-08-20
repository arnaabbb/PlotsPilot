import React from "react";
import { BarChart3, LineChart as LineIcon, PieChart as PieIcon, ScatterChart as ScatterIcon } from "lucide-react";
import type { ChartType } from "../../types";

interface Props {
  chartType: ChartType;
  onChange: (type: ChartType) => void;
}

export const ChartTypeSwitcher: React.FC<Props> = ({ chartType, onChange }) => {
  const options: { type: ChartType; label: string; icon: React.ReactNode }[] = [
    { type: "bar", label: "Bar", icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { type: "line", label: "Line", icon: <LineIcon className="w-3.5 h-3.5" /> },
    { type: "pie", label: "Pie", icon: <PieIcon className="w-3.5 h-3.5" /> },
    { type: "scatter", label: "Scatter", icon: <ScatterIcon className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-slate-200">
      {options.map((opt) => (
        <button
          key={opt.type}
          onClick={() => onChange(opt.type)}
          className={`flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium transition cursor-pointer ${
            chartType === opt.type
              ? "bg-indigo-600 text-white shadow-xs"
              : "text-slate-600 hover:bg-slate-100"
          }`}
        >
          {opt.icon} {opt.label}
        </button>
      ))}
    </div>
  );
};