export type VariableType = "discrete" | "continuous";

export interface ColumnMeta {
  name: string;
  dataType: "string" | "number" | "date" | "boolean";
  variableType: VariableType;
  sampleValues: any[];
}

export type CSVRow = Record<string, any>;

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
}

export interface DashboardWidget {
  id: string;
  title: string;
  xAxis: string;
  yAxis: string;
  chartType: ChartType;
  palette: ThemePalette;
  showGrid: boolean;
  showBrush: boolean;
  width?: number | string;   // Add this
  height?: number | string;  // Add this
}
