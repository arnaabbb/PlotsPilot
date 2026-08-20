import type { CSVRow, MetricSummary } from "../types";

export const formatNumber = (num: number): string => {
  if (num === null || num === undefined || isNaN(num)) return "0";
  if (Math.abs(num) >= 1_000_000) return (num / 1_000_000).toFixed(2) + "M";
  if (Math.abs(num) >= 1_000) return (num / 1_000).toFixed(1) + "K";
  return Number.isInteger(num) ? num.toString() : num.toFixed(2);
};

export const calculateMetrics = (data: CSVRow[], yAxis: string): MetricSummary => {
  const validValues = data
    .map((row) => Number(row[yAxis]))
    .filter((val) => !isNaN(val) && val !== null && val !== undefined);

  if (validValues.length === 0) {
    return { sum: 0, avg: 0, min: 0, max: 0, count: 0 };
  }

  const sum = validValues.reduce((acc, curr) => acc + curr, 0);
  const avg = sum / validValues.length;
  const min = Math.min(...validValues);
  const max = Math.max(...validValues);

  return { sum, avg, min, max, count: validValues.length };
};

export const PALETTES: Record<string, string[]> = {
  indigo: ["#4f46e5", "#06b6d4", "#3b82f6", "#6366f1", "#a855f7"],
  emerald: ["#059669", "#10b981", "#34d399", "#14b8a6", "#065f46"],
  cyberpunk: ["#f43f5e", "#d946ef", "#8b5cf6", "#06b6d4", "#facc15"],
  sunset: ["#ea580c", "#f97316", "#fb923c", "#f59e0b", "#ec4899"],
};