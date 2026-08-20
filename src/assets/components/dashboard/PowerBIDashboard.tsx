import React, { useState, useRef, useEffect } from "react";
import RGL from "react-grid-layout";
import type { LayoutItem } from "react-grid-layout";
import { ChartRenderer } from "../charts/ChartRenderer";
import type { DashboardWidget, ColumnMeta, CSVRow, ChartType, ThemePalette } from "../../types";
import { PALETTE_LIST } from "../../constants/palettes";
import {
  Trash2,
  Move,
  BarChart3,
  LineChart as LineIcon,
  AreaChart as AreaIcon,
  PieChart as PieIcon,
  Disc,
  ScatterChart as ScatterIcon,
  BarChart2 as HistogramIcon,
  Radar as RadarIcon,
  Grid,
  Sparkles,
  SlidersHorizontal,
  Settings2,
  Check,
} from "lucide-react";

const ReactGridLayoutComponent = (RGL as any).default || RGL;

interface Props {
  widgets: DashboardWidget[];
  layout: LayoutItem[];
  columns: ColumnMeta[];
  data: CSVRow[];
  isDark: boolean;
  onLayoutChange: (newLayout: LayoutItem[]) => void;
  onAddWidget: (type: ChartType) => void;
  onUpdateWidget: (widget: DashboardWidget) => void;
  onDeleteWidget: (id: string) => void;
}

