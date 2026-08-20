import { useState, useEffect } from "react";
import { Dropzone } from "./assets/components/upload/Dropzone";
import { ChartControls } from "./assets/components/controls/ChartControls";
import { ChartRenderer } from "./assets/components/charts/ChartRenderer";
import { PowerBIDashboard } from "./assets/components/dashboard/PowerBIDashboard";
import { DataTablePreview } from "./assets/components/upload/DataTablePreview";
import { KPISummaryCards } from "./assets/components/common/KPISummaryCards";
import { useCSVParser } from "./assets/hooks/useCSVParser";
import { useExportChart } from "./assets/hooks/useExportChart";
import { useSectionalHistory } from "./assets/hooks/useSectionalHistory";
import type {
  ChartType,
  ThemePalette,
  TabType,
  DashboardWidget,
  CSVRow,
  ColumnMeta,
} from "./assets/types";
import type { LayoutItem } from "react-grid-layout";
import {
  Download,
  Copy,
  Check,
  Moon,
  Sun,
  RefreshCw,
  LayoutDashboard,
  BarChart3,
  Table as TableIcon,
  Undo2,
  Redo2,
} from "lucide-react";

interface StudioConfig {
  xAxis: string;
  yAxis: string;
  chartType: ChartType;
  palette: ThemePalette;
  showGrid: boolean;
  showBrush: boolean;
  studioHeight: number;
}

interface DashboardConfig {
  widgets: DashboardWidget[];
  layout: LayoutItem[];
}

interface TableDataConfig {
  data: CSVRow[];
  columns: ColumnMeta[];
}

export default function App() {
  const {
    data: rawData,
    columns: rawColumns,
    fileName,
    error,
    parseFile,
    parseRawText,
    parseRemoteURL,
    loadSampleData,
  } = useCSVParser();

  const [activeTab, setActiveTab] = useState<TabType>("dashboard");

  // Persistent Dark Mode (Defaults to true/dark, remembers user toggles)
  const [isDark, setIsDark] = useState<boolean>(() => {
    const savedTheme = localStorage.getItem("plotspilot_theme");
    return savedTheme !== null ? savedTheme === "dark" : true;
  });

  const [copied, setCopied] = useState<boolean>(false);

  // Sync theme changes to localStorage and HTML root
  useEffect(() => {
    localStorage.setItem("plotspilot_theme", isDark ? "dark" : "light");
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  // SECTION 1: Independent Data Table History
  const tableHistory = useSectionalHistory<TableDataConfig>(
    { data: [], columns: [] },
    activeTab === "table"
  );

  // SECTION 2: Independent Dashboard Grid History
  const dashboardHistory = useSectionalHistory<DashboardConfig>(
    { widgets: [], layout: [] },
    activeTab === "dashboard"
  );

  // SECTION 3: Independent Single Studio History
  const studioHistory = useSectionalHistory<StudioConfig>(
    {
      xAxis: "",
      yAxis: "",
      chartType: "area",
      palette: "indigo",
      showGrid: true,
      showBrush: false,
      studioHeight: 480,
    },
    activeTab === "studio"
  );

  // Synchronize on CSV load
  useEffect(() => {
    if (rawData && rawData.length > 0) {
      tableHistory.reset({ data: rawData, columns: rawColumns });

      const discreteCol =
        rawColumns.find((c) => c.variableType === "discrete") || rawColumns[0];
      const continuousCol =
        rawColumns.find(
          (c) => c.variableType === "continuous" && c.name !== discreteCol?.name
        ) ||
        rawColumns.find((c) => c.variableType === "continuous") ||
        rawColumns[1] ||
        rawColumns[0];

      const xName = discreteCol?.name || "";
      const yName = continuousCol?.name || "";

      studioHistory.reset({
        xAxis: xName,
        yAxis: yName,
        chartType: "area",
        palette: "indigo",
        showGrid: true,
        showBrush: false,
        studioHeight: 480,
      });

      const id1 = "w-1";
      const id2 = "w-2";
      dashboardHistory.reset({
        widgets: [
          {
            id: id1,
            title: `${yName} by ${xName}`,
            xAxis: xName,
            yAxis: yName,
            chartType: "bar",
            palette: "emerald",
            showGrid: true,
            showBrush: false,
          },
          {
            id: id2,
            title: `Proportion Breakdown`,
            xAxis: xName,
            yAxis: yName,
            chartType: "donut",
            palette: "cyberpunk",
            showGrid: true,
            showBrush: false,
          },
        ],
        layout: [
          { i: id1, x: 0, y: 0, w: 6, h: 4, minW: 3, minH: 3 },
          { i: id2, x: 6, y: 0, w: 6, h: 4, minW: 3, minH: 3 },
        ],
      });
    }
  }, [rawData, rawColumns]);

  const activeData = tableHistory.state.data;
  const activeColumns = tableHistory.state.columns;

  const activeSectionHistory =
    activeTab === "table"
      ? tableHistory
      : activeTab === "dashboard"
      ? dashboardHistory
      : studioHistory;

  // Dashboard mutations
  const handleAddWidget = (type: ChartType) => {
    if (activeColumns.length === 0) return;
    const newId = `w-${Date.now()}`;
    const defaultX = activeColumns[0].name;
    const defaultY =
      activeColumns.find((c) => c.dataType === "number")?.name ||
      activeColumns[0].name;

    const newWidget: DashboardWidget = {
      id: newId,
      title: `${type.toUpperCase()} Visual (${defaultY})`,
      xAxis: defaultX,
      yAxis: defaultY,
      chartType: type,
      palette: "indigo",
      showGrid: true,
      showBrush: false,
    };

    const newLayoutItem: LayoutItem = {
      i: newId,
      x: (dashboardHistory.state.layout.length * 6) % 12,
      y: Infinity,
      w: 6,
      h: 4,
      minW: 3,
      minH: 3,
    };

    dashboardHistory.setState({
      widgets: [...dashboardHistory.state.widgets, newWidget],
      layout: [...dashboardHistory.state.layout, newLayoutItem],
    });
  };

  const handleUpdateWidget = (updated: DashboardWidget) => {
    dashboardHistory.setState({
      ...dashboardHistory.state,
      widgets: dashboardHistory.state.widgets.map((w) =>
        w.id === updated.id ? updated : w
      ),
    });
  };

  const handleDeleteWidget = (id: string) => {
    dashboardHistory.setState({
      widgets: dashboardHistory.state.widgets.filter((w) => w.id !== id),
      layout: dashboardHistory.state.layout.filter((item) => item.i !== id),
    });
  };

  const handleLayoutChange = (newLayout: LayoutItem[]) => {
    dashboardHistory.setState({
      ...dashboardHistory.state,
      layout: [...newLayout],
    });
  };

  // Typed Table Handlers
  const handleTableDataChange = (newData: CSVRow[]) => {
    tableHistory.setState({ ...tableHistory.state, data: newData });
  };

  const handleTableColumnsChange = (newCols: ColumnMeta[]) => {
    tableHistory.setState({ ...tableHistory.state, columns: newCols });
  };

  // Export handling
  const CANVAS_CONTAINER_ID =
    activeTab === "dashboard"
      ? "dashboard-canvas-export"
      : "main-chart-canvas";
  const { exportAsPNG, exportAsPDF, copyToClipboard } = useExportChart(
    CANVAS_CONTAINER_ID,
    isDark
  );

  const baseFileName = (fileName || "plotspilot_dashboard").replace(
    /\.[^/.]+$/,
    ""
  );

  const handleCopy = async () => {
    const success = await copyToClipboard();
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`min-h-screen w-full font-sans transition-colors duration-150 ${
        isDark ? "bg-[#090d16] text-slate-100" : "bg-[#f3f5f8] text-slate-900"
      } pb-16`}
    >
      {/* Edge-to-Edge Navigation Header */}
      <header
        className={`border-b px-6 py-3.5 transition sticky top-0 z-50 ${
          isDark
            ? "bg-slate-900 border-slate-800"
            : "bg-white border-slate-200/90 shadow-xs"
        }`}
      >
        <div className="w-full flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/logo.svg"
              alt="PlotsPilot Logo"
              className="w-9 h-9 rounded-xl shadow-xs object-contain"
            />
            <div>
              <h1 className="text-lg font-bold leading-tight tracking-tight">
                PlotsPilot
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Power Visualizer &amp; Dashboard Studio
              </p>
            </div>
          </div>

          {activeData.length > 0 && (
            <div
              className={`p-1 rounded-xl border flex items-center gap-1 ${
                isDark
                  ? "bg-slate-800 border-slate-700"
                  : "bg-slate-100/90 border-slate-200"
              }`}
            >
              <button
                onClick={() => setActiveTab("dashboard")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === "dashboard"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <LayoutDashboard className="w-4 h-4" /> Dashboard Builder
              </button>
              <button
                onClick={() => setActiveTab("studio")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === "studio"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <BarChart3 className="w-4 h-4" /> Single Studio
              </button>
              <button
                onClick={() => setActiveTab("table")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  activeTab === "table"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-900 dark:hover:text-white"
                }`}
              >
                <TableIcon className="w-4 h-4" /> Data Table
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            {/* Sectional Undo / Redo Control Bar */}
            {activeData.length > 0 && (
              <div
                className={`flex items-center gap-1 p-1 rounded-xl border ${
                  isDark
                    ? "bg-slate-800/80 border-slate-700"
                    : "bg-slate-100 border-slate-200"
                }`}
              >
                <button
                  onClick={activeSectionHistory.undo}
                  disabled={!activeSectionHistory.canUndo}
                  title="Undo action (Ctrl+Z)"
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                    isDark
                      ? "bg-slate-900 hover:bg-slate-700 text-slate-200"
                      : "bg-white hover:bg-slate-50 text-slate-700 shadow-xs"
                  }`}
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-bold">Undo</span>
                </button>

                <button
                  onClick={activeSectionHistory.redo}
                  disabled={!activeSectionHistory.canRedo}
                  title="Redo action (Ctrl+Y)"
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                    isDark
                      ? "bg-slate-900 hover:bg-slate-700 text-slate-200"
                      : "bg-white hover:bg-slate-50 text-slate-700 shadow-xs"
                  }`}
                >
                  <Redo2 className="w-3.5 h-3.5" />
                  <span className="text-[11px] font-bold">Redo</span>
                </button>
              </div>
            )}

            {/* Dark / Light Toggle */}
            <button
              onClick={() => setIsDark((prev) => !prev)}
              title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className={`p-2 rounded-lg border transition cursor-pointer ${
                isDark
                  ? "bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700"
                  : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {isDark ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            {activeData.length > 0 && (
              <>
                <button
                  onClick={handleCopy}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition cursor-pointer ${
                    isDark
                      ? "bg-slate-800 border-slate-700 text-slate-200"
                      : "bg-white border-slate-300 text-slate-700 shadow-xs"
                  }`}
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button
                  onClick={() => exportAsPNG(`${baseFileName}_export.png`)}
                  className="flex items-center gap-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white px-3.5 py-2 rounded-lg transition cursor-pointer shadow-xs"
                >
                  <Download className="w-4 h-4" /> PNG
                </button>
                <button
                  onClick={() => exportAsPDF(`${baseFileName}_export.pdf`)}
                  className={`flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg border transition cursor-pointer ${
                    isDark
                      ? "bg-slate-800 border-slate-700 text-slate-200"
                      : "bg-slate-100 border-slate-300 text-slate-700 shadow-xs"
                  }`}
                >
                  <Download className="w-4 h-4" /> PDF
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className="w-full px-6 mt-6 space-y-6">
        {error && (
          <div className="bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border border-rose-200 text-sm p-4 rounded-xl">
            {error}
          </div>
        )}

        {activeData.length === 0 ? (
          <Dropzone
            onFileSelected={parseFile}
            onRawTextSubmitted={parseRawText}
            onRemoteURLSubmitted={parseRemoteURL}
            onTrySample={loadSampleData}
            isDark={isDark}
          />
        ) : (
          <div className="space-y-6">
            {/* Active Dataset Status Bar */}
            <div
              className={`flex items-center justify-between px-5 py-3 rounded-2xl border transition-all ${
                isDark
                  ? "bg-slate-900/90 border-slate-800 text-slate-100 shadow-md"
                  : "bg-white border-slate-200/90 text-slate-900 shadow-xs"
              }`}
            >
              <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Active dataset:{" "}
                <span className="font-bold text-blue-600 dark:text-blue-400">
                  {fileName}
                </span>{" "}
                ({activeData.length.toLocaleString()} records)
              </div>

              <button
                onClick={() => window.location.reload()}
                className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 hover:underline cursor-pointer transition"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Upload different CSV
              </button>
            </div>

            {/* Dynamic 4-Card KPI Suite */}
            <KPISummaryCards
              data={activeData}
              columns={activeColumns}
              yAxis={studioHistory.state.yAxis}
              isDark={isDark}
            />

            {/* Tab 1: Drag-and-Drop Dashboard Builder */}
            {activeTab === "dashboard" && (
              <PowerBIDashboard
                widgets={dashboardHistory.state.widgets}
                layout={dashboardHistory.state.layout}
                columns={activeColumns}
                data={activeData}
                isDark={isDark}
                onLayoutChange={handleLayoutChange}
                onAddWidget={handleAddWidget}
                onUpdateWidget={handleUpdateWidget}
                onDeleteWidget={handleDeleteWidget}
              />
            )}

            {/* Tab 2: Single Studio */}
            {activeTab === "studio" && (
              <div className="space-y-4">
                <ChartControls
                  columns={activeColumns}
                  xAxis={studioHistory.state.xAxis}
                  yAxis={studioHistory.state.yAxis}
                  chartType={studioHistory.state.chartType}
                  palette={studioHistory.state.palette}
                  showGrid={studioHistory.state.showGrid}
                  showBrush={studioHistory.state.showBrush}
                  isDark={isDark}
                  onXAxisChange={(val) =>
                    studioHistory.setState({
                      ...studioHistory.state,
                      xAxis: val,
                    })
                  }
                  onYAxisChange={(val) =>
                    studioHistory.setState({
                      ...studioHistory.state,
                      yAxis: val,
                    })
                  }
                  onChartTypeChange={(val) =>
                    studioHistory.setState({
                      ...studioHistory.state,
                      chartType: val,
                    })
                  }
                  onPaletteChange={(val) =>
                    studioHistory.setState({
                      ...studioHistory.state,
                      palette: val,
                    })
                  }
                  onToggleGrid={() =>
                    studioHistory.setState({
                      ...studioHistory.state,
                      showGrid: !studioHistory.state.showGrid,
                    })
                  }
                  onToggleBrush={() =>
                    studioHistory.setState({
                      ...studioHistory.state,
                      showBrush: !studioHistory.state.showBrush,
                    })
                  }
                />

                <div
                  className="flex flex-wrap items-center justify-between px-2 gap-2"
                  data-export-ignore="true"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    <span>Plot Height:</span>
                    <div
                      className={`flex items-center gap-1 p-1 rounded-lg border ${
                        isDark
                          ? "bg-slate-800 border-slate-700"
                          : "bg-white border-slate-200 shadow-xs"
                      }`}
                    >
                      {[
                        { label: "Compact (380px)", height: 380 },
                        { label: "Standard (500px)", height: 500 },
                        { label: "Large (640px)", height: 640 },
                        { label: "Full View (800px)", height: 800 },
                      ].map((preset) => (
                        <button
                          key={preset.height}
                          onClick={() =>
                            studioHistory.setState({
                              ...studioHistory.state,
                              studioHeight: preset.height,
                            })
                          }
                          className={`px-3 py-1 rounded-md transition text-xs cursor-pointer ${
                            studioHistory.state.studioHeight === preset.height
                              ? "bg-blue-600 text-white font-bold shadow-xs"
                              : "hover:text-slate-900 dark:hover:text-white"
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  style={{ height: `${studioHistory.state.studioHeight}px` }}
                  className={`w-full p-4 rounded-2xl border transition-[height] duration-200 ${
                    isDark
                      ? "bg-slate-900 border-slate-800 shadow-md"
                      : "bg-white border-slate-200/90 shadow-xs"
                  }`}
                >
                  <ChartRenderer
                    data={activeData}
                    columns={activeColumns}
                    xAxis={studioHistory.state.xAxis}
                    yAxis={studioHistory.state.yAxis}
                    chartType={studioHistory.state.chartType}
                    palette={studioHistory.state.palette}
                    showGrid={studioHistory.state.showGrid}
                    showBrush={studioHistory.state.showBrush}
                    isDark={isDark}
                    containerId="main-chart-canvas"
                  />
                </div>
              </div>
            )}

            {/* Tab 3: Power Data Studio Table */}
            {activeTab === "table" && (
              <DataTablePreview
                data={activeData}
                columns={activeColumns}
                isDark={isDark}
                onDataChange={handleTableDataChange}
                onColumnsChange={handleTableColumnsChange}
              />
            )}
          </div>
        )}
      </main>
    </div>
  );
}