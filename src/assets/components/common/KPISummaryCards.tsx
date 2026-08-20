import React, { useMemo, useState, useEffect } from "react";
import type { CSVRow, ColumnMeta } from "../../types";
import { formatNumber } from "../../utils/dataFormatter";
import {
  Layers,
  TrendingUp,
  Activity,
  ShieldCheck,
  ChevronDown,
} from "lucide-react";

interface Props {
  data: CSVRow[];
  columns?: ColumnMeta[];
  yAxis?: string;
  isDark?: boolean;
}

// Aggressive numeric parser for strings with commas, currencies, etc.
function parseToNumber(val: any): number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return isNaN(val) ? null : val;

  const str = String(val).trim();
  if (
    str === "" ||
    str === "-" ||
    str.toLowerCase() === "nan" ||
    str.toLowerCase() === "null" ||
    str.toLowerCase() === "undefined"
  ) {
    return null;
  }

  const cleaned = str.replace(/[$,€£¥\s"']/g, "");
  const num = parseFloat(cleaned);
  return isNaN(num) ? null : num;
}

export const KPISummaryCards: React.FC<Props> = ({
  data = [],
  columns = [],
  yAxis = "",
  isDark = false,
}) => {
  // 1. Gather all keys from all records
  const allKeys = useMemo(() => {
    if (!data || data.length === 0) return [];
    const keySet = new Set<string>();

    if (columns && columns.length > 0) {
      columns.forEach((c) => keySet.add(c.name));
    }

    data.slice(0, 50).forEach((row) => {
      Object.keys(row).forEach((k) => keySet.add(k));
    });

    return Array.from(keySet).filter(
      (k) =>
        k &&
        k.trim() !== "" &&
        !k.toLowerCase().startsWith("unnamed:") &&
        k.trim() !== "#"
    );
  }, [data, columns]);

  // 2. Identify numeric columns
  const numericColumns = useMemo(() => {
    if (!data || data.length === 0 || allKeys.length === 0) return [];

    return allKeys.filter((key) => {
      let count = 0;
      for (const row of data) {
        if (parseToNumber(row[key]) !== null) {
          count++;
          if (count >= 2) return true;
        }
      }
      return count > 0;
    });
  }, [data, allKeys]);

  const availableOptions = numericColumns.length > 0 ? numericColumns : allKeys;

  // 3. User Selection State
  const [selectedColumn, setSelectedColumn] = useState<string>("");

  useEffect(() => {
    if (availableOptions.length === 0) {
      setSelectedColumn("");
      return;
    }

    setSelectedColumn((prev) => {
      if (prev && availableOptions.includes(prev)) {
        return prev;
      }

      const preferred =
        (yAxis && availableOptions.includes(yAxis) ? yAxis : null) ||
        availableOptions.find(
          (c) =>
            !["id", "index", "#", "unnamed: 0", "timestamp", "date"].includes(
              c.toLowerCase().trim()
            )
        ) ||
        availableOptions[0];

      return preferred;
    });
  }, [data, availableOptions]);

  // 4. Calculate KPI statistics dynamically
  const stats = useMemo(() => {
    if (!data || data.length === 0) {
      return {
        totalRows: 0,
        average: "0.00",
        sum: "0",
        max: "0",
        cleanliness: "100%",
        missingCount: 0,
      };
    }

    const totalRows = data.length;

    // Cleanliness Calculation
    let totalCells = 0;
    let validCells = 0;
    data.forEach((row) => {
      allKeys.forEach((key) => {
        totalCells++;
        const val = row[key];
        if (
          val !== null &&
          val !== undefined &&
          String(val).trim() !== "" &&
          String(val) !== "-" &&
          String(val).toLowerCase() !== "nan" &&
          String(val).toLowerCase() !== "null"
        ) {
          validCells++;
        }
      });
    });

    const cleanliness =
      totalCells > 0
        ? `${((validCells / totalCells) * 100).toFixed(1)}%`
        : "100%";
    const missingCount = totalCells - validCells;

    // Active Column Numeric Stats
    const activeCol = selectedColumn || availableOptions[0] || "";
    if (!activeCol) {
      return {
        totalRows,
        average: "0.00",
        sum: "0",
        max: "0",
        cleanliness,
        missingCount,
      };
    }

    const numericVals: number[] = [];
    data.forEach((row) => {
      const parsed = parseToNumber(row[activeCol]);
      if (parsed !== null) {
        numericVals.push(parsed);
      }
    });

    if (numericVals.length === 0) {
      return {
        totalRows,
        average: "0.00",
        sum: "0",
        max: "0",
        cleanliness,
        missingCount,
      };
    }

    const sumVal = numericVals.reduce((acc, curr) => acc + curr, 0);
    const avgVal = sumVal / numericVals.length;
    const maxVal = Math.max(...numericVals);

    return {
      totalRows,
      average:
        avgVal >= 1000 ? formatNumber(avgVal) : avgVal.toFixed(2),
      sum: formatNumber(sumVal),
      max:
        maxVal >= 1000
          ? formatNumber(maxVal)
          : Number.isInteger(maxVal)
          ? maxVal.toLocaleString()
          : maxVal.toFixed(2),
      cleanliness,
      missingCount,
    };
  }, [data, allKeys, selectedColumn, availableOptions]);

  const cardStyle = isDark
    ? "bg-slate-900 border-slate-800 text-slate-100 shadow-md"
    : "bg-white border-slate-200/90 text-slate-900 shadow-xs";

  const statTextClass = isDark
    ? "text-2xl font-black tracking-tight text-white"
    : "text-2xl font-black tracking-tight text-slate-900";

  const subTextClass = isDark
    ? "text-[10px] font-semibold text-slate-400 block truncate"
    : "text-[10px] font-semibold text-slate-500 block truncate";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
      {/* 1. Total Records */}
      <div
        className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${cardStyle}`}
      >
        <div className="space-y-1">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            Total Records
          </span>
          <div className={statTextClass}>
            {stats.totalRows.toLocaleString()}
          </div>
          <span className={subTextClass}>
            Sample Size (N)
          </span>
        </div>
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 shrink-0">
          <Layers className="w-5 h-5" />
        </div>
      </div>

      {/* 2. Mean (Avg) & Dropdown */}
      <div
        className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${cardStyle}`}
      >
        <div className="space-y-1 flex-1 pr-2 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider shrink-0">
              Mean (Avg)
            </span>
            {availableOptions.length > 0 && (
              <div className="relative inline-flex items-center min-w-[90px] max-w-[130px]">
                <select
                  value={selectedColumn || availableOptions[0]}
                  onChange={(e) => setSelectedColumn(e.target.value)}
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md border outline-hidden cursor-pointer appearance-none pr-5 truncate w-full ${
                    isDark
                      ? "bg-slate-800 border-slate-700 text-blue-400 [&>option]:bg-slate-800 [&>option]:text-white"
                      : "bg-slate-100 border-slate-300 text-blue-600 [&>option]:bg-white [&>option]:text-slate-900"
                  }`}
                >
                  {availableOptions.map((col) => (
                    <option key={col} value={col}>
                      {col}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 absolute right-1.5 pointer-events-none text-slate-400" />
              </div>
            )}
          </div>
          <div className={statTextClass}>
            {stats.average}
          </div>
          <span className={subTextClass}>
            Sum: {stats.sum}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-100 dark:border-emerald-800/60 text-emerald-600 dark:text-emerald-400 shrink-0">
          <Activity className="w-5 h-5" />
        </div>
      </div>

      {/* 3. Outlier Ceiling (Peak Max) */}
      <div
        className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${cardStyle}`}
      >
        <div className="space-y-1 flex-1 pr-2 min-w-0">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            Peak Ceiling (Max)
          </span>
          <div className={statTextClass}>
            {stats.max}
          </div>
          <span className={subTextClass}>
            Column: {selectedColumn || availableOptions[0] || "None"}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-100 dark:border-rose-800/60 text-rose-600 dark:text-rose-400 shrink-0">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>

      {/* 4. Data Cleanliness */}
      <div
        className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${cardStyle}`}
      >
        <div className="space-y-1">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider block">
            Data Cleanliness
          </span>
          <div className={statTextClass}>
            {stats.cleanliness}
          </div>
          <span className={subTextClass}>
            {stats.missingCount > 0
              ? `${stats.missingCount.toLocaleString()} missing cells`
              : "Zero missing cells"}
          </span>
        </div>
        <div className="p-3 rounded-xl bg-purple-50 dark:bg-purple-950/60 border border-purple-100 dark:border-purple-800/60 text-purple-600 dark:text-purple-400 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};