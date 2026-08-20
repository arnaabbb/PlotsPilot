import React, { useState } from "react";
import { ChartRenderer } from "../charts/ChartRenderer";
import type { DashboardWidget, ColumnMeta, CSVRow, ChartType, ThemePalette } from "../../types";
import {
  Trash2,
  Maximize2,
  Minimize2,
  BarChart3,
  LineChart as LineIcon,
  AreaChart as AreaIcon,
  PieChart as PieIcon,
  ScatterChart as ScatterIcon,
  BarChart2 as HistogramIcon,
} from "lucide-react";

interface Props {
  widget: DashboardWidget;
  columns: ColumnMeta[];
  data: CSVRow[];
  isDark: boolean;
  onUpdate: (updated: DashboardWidget) => void;
  onDelete: (id: string) => void;
}

export const ChartWidgetCard: React.FC<Props> = ({
  widget,
  columns,
  data,
  isDark,
  onUpdate,
  onDelete,
}) => {
  const [showConfig, setShowConfig] = useState(false);

  const cardStyle = isDark
    ? "bg-slate-900 border-slate-800 text-slate-100"
    : "bg-white border-slate-200 text-slate-900 shadow-sm";

  const selectClass = isDark
    ? "bg-slate-800 border-slate-700 text-slate-100"
    : "bg-slate-50 border-slate-300 text-slate-900";

  return (
    <div
      className={`rounded-2xl border p-4 flex flex-col transition duration-150 ${
        widget.width === "full" ? "col-span-1 md:col-span-2" : "col-span-1"
      } ${cardStyle}`}
    >
      {/* Widget Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={widget.title}
            onChange={(e) => onUpdate({ ...widget, title: e.target.value })}
            className="text-sm font-bold bg-transparent border-b border-transparent hover:border-slate-400 focus:border-blue-500 focus:outline-hidden px-1"
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() =>
              onUpdate({ ...widget, width: widget.width === "full" ? "half" : "full" })
            }
            title="Toggle Width (Half / Full)"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {widget.width === "full" ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => setShowConfig(!showConfig)}
            className="text-xs px-2.5 py-1 rounded-md border font-semibold border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {showConfig ? "Done" : "Configure"}
          </button>
          <button
            onClick={() => onDelete(widget.id)}
            title="Remove Chart"
            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Widget Config Drawer */}
      {showConfig && (
        <div className="p-3 mb-3 rounded-xl bg-slate-50 dark:bg-slate-850 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
          <div>
            <label className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">X-Axis</label>
            <select
              value={widget.xAxis}
              onChange={(e) => onUpdate({ ...widget, xAxis: e.target.value })}
              className={`text-xs px-2 py-1 rounded-md border ${selectClass}`}
            >
              {columns.map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name} ({col.variableType})
                </option>
              ))}
            </select>
          </div>

          {widget.chartType !== "histogram" && (
            <div>
              <label className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">Y-Axis</label>
              <select
                value={widget.yAxis}
                onChange={(e) => onUpdate({ ...widget, yAxis: e.target.value })}
                className={`text-xs px-2 py-1 rounded-md border ${selectClass}`}
              >
                {columns.map((col) => (
                  <option key={col.name} value={col.name}>
                    {col.name} ({col.variableType})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">Chart Type</label>
            <div className="flex items-center gap-1">
              {[
                { type: "bar", icon: <BarChart3 className="w-3 h-3" /> },
                { type: "line", icon: <LineIcon className="w-3 h-3" /> },
                { type: "area", icon: <AreaIcon className="w-3 h-3" /> },
                { type: "pie", icon: <PieIcon className="w-3 h-3" /> },
                { type: "scatter", icon: <ScatterIcon className="w-3 h-3" /> },
                { type: "histogram", icon: <HistogramIcon className="w-3 h-3" /> },
              ].map((item) => (
                <button
                  key={item.type}
                  onClick={() => onUpdate({ ...widget, chartType: item.type as ChartType })}
                  className={`p-1.5 rounded-md border text-xs cursor-pointer ${
                    widget.chartType === item.type
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-slate-300 dark:border-slate-700 text-slate-500"
                  }`}
                >
                  {item.icon}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-400 uppercase block mb-1">Theme</label>
            <select
              value={widget.palette}
              onChange={(e) => onUpdate({ ...widget, palette: e.target.value as ThemePalette })}
              className={`text-xs px-2 py-1 rounded-md border ${selectClass}`}
            >
              <option value="indigo">Classic Blue</option>
              <option value="emerald">Emerald</option>
              <option value="sunset">Sunset</option>
              <option value="cyberpunk">Violet</option>
            </select>
          </div>
        </div>
      )}

      {/* Chart Canvas */}
      <div className="flex-1 min-h-[320px]">
        <ChartRenderer
          data={data}
          columns={columns}
          xAxis={widget.xAxis}
          yAxis={widget.yAxis}
          chartType={widget.chartType}
          palette={widget.palette}
          showGrid={widget.showGrid}
          showBrush={widget.showBrush}
          isDark={isDark}
          containerId={`widget-chart-${widget.id}`}
        />
      </div>
    </div>
  );
};