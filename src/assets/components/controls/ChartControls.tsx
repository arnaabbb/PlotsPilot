import React from "react";
import type { ColumnMeta, ChartType, ThemePalette } from "../../types";
import { PALETTE_LIST } from "../../constants/palettes";
import { Palette, Grid, SlidersHorizontal } from "lucide-react";

interface Props {
  columns: ColumnMeta[];
  xAxis: string;
  yAxis: string;
  chartType: ChartType;
  palette: ThemePalette;
  showGrid: boolean;
  showBrush: boolean;
  isDark?: boolean;
  onXAxisChange: (col: string) => void;
  onYAxisChange: (col: string) => void;
  onChartTypeChange: (type: ChartType) => void;
  onPaletteChange: (palette: ThemePalette) => void;
  onToggleGrid: () => void;
  onToggleBrush: () => void;
}

export const ChartControls: React.FC<Props> = ({
  columns,
  xAxis,
  yAxis,
  chartType,
  palette,
  showGrid,
  showBrush,
  isDark = true,
  onXAxisChange,
  onYAxisChange,
  onChartTypeChange,
  onPaletteChange,
  onToggleGrid,
  onToggleBrush,
}) => {
  const chartTypes: { id: ChartType; label: string }[] = [
    { id: "bar", label: "Bar" },
    { id: "line", label: "Line" },
    { id: "area", label: "Area" },
    { id: "scatter", label: "Scatter" },
    { id: "pie", label: "Pie" },
    { id: "donut", label: "Donut" },
    { id: "histogram", label: "Histogram" },
    { id: "radar", label: "Radar" },
    { id: "treemap", label: "Treemap" },
    { id: "matrix", label: "Matrix" },
  ];

  const selectBg = isDark
    ? "bg-slate-800 border-slate-700 text-slate-100"
    : "bg-white border-slate-300 text-slate-900";

  return (
    <div
      className={`p-4 rounded-2xl border transition-all ${
        isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200/90 shadow-xs"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Axis Selectors */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Horizontal Axis (X)
            </label>
            <select
              value={xAxis}
              onChange={(e) => onXAxisChange(e.target.value)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-xl border outline-hidden cursor-pointer ${selectBg}`}
            >
              {columns.map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name} ({col.variableType || col.dataType})
                </option>
              ))}
            </select>
          </div>

          {chartType !== "matrix" && (
            <div>
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Vertical Axis (Y)
              </label>
              <select
                value={yAxis}
                onChange={(e) => onYAxisChange(e.target.value)}
                className={`text-xs font-semibold px-3 py-1.5 rounded-xl border outline-hidden cursor-pointer ${selectBg}`}
              >
                {columns.map((col) => (
                  <option key={col.name} value={col.name}>
                    {col.name} ({col.variableType || col.dataType})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Enhanced Visual Palette Selector */}
          <div>
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Color Style
            </label>
            <div className="relative inline-flex items-center">
              <select
                value={palette}
                onChange={(e) => onPaletteChange(e.target.value as ThemePalette)}
                className={`text-xs font-semibold pl-8 pr-3 py-1.5 rounded-xl border outline-hidden cursor-pointer ${selectBg}`}
              >
                {PALETTE_LIST.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
              <Palette className="w-3.5 h-3.5 absolute left-2.5 pointer-events-none text-blue-500" />
            </div>
          </div>

          {/* Grid & Brush Toggles */}
          <div className="flex items-center gap-1.5 pt-4">
            <button
              onClick={onToggleGrid}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                showGrid
                  ? "bg-blue-600 text-white border-blue-600"
                  : isDark
                  ? "bg-slate-800 border-slate-700 text-slate-400"
                  : "bg-slate-100 border-slate-200 text-slate-600"
              }`}
            >
              <Grid className="w-3.5 h-3.5" /> Grid
            </button>

            <button
              onClick={onToggleBrush}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                showBrush
                  ? "bg-blue-600 text-white border-blue-600"
                  : isDark
                  ? "bg-slate-800 border-slate-700 text-slate-400"
                  : "bg-slate-100 border-slate-200 text-slate-600"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" /> Range Slider
            </button>
          </div>
        </div>

        {/* Chart Type Buttons */}
        <div
          className={`flex flex-wrap items-center gap-1 p-1 rounded-xl border ${
            isDark ? "bg-slate-800/80 border-slate-700" : "bg-slate-100 border-slate-200"
          }`}
        >
          {chartTypes.map((t) => (
            <button
              key={t.id}
              onClick={() => onChartTypeChange(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                chartType === t.id
                  ? "bg-blue-600 text-white shadow-xs"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};