export const PowerBIDashboard: React.FC<Props> = ({
  widgets,
  layout,
  columns,
  data,
  isDark,
  onLayoutChange,
  onAddWidget,
  onUpdateWidget,
  onDeleteWidget,
}) => {
  const [editingWidgetId, setEditingWidgetId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(1200);

  useEffect(() => {
    if (!containerRef.current) return;

    const updateWidth = () => {
      if (containerRef.current) {
        const measured = containerRef.current.clientWidth;
        if (measured > 0) {
          setContainerWidth(measured);
        }
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(containerRef.current);

    return () => observer.disconnect();
  }, []);

  const cardStyle = isDark
    ? "bg-slate-900/90 border-slate-800 text-slate-100 shadow-md backdrop-blur-xs"
    : "bg-white border-slate-200/90 text-slate-900 shadow-xs hover:shadow-md";

  const selectStyle = isDark
    ? "bg-slate-800 border-slate-700 text-slate-100 [&>option]:bg-slate-800 [&>option]:text-white"
    : "bg-slate-50/80 border-slate-200 text-slate-800 focus:bg-white [&>option]:bg-white [&>option]:text-slate-800";

  // Combo visual removed
  const chartChoices: { type: ChartType; label: string; icon: any }[] = [
    { type: "bar", icon: <BarChart3 className="w-3.5 h-3.5" />, label: "Bar" },
    { type: "line", icon: <LineIcon className="w-3.5 h-3.5" />, label: "Line" },
    { type: "area", icon: <AreaIcon className="w-3.5 h-3.5" />, label: "Area" },
    { type: "pie", icon: <PieIcon className="w-3.5 h-3.5" />, label: "Pie" },
    { type: "donut", icon: <Disc className="w-3.5 h-3.5" />, label: "Donut" },
    { type: "radar", icon: <RadarIcon className="w-3.5 h-3.5" />, label: "Radar" },
    { type: "treemap", icon: <Grid className="w-3.5 h-3.5" />, label: "Treemap" },
    { type: "scatter", icon: <ScatterIcon className="w-3.5 h-3.5" />, label: "Scatter" },
    { type: "histogram", icon: <HistogramIcon className="w-3.5 h-3.5" />, label: "Histogram" },
    { type: "matrix", icon: <Sparkles className="w-3.5 h-3.5" />, label: "Matrix" },
  ];

  return (
    <div className="flex flex-col gap-5 w-full">
      {/* Top Visual Selection Bar */}
      <div
        data-export-ignore="true"
        className={`w-full p-3.5 px-5 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${cardStyle}`}
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-500">
            <SlidersHorizontal className="w-4 h-4" />
            <span>Add Visual:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {chartChoices.map((chart) => (
              <button
                key={chart.type}
                onClick={() => onAddWidget(chart.type)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition text-xs font-semibold cursor-pointer ${
                  isDark
                    ? "border-slate-800 hover:border-blue-500 hover:bg-blue-950/40"
                    : "border-slate-200 hover:border-blue-500 hover:bg-blue-50/60"
                }`}
              >
                {chart.icon}
                <span>{chart.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Canvas Area */}
      <div
        ref={containerRef}
        id="dashboard-canvas-export"
        className={`w-full min-h-[650px] p-6 rounded-3xl transition-colors ${
          isDark ? "bg-[#050811]" : "bg-[#ebedf2]/60 border border-slate-200/60"
        }`}
      >
        {widgets.length === 0 ? (
          <div className="p-20 border-2 border-dashed border-slate-300 dark:border-slate-800 rounded-3xl text-center flex flex-col items-center justify-center">
            <BarChart3 className="w-10 h-10 text-slate-400 mb-3" />
            <h3 className="text-base font-bold text-slate-700 dark:text-slate-200">Canvas Ready</h3>
            <p className="text-xs text-slate-400 mt-1">
              Select a chart type from the ribbon above to build your dashboard.
            </p>
          </div>
        ) : (
          <ReactGridLayoutComponent
            className="layout w-full"
            layout={layout}
            cols={12}
            width={containerWidth - 48}
            rowHeight={95}
            margin={[16, 16]}
            isDraggable={true}
            isResizable={true}
            draggableHandle=".drag-handle"
            onLayoutChange={(newLayout: LayoutItem[]) => onLayoutChange([...newLayout])}
          >
            {widgets.map((widget) => {
              const isConfiguring = widget.id === editingWidgetId;

              return (
                <div
                  key={widget.id}
                  className={`rounded-2xl border p-4 flex flex-col transition-all cursor-default overflow-hidden ${
                    isConfiguring ? "ring-2 ring-blue-500 border-transparent shadow-xl" : ""
                  } ${cardStyle}`}
                >
                  {/* Widget Card Header */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800 mb-2 select-none shrink-0">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div
                        data-export-ignore="true"
                        className="drag-handle cursor-grab active:cursor-grabbing p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Drag to reposition"
                      >
                        <Move className="w-3.5 h-3.5" />
                      </div>
                      <input
                        type="text"
                        value={widget.title}
                        onChange={(e) => onUpdateWidget({ ...widget, title: e.target.value })}
                        className="text-xs font-bold bg-transparent border-b border-transparent hover:border-slate-400 focus:border-blue-500 focus:outline-hidden truncate px-0.5"
                      />
                    </div>

                    <div data-export-ignore="true" className="flex items-center gap-1">
                      <button
                        onClick={() => setEditingWidgetId(isConfiguring ? null : widget.id)}
                        title={isConfiguring ? "Close Settings" : "Configure Attributes"}
                        className={`p-1.5 rounded-lg border transition cursor-pointer text-xs flex items-center gap-1 ${
                          isConfiguring
                            ? "bg-blue-600 border-blue-600 text-white"
                            : "border-slate-200 dark:border-slate-700 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {isConfiguring ? <Check className="w-3.5 h-3.5" /> : <Settings2 className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        onClick={() => onDeleteWidget(widget.id)}
                        title="Delete Visual"
                        className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 rounded-lg transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Attributes Drawer */}
                  {isConfiguring && (
                    <div
                      data-export-ignore="true"
                      className="p-3 mb-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-2.5 shrink-0"
                    >
                      <div className="flex-1 min-w-[120px]">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">X-Axis</label>
                        <select
                          value={widget.xAxis}
                          onChange={(e) => onUpdateWidget({ ...widget, xAxis: e.target.value })}
                          className={`w-full text-xs font-semibold px-2 py-1 rounded-md border ${selectStyle}`}
                        >
                          {columns.map((c) => (
                            <option key={c.name} value={c.name}>
                              {c.name} ({c.variableType || c.dataType})
                            </option>
                          ))}
                        </select>
                      </div>

                      {widget.chartType !== "histogram" && widget.chartType !== "matrix" && (
                        <div className="flex-1 min-w-[120px]">
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Y-Axis</label>
                          <select
                            value={widget.yAxis}
                            onChange={(e) => onUpdateWidget({ ...widget, yAxis: e.target.value })}
                            className={`w-full text-xs font-semibold px-2 py-1 rounded-md border ${selectStyle}`}
                          >
                            {columns.map((c) => (
                              <option key={c.name} value={c.name}>
                                {c.name} ({c.variableType || c.dataType})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      {widget.chartType !== "matrix" && (
                        <div className="flex-1 min-w-[130px]">
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-0.5">Palette</label>
                          <select
                            value={widget.palette || "indigo"}
                            onChange={(e) =>
                              onUpdateWidget({ ...widget, palette: e.target.value as ThemePalette })
                            }
                            className={`w-full text-xs font-semibold px-2 py-1 rounded-md border ${selectStyle}`}
                          >
                            {PALETTE_LIST.map((p) => (
                              <option key={p.id} value={p.id}>
                                {p.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Visual Renderer Container */}
                  <div className="flex-1 w-full h-full min-h-0 overflow-hidden">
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
                      containerId={`canvas-widget-${widget.id}`}
                    />
                  </div>
                </div>
              );
            })}
          </ReactGridLayoutComponent>
        )}
      </div>
    </div>
  );
};