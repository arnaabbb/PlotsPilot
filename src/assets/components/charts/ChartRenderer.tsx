import React, { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ScatterChart,
  Scatter,
  PieChart,
  Pie,
  Cell,
  Treemap,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Brush,
} from "recharts";
import type { ChartType, ThemePalette, CSVRow, ColumnMeta } from "../../types";
import { PALETTES } from "../../constants/palettes";
import { formatNumber } from "../../utils/dataFormatter";

interface Props {
  data: CSVRow[];
  columns?: ColumnMeta[];
  xAxis: string;
  yAxis: string;
  chartType: ChartType;
  palette?: ThemePalette;
  showGrid?: boolean;
  showBrush?: boolean;
  isDark?: boolean;
  containerId?: string;
}

// Pearson Correlation Calculator for Matrix Heatmap
function calculateCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;

  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;
  let sumY2 = 0;

  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
    sumXY += x[i] * y[i];
    sumX2 += x[i] * x[i];
    sumY2 += y[i] * y[i];
  }

  const numerator = n * sumXY - sumX * sumY;
  const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
  if (denominator === 0) return 0;

  return Math.max(-1, Math.min(1, numerator / denominator));
}

// Custom Treemap Tile Content
const CustomizedTreemapContent = (props: any) => {
  const { x, y, width, height, index, name, size, colors, isDark } = props;
  if (width < 30 || height < 20) return null;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: colors[index % colors.length],
          stroke: isDark ? "#090d16" : "#ffffff",
          strokeWidth: 2,
          rx: 6,
        }}
      />
      <text
        x={x + width / 2}
        y={y + height / 2 - (height > 40 ? 6 : 0)}
        textAnchor="middle"
        fill="#ffffff"
        fontSize={width < 60 ? 10 : 12}
        fontWeight="bold"
      >
        {name}
      </text>
      {height > 40 && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 12}
          textAnchor="middle"
          fill="#ffffff"
          opacity={0.85}
          fontSize={10}
        >
          {typeof size === "number" ? formatNumber(size) : size}
        </text>
      )}
    </g>
  );
};

