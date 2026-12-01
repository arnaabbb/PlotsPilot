import React from "react";
import type { ColumnMeta } from "../../types";

interface Props {
  columns: ColumnMeta[];
  xAxis: string;
  yAxis: string;
  onXAxisChange: (val: string) => void;
  onYAxisChange: (val: string) => void;
}

export const AxisSelector: React.FC<Props> = ({
  columns,
  xAxis,
  yAxis,
  onXAxisChange,
  onYAxisChange,
}) => {
  return (
    <div className="flex flex-wrap gap-4 items-center">
      <div>
        <label className="text-xs font-semibold text-slate-500 block mb-1">X-Axis / Category</label>
        <select
          value={xAxis}
          onChange={(e) => onXAxisChange(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-medium"
        >
          {columns.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.dataType})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs font-semibold text-slate-500 block mb-1">Y-Axis / Metric</label>
        <select
          value={yAxis}
          onChange={(e) => onYAxisChange(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 font-medium"
        >
          {columns.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name} ({c.dataType})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};