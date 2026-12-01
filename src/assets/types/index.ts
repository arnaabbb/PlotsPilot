export type ColumnDataType = "string" | "number" | "date" | "boolean";

export type VariableType = "discrete" | "continuous";

export interface ColumnMeta {
  name: string;
  dataType: ColumnDataType;
  variableType: VariableType;
  uniqueCount: number;
  min?: number;
  max?: number;
  sampleValues: any[];
}

export type CSVRow = Record<string, any>;

export interface DataBin {
  range: string;
  count: number;
  binStart: number;
  binEnd: number;
}

export interface MetricSummary {
  sum: number;
  avg: number;
  min: number;
  max: number;
  count: number;
}

export type ChartType =
  | "bar"
  | "line"
  | "area"
  | "pie"
  | "donut"
  | "scatter"
  | "histogram"
  | "radar"
  | "treemap"
  | "composed"
  | "heatmap"
  | "matrix";

export type ThemePalette =
  | "indigo"
  | "emerald"
  | "cyberpunk"
  | "sunset"
  | "monochrome"
  | "ocean"
  | "nordic"
  | "crimson"
  | "aurora"
  | "amber"
  | "tokyoNight"
  | "highContrast";

export type TabType = "dashboard" | "studio" | "table";

export interface DashboardWidget {
  id: string;
  title: string;
  xAxis: string;
  yAxis: string;
  chartType: ChartType;
  palette: ThemePalette;
  showGrid: boolean;
  showBrush: boolean;
  width?: number | string;
  height?: number | string;
}