export const ChartRenderer: React.FC<Props> = ({
  data = [],
  columns = [],
  xAxis = "",
  yAxis = "",
  chartType,
  palette = "indigo",
  showGrid = true,
  showBrush = false,
  isDark = true,
  containerId = "main-chart-canvas",
}) => {
  const selectedPalette = PALETTES[palette] || PALETTES.indigo;
  const colors = selectedPalette.colors;
  const primaryColor = colors[0];

  // 1. Matrix & Heatmap Calculations
  const matrixResult = useMemo(() => {
    if (chartType !== "matrix" || !data || data.length === 0) return null;

    const sample = data[0] || {};
    const allKeys = Object.keys(sample).filter(
      (k) => k && !k.toLowerCase().startsWith("unnamed:") && k.trim() !== "#"
    );

    const numericKeys = allKeys.filter((key) => {
      let numericCount = 0;
      for (const row of data.slice(0, 30)) {
        const val = row[key];
        if (val !== null && val !== undefined && !isNaN(Number(val)) && String(val).trim() !== "") {
          numericCount++;
        }
      }
      return numericCount >= 3;
    });

    const activeKeys = numericKeys.length >= 2 ? numericKeys.slice(0, 8) : allKeys.slice(0, 6);

    const vectors: Record<string, number[]> = {};
    activeKeys.forEach((key) => {
      vectors[key] = [];
    });

    data.forEach((row) => {
      activeKeys.forEach((key) => {
        const parsed = Number(row[key]);
        vectors[key].push(isNaN(parsed) ? 0 : parsed);
      });
    });

    const grid = activeKeys.map((rowKey) => {
      const correlations: Record<string, number> = {};
      activeKeys.forEach((colKey) => {
        if (rowKey === colKey) {
          correlations[colKey] = 1.0;
        } else {
          correlations[colKey] = Number(
            calculateCorrelation(vectors[rowKey], vectors[colKey]).toFixed(2)
          );
        }
      });
      return { feature: rowKey, correlations };
    });

    return { keys: activeKeys, grid };
  }, [data, chartType]);

  // 2. Treemap Data Aggregation
  const treemapData = useMemo(() => {
    if (chartType !== "treemap" || !data || data.length === 0 || !xAxis) return [];

    const groupMap = new Map<string, number>();
    data.forEach((row) => {
      const key = String(row[xAxis] ?? "Unknown");
      const val = Number(row[yAxis]) || 1;
      groupMap.set(key, (groupMap.get(key) || 0) + Math.abs(val));
    });

    return Array.from(groupMap.entries())
      .filter(([_, size]) => size > 0)
      .map(([name, size]) => ({
        name,
        size: Number(size.toFixed(2)),
      }));
  }, [data, xAxis, yAxis, chartType]);

  // 3. Cartesian & Histogram Aggregations
  const chartData = useMemo(() => {
    if (chartType === "matrix" || chartType === "treemap" || !data || data.length === 0 || !xAxis) {
      return [];
    }

    // A. Histogram
    if (chartType === "histogram") {
      const targetCol = yAxis || xAxis;
      const numericVals = data
        .map((r) => Number(r[targetCol]))
        .filter((v) => !isNaN(v) && v !== null && v !== undefined);

      if (numericVals.length === 0) return [];

      const min = Math.min(...numericVals);
      const max = Math.max(...numericVals);
      const binCount = Math.min(12, Math.max(5, Math.floor(Math.sqrt(numericVals.length))));
      const binWidth = (max - min) / binCount || 1;

      const bins = Array.from({ length: binCount }, (_, i) => ({
        binRange: `${Math.round(min + i * binWidth)} - ${Math.round(min + (i + 1) * binWidth)}`,
        count: 0,
      }));

      numericVals.forEach((val) => {
        const index = Math.min(
          binCount - 1,
          Math.max(0, Math.floor((val - min) / binWidth))
        );
        bins[index].count++;
      });

      return bins.map((b) => ({ [xAxis]: b.binRange, [yAxis || "Frequency"]: b.count }));
    }

    // B. Group-by Categorical Aggregations (Pie, Radar, Bar, Area)
    const xColMeta = columns.find((c) => c.name === xAxis);
    const isXDiscrete = xColMeta?.variableType === "discrete" || !xColMeta;

    const needsAggregation =
      chartType === "pie" ||
      chartType === "donut" ||
      chartType === "radar" ||
      (isXDiscrete && (chartType === "bar" || chartType === "line" || chartType === "area"));

    if (needsAggregation) {
      const groupMap = new Map<string, { sum: number; count: number }>();

      data.forEach((row) => {
        const rawX = row[xAxis];
        if (rawX === null || rawX === undefined || String(rawX).trim() === "") return;
        const key = String(rawX);
        const rawY = row[yAxis];
        const numY = rawY !== null && rawY !== undefined ? Number(rawY) : NaN;

        const current = groupMap.get(key) || { sum: 0, count: 0 };
        current.count += 1;
        if (!isNaN(numY)) current.sum += numY;
        groupMap.set(key, current);
      });

      const aggregated: any[] = [];
      groupMap.forEach((val, key) => {
        const finalVal = yAxis && val.sum > 0 ? Number((val.sum / val.count).toFixed(2)) : val.count;
        aggregated.push({
          [xAxis]: key,
          [yAxis || "Value"]: finalVal,
        });
      });

      return aggregated;
    }

    // C. Linear Sequence Fallback
    return data
      .map((row) => ({
        [xAxis]: row[xAxis] !== null && row[xAxis] !== undefined ? String(row[xAxis]) : "",
        [yAxis]: isNaN(Number(row[yAxis])) ? 0 : Number(row[yAxis]),
      }))
      .filter((item) => item[xAxis] !== "");
  }, [data, columns, xAxis, yAxis, chartType]);

  // Matrix Heatmap View
  if (chartType === "matrix") {
    if (!matrixResult || matrixResult.keys.length === 0) {
      return (
        <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-slate-400">
          Not enough continuous numeric columns found to generate a Correlation Matrix.
        </div>
      );
    }

    return (
      <div
        id={containerId}
        className="w-full h-full overflow-auto p-4 flex flex-col items-center justify-center"
      >
        <div className="w-full max-w-3xl space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Feature Correlation Matrix ($r \in [-1, 1]$)
            </span>
            <span className="text-[11px] text-slate-500 font-semibold">
              {matrixResult.keys.length} Numeric Features
            </span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-700/80 shadow-md">
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr>
                  <th className="p-3 border-b border-r border-slate-700/80 bg-slate-800/80 text-slate-300 font-bold">
                    Variables
                  </th>
                  {matrixResult.keys.map((k) => (
                    <th
                      key={k}
                      className="p-3 border-b border-slate-700/80 bg-slate-800/80 text-slate-200 font-bold truncate max-w-[110px]"
                    >
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixResult.grid.map((row) => (
                  <tr key={row.feature}>
                    <td className="p-3 border-r border-b border-slate-700/80 bg-slate-800/40 text-slate-200 font-bold truncate max-w-[110px]">
                      {row.feature}
                    </td>
                    {matrixResult.keys.map((colKey) => {
                      const r = row.correlations[colKey] ?? 0;
                      const isPositive = r >= 0;
                      const intensity = Math.abs(r);

                      const bgColor =
                        r === 1
                          ? isDark
                            ? "rgba(59, 130, 246, 0.45)"
                            : "rgba(59, 130, 246, 0.25)"
                          : isPositive
                          ? `rgba(16, 185, 129, ${Math.max(0.12, intensity * 0.65)})`
                          : `rgba(244, 63, 94, ${Math.max(0.12, intensity * 0.65)})`;

                      return (
                        <td
                          key={colKey}
                          className="p-3 border-b border-slate-700/50 font-bold text-white transition-transform hover:scale-105"
                          style={{ backgroundColor: bgColor }}
                        >
                          {r > 0 ? `+${r.toFixed(2)}` : r.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Early return if missing inputs
  if (!data || data.length === 0 || !xAxis) {
    return (
      <div className="w-full h-full flex items-center justify-center text-xs font-semibold text-slate-400">
        No plottable data selected
      </div>
    );
  }

  const effectiveYKey = chartType === "histogram" ? (yAxis || "Frequency") : (yAxis || "Value");

  const tooltipTextColor = isDark ? "#f8fafc" : "#0f172a";

  const tooltipProps = {
    contentStyle: {
      backgroundColor: isDark ? "#0f172a" : "#ffffff",
      borderColor: isDark ? "#334155" : "#e2e8f0",
      borderRadius: "12px",
      color: tooltipTextColor,
      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.4)",
      fontSize: "12px",
      fontWeight: 600,
      padding: "8px 12px",
    } satisfies React.CSSProperties,
    itemStyle: {
      color: tooltipTextColor,
    } satisfies React.CSSProperties,
    labelStyle: {
      color: isDark ? "#cbd5e1" : "#334155",
      fontWeight: 700,
      marginBottom: "4px",
    } satisfies React.CSSProperties,
  };

  const axisTickColor = isDark ? "#94a3b8" : "#64748b";
  const gridStrokeColor = isDark ? "#334155" : "#e2e8f0";

  // Treemap View
  if (chartType === "treemap") {
    return (
      <div id={containerId} className="w-full h-full min-h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <Treemap
            data={treemapData}
            dataKey="size"
            nameKey="name"
            stroke={isDark ? "#090d16" : "#ffffff"}
            content={<CustomizedTreemapContent colors={colors} isDark={isDark} />}
          >
            <Tooltip {...tooltipProps} />
          </Treemap>
        </ResponsiveContainer>
      </div>
    );
  }

  // Radar View
  if (chartType === "radar") {
    return (
      <div id={containerId} className="w-full h-full min-h-[320px]">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={chartData}>
            <PolarGrid stroke={gridStrokeColor} />
            <PolarAngleAxis dataKey={xAxis} tick={{ fill: axisTickColor, fontSize: 11 }} />
            <PolarRadiusAxis stroke={axisTickColor} tick={{ fill: axisTickColor, fontSize: 10 }} />
            <Radar
              name={effectiveYKey}
              dataKey={effectiveYKey}
              stroke={primaryColor}
              fill={primaryColor}
              fillOpacity={0.5}
            />
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ color: axisTickColor, fontSize: 12, paddingTop: 10 }} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Standard Cartesian View
  return (
    <div id={containerId} className="w-full h-full min-h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        {chartType === "pie" || chartType === "donut" ? (
          <PieChart>
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ color: axisTickColor, fontSize: 12, paddingTop: 12 }} />
            <Pie
              data={chartData}
              dataKey={effectiveYKey}
              nameKey={xAxis}
              cx="50%"
              cy="50%"
              innerRadius={chartType === "donut" ? "55%" : 0}
              outerRadius="75%"
              paddingAngle={2}
            >
              {chartData.map((_, index) => (
                <Cell key={`pie-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
          </PieChart>
        ) : chartType === "bar" || chartType === "histogram" ? (
          <BarChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} opacity={0.5} />}
            <XAxis dataKey={xAxis} stroke={axisTickColor} tick={{ fill: axisTickColor, fontSize: 11 }} />
            <YAxis
              stroke={axisTickColor}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              tickFormatter={(v) => (typeof v === "number" ? formatNumber(v) : v)}
            />
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ color: axisTickColor, fontSize: 12, paddingTop: 8 }} />
            <Bar dataKey={effectiveYKey} fill={primaryColor} radius={[6, 6, 0, 0]}>
              {chartData.map((_, index) => (
                <Cell key={`bar-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Bar>
            {showBrush && <Brush dataKey={xAxis} height={26} stroke={primaryColor} />}
          </BarChart>
        ) : chartType === "line" ? (
          <LineChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} opacity={0.5} />}
            <XAxis dataKey={xAxis} stroke={axisTickColor} tick={{ fill: axisTickColor, fontSize: 11 }} />
            <YAxis
              stroke={axisTickColor}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              tickFormatter={(v) => (typeof v === "number" ? formatNumber(v) : v)}
            />
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ color: axisTickColor, fontSize: 12, paddingTop: 8 }} />
            <Line
              type="monotone"
              dataKey={effectiveYKey}
              stroke={primaryColor}
              strokeWidth={2.5}
              dot={{ r: 3, fill: primaryColor }}
            />
            {showBrush && <Brush dataKey={xAxis} height={26} stroke={primaryColor} />}
          </LineChart>
        ) : chartType === "scatter" ? (
          <ScatterChart margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} opacity={0.5} />}
            <XAxis dataKey={xAxis} name={xAxis} stroke={axisTickColor} tick={{ fill: axisTickColor, fontSize: 11 }} />
            <YAxis
              dataKey={yAxis}
              name={yAxis}
              stroke={axisTickColor}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              tickFormatter={(v) => (typeof v === "number" ? formatNumber(v) : v)}
            />
            <Tooltip cursor={{ strokeDasharray: "3 3" }} {...tooltipProps} />
            <Legend wrapperStyle={{ color: axisTickColor, fontSize: 12, paddingTop: 8 }} />
            <Scatter name={`${yAxis} vs ${xAxis}`} data={chartData} fill={primaryColor} />
          </ScatterChart>
        ) : (
          /* Area Chart */
          <AreaChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 20 }}>
            <defs>
              <linearGradient id={`grad-${containerId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={primaryColor} stopOpacity={0.7} />
                <stop offset="95%" stopColor={primaryColor} stopOpacity={0.05} />
              </linearGradient>
            </defs>
            {showGrid && <CartesianGrid strokeDasharray="3 3" stroke={gridStrokeColor} opacity={0.5} />}
            <XAxis dataKey={xAxis} stroke={axisTickColor} tick={{ fill: axisTickColor, fontSize: 11 }} />
            <YAxis
              stroke={axisTickColor}
              tick={{ fill: axisTickColor, fontSize: 11 }}
              tickFormatter={(v) => (typeof v === "number" ? formatNumber(v) : v)}
            />
            <Tooltip {...tooltipProps} />
            <Legend wrapperStyle={{ color: axisTickColor, fontSize: 12, paddingTop: 8 }} />
            <Area
              type="monotone"
              dataKey={effectiveYKey}
              stroke={primaryColor}
              strokeWidth={2.5}
              fillOpacity={1}
              fill={`url(#grad-${containerId})`}
            />
            {showBrush && <Brush dataKey={xAxis} height={26} stroke={primaryColor} />}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};