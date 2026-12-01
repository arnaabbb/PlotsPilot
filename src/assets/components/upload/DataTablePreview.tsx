import React, { useState, useMemo, useEffect } from "react";
import type { CSVRow, ColumnMeta } from "../../types";
import {
  Table,
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Download,
  Copy,
  Check,
  Eye,
  Hash,
  Type,
  Calendar,
  ToggleLeft,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  Wand2,
  Trash2,
  Filter,
  BarChart2,
  Edit2,
  X,
  Sparkles,
} from "lucide-react";

interface Props {
  data: CSVRow[];
  columns: ColumnMeta[];
  isDark?: boolean;
  onDataChange?: React.Dispatch<React.SetStateAction<CSVRow[]>> | ((newData: CSVRow[]) => void);
  onColumnsChange?: React.Dispatch<React.SetStateAction<ColumnMeta[]>> | ((newColumns: ColumnMeta[]) => void);
}

type SortDirection = "asc" | "desc" | null;

export const DataTablePreview: React.FC<Props> = ({
  data,
  columns,
  isDark = false,
  onDataChange,
  onColumnsChange,
}) => {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [sortColumn, setSortColumn] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>(null);
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState<number>(0);
  const [showColMenu, setShowColMenu] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  // 1. Sanitize column keys
  const allColumnKeys = useMemo(() => {
    let keys: string[] = [];
    if (columns && columns.length > 0) {
      keys = columns.map((c) => c.name);
    } else if (data && data.length > 0) {
      keys = Object.keys(data[0]);
    }
    return keys.filter(
      (k) =>
        k &&
        k.trim() !== "" &&
        !k.toLowerCase().startsWith("unnamed:") &&
        k.trim() !== "#"
    );
  }, [columns, data]);

  const [visibleColumns, setVisibleColumns] = useState<string[]>(allColumnKeys);

  // Synchronize visible columns when columns list changes
  useEffect(() => {
    setVisibleColumns((prev) => {
      const merged = new Set([...prev, ...allColumnKeys]);
      return Array.from(merged);
    });
  }, [allColumnKeys]);

  // 2. Count missing cells per column
  const columnQualityMap = useMemo(() => {
    const map: Record<string, number> = {};
    allColumnKeys.forEach((col) => {
      map[col] = data.filter((row) => {
        const v = row[col];
        return (
          v === null ||
          v === undefined ||
          String(v).trim() === "" ||
          String(v) === "-" ||
          String(v).toLowerCase() === "nan" ||
          String(v).toLowerCase() === "null"
        );
      }).length;
    });
    return map;
  }, [data, allColumnKeys]);

  // Advanced Operations State
  const [selectedRows, setSelectedRows] = useState<Set<number>>(new Set());
  const [editingCell, setEditingCell] = useState<{ rowIdx: number; colKey: string } | null>(null);
  const [cellEditVal, setCellEditVal] = useState<string>("");

  // Modals & Panels
  const [showFormulaModal, setShowFormulaModal] = useState<boolean>(false);
  const [newColName, setNewColName] = useState<string>("");
  const [formulaExpression, setFormulaExpression] = useState<string>("");

  // Cleaning Modal State
  const [showCleaningModal, setShowCleaningModal] = useState<boolean>(false);
  const [cleanTargetCol, setCleanTargetCol] = useState<string>("__ALL__");
  const [cleanStrategy, setCleanStrategy] = useState<string>("mode");
  const [customFillVal, setCustomFillVal] = useState<string>("");

  const [activeFilterCol, setActiveFilterCol] = useState<string | null>(null);
  const [columnFilters, setColumnFilters] = useState<Record<string, { op: string; val: string }>>({});

  const [profilingCol, setProfilingCol] = useState<string | null>(null);

  // Sparkbar max values
  const columnMaxValues = useMemo(() => {
    const maxes: Record<string, number> = {};
    columns.forEach((col) => {
      if (col.dataType === "number") {
        const numericValues = data
          .map((row) => Number(row[col.name]))
          .filter((v) => !isNaN(v) && v > 0);
        maxes[col.name] = numericValues.length ? Math.max(...numericValues) : 1;
      }
    });
    return maxes;
  }, [data, columns]);

  const isTargetColNumeric = useMemo(() => {
    if (cleanTargetCol === "__ALL__") return false;
    const colMeta = columns.find((c) => c.name === cleanTargetCol);
    if (colMeta) return colMeta.dataType === "number";
    const sample = data.slice(0, 20);
    return sample.some((r) => typeof r[cleanTargetCol] === "number" || !isNaN(Number(r[cleanTargetCol])));
  }, [cleanTargetCol, columns, data]);

  const handleSort = (colName: string) => {
    if (sortColumn === colName) {
      if (sortDirection === "asc") setSortDirection("desc");
      else if (sortDirection === "desc") {
        setSortColumn(null);
        setSortDirection(null);
      }
    } else {
      setSortColumn(colName);
      setSortDirection("asc");
    }
    setPage(0);
  };

  const processedData = useMemo(() => {
    let result = [...data];

    if (searchTerm.trim() !== "") {
      const term = searchTerm.toLowerCase();
      result = result.filter((row) =>
        Object.values(row).some((val) =>
          String(val ?? "").toLowerCase().includes(term)
        )
      );
    }

    Object.entries(columnFilters).forEach(([colName, filterObj]) => {
      if (!filterObj.val) return;
      const targetVal = filterObj.val.toLowerCase();

      result = result.filter((row) => {
        const raw = row[colName];
        if (raw === null || raw === undefined) return false;

        const strVal = String(raw).toLowerCase();
        const numVal = Number(raw);
        const targetNum = Number(targetVal);

        switch (filterObj.op) {
          case "contains":
            return strVal.includes(targetVal);
          case "equals":
            return strVal === targetVal;
          case "gt":
            return !isNaN(numVal) && !isNaN(targetNum) && numVal > targetNum;
          case "lt":
            return !isNaN(numVal) && !isNaN(targetNum) && numVal < targetNum;
          default:
            return true;
        }
      });
    });

    if (sortColumn && sortDirection) {
      const targetCol = columns.find((c) => c.name === sortColumn);
      result.sort((a, b) => {
        const valA = a[sortColumn];
        const valB = b[sortColumn];

        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;

        if (targetCol?.dataType === "number") {
          const numA = Number(valA) || 0;
          const numB = Number(valB) || 0;
          return sortDirection === "asc" ? numA - numB : numB - numA;
        }

        const strA = String(valA).toLowerCase();
        const strB = String(valB).toLowerCase();
        return sortDirection === "asc"
          ? strA.localeCompare(strB)
          : strB.localeCompare(strA);
      });
    }

    return result;
  }, [data, searchTerm, sortColumn, sortDirection, columns, columnFilters]);

  const totalPages = pageSize === -1 ? 1 : Math.ceil(processedData.length / pageSize);
  const paginatedData = useMemo(() => {
    if (pageSize === -1) return processedData;
    return processedData.slice(page * pageSize, (page + 1) * pageSize);
  }, [processedData, page, pageSize]);

  const commitCellEdit = (rowIdx: number, colKey: string) => {
    if (!onDataChange) return;
    const globalIdx = pageSize === -1 ? rowIdx : page * pageSize + rowIdx;
    const updated = [...data];
    const parsedNum = Number(cellEditVal);
    updated[globalIdx] = {
      ...updated[globalIdx],
      [colKey]: !isNaN(parsedNum) && cellEditVal.trim() !== "" ? parsedNum : cellEditVal,
    };
    onDataChange(updated);
    setEditingCell(null);
  };

  const handleAddCalculatedColumn = () => {
    if (!newColName.trim() || !formulaExpression.trim() || !onDataChange) return;

    try {
      const trimmedColName = newColName.trim();

      if (allColumnKeys.some((k) => k.toLowerCase() === trimmedColName.toLowerCase())) {
        alert(`A column named "${trimmedColName}" already exists.`);
        return;
      }

      let isResultNumeric = true;
      const sampleValues: any[] = [];
      const uniqueValues = new Set<any>();

      const updated = data.map((row, idx) => {
        let evaluatedExpr = formulaExpression;

        Object.keys(row).forEach((key) => {
          const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const regex = new RegExp(`\\[${escapedKey}\\]`, "gi");

          const val = row[key];
          let replacement = "0";

          if (val === null || val === undefined || String(val).trim() === "" || String(val).toLowerCase() === "nan") {
            replacement = "0";
          } else if (typeof val === "number") {
            replacement = String(val);
          } else {
            const parsed = Number(val);
            replacement = !isNaN(parsed) && String(val).trim() !== "" ? String(parsed) : JSON.stringify(String(val));
          }

          evaluatedExpr = evaluatedExpr.replace(regex, replacement);
        });

        // Safe evaluation
        const result = Function(`"use strict"; return (${evaluatedExpr})`)();

        if (typeof result !== "number" || isNaN(result)) {
          isResultNumeric = false;
        }
        const formattedResult =
          typeof result === "number" && !Number.isInteger(result)
            ? Number(result.toFixed(4))
            : result;
        if (formattedResult !== null && formattedResult !== undefined && String(formattedResult).trim() !== "") {
          uniqueValues.add(formattedResult);
        }
        if (idx < 5) {
          sampleValues.push(result);
        }

        return {
          ...row,
          [trimmedColName]: formattedResult,
        };
      });

      // 1. Update data
      onDataChange(updated);

      // 2. Update column metadata
      if (onColumnsChange) {
        const newMeta: ColumnMeta = {
          name: trimmedColName,
          dataType: isResultNumeric ? "number" : "string",
          variableType: isResultNumeric ? "continuous" : "discrete",
          uniqueCount: uniqueValues.size,
          sampleValues,
        };
        onColumnsChange([...columns, newMeta]);
      }

      // 3. Make column visible
      setVisibleColumns((prev) => [...prev, trimmedColName]);
      setShowFormulaModal(false);
      setNewColName("");
      setFormulaExpression("");
    } catch (err: any) {
      alert(`Invalid Formula syntax: ${err?.message || "Check your expression"}`);
    }
  };

  const handleApplyClean = () => {
    if (!onDataChange) return;

    if (cleanStrategy === "drop_null_rows") {
      const cleanedRows = data.filter((row) => {
        return !allColumnKeys.some((col) => {
          const v = row[col];
          return (
            v === null ||
            v === undefined ||
            String(v).trim() === "" ||
            String(v) === "-" ||
            String(v).toLowerCase() === "nan" ||
            String(v).toLowerCase() === "null"
          );
        });
      });
      onDataChange(cleanedRows);
      setShowCleaningModal(false);
      return;
    }

    const targetCols = cleanTargetCol === "__ALL__" ? allColumnKeys : [cleanTargetCol];
    const colReplacements: Record<string, any> = {};

    targetCols.forEach((col) => {
      const colMeta = columns.find((c) => c.name === col);
      const isNum = colMeta?.dataType === "number";

      // Calculate Mode
      const freqMap: Record<string, number> = {};
      data.forEach((r) => {
        const val = r[col];
        if (
          val !== null &&
          val !== undefined &&
          String(val).trim() !== "" &&
          String(val) !== "-" &&
          String(val).toLowerCase() !== "nan" &&
          String(val).toLowerCase() !== "null"
        ) {
          const str = String(val);
          freqMap[str] = (freqMap[str] || 0) + 1;
        }
      });

      let modeVal: any = isNum ? 0 : "Unknown";
      let highestCount = 0;
      Object.entries(freqMap).forEach(([k, count]) => {
        if (count > highestCount) {
          highestCount = count;
          modeVal = isNum ? Number(k) : k;
        }
      });

      if (cleanStrategy === "mean" || cleanStrategy === "median") {
        const nums = data
          .map((r) => Number(r[col]))
          .filter((v) => !isNaN(v) && v !== null);

        if (cleanStrategy === "mean") {
          colReplacements[col] = nums.length
            ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2))
            : modeVal;
        } else {
          const sorted = [...nums].sort((a, b) => a - b);
          colReplacements[col] = sorted.length
            ? sorted[Math.floor(sorted.length / 2)]
            : modeVal;
        }
      } else if (cleanStrategy === "mode") {
        colReplacements[col] = modeVal;
      } else if (cleanStrategy === "custom") {
        const parsed = Number(customFillVal);
        colReplacements[col] = isNum && !isNaN(parsed) && customFillVal.trim() !== "" ? parsed : customFillVal;
      } else if (cleanStrategy === "zero") {
        colReplacements[col] = isNum ? 0 : "0";
      } else if (cleanStrategy === "unknown") {
        colReplacements[col] = "Unknown";
      }
    });

    const updated = data.map((row) => {
      const newRow = { ...row };

      targetCols.forEach((col) => {
        const currentVal = newRow[col];
        const isNull =
          currentVal === null ||
          currentVal === undefined ||
          String(currentVal).trim() === "" ||
          String(currentVal) === "-" ||
          String(currentVal).toLowerCase() === "nan" ||
          String(currentVal).toLowerCase() === "null";

        if (cleanStrategy === "trim") {
          newRow[col] = String(currentVal ?? "").trim();
        } else if (cleanStrategy === "uppercase") {
          newRow[col] = String(currentVal ?? "").toUpperCase();
        } else if (cleanStrategy === "lowercase") {
          newRow[col] = String(currentVal ?? "").toLowerCase();
        } else if (isNull) {
          newRow[col] = colReplacements[col];
        }
      });

      return newRow;
    });

    onDataChange(updated);
    setShowCleaningModal(false);
  };

  const handleDeduplicate = () => {
    if (!onDataChange) return;
    const seen = new Set();
    const unique = data.filter((row) => {
      const serialized = JSON.stringify(row);
      if (seen.has(serialized)) return false;
      seen.add(serialized);
      return true;
    });
    onDataChange(unique);
    alert(`Deduplication complete. Removed ${data.length - unique.length} duplicate rows.`);
  };

  const handleDeleteSelected = () => {
    if (!onDataChange || selectedRows.size === 0) return;
    const updated = data.filter((_, idx) => !selectedRows.has(idx));
    onDataChange(updated);
    setSelectedRows(new Set());
  };

  const toggleSelectRow = (idx: number) => {
    const next = new Set(selectedRows);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setSelectedRows(next);
  };

  const toggleSelectAll = () => {
    if (selectedRows.size === paginatedData.length) {
      setSelectedRows(new Set());
    } else {
      const next = new Set<number>();
      paginatedData.forEach((_, i) => next.add(page * pageSize + i));
      setSelectedRows(next);
    }
  };

  const profileStats = useMemo(() => {
    if (!profilingCol) return null;
    const vals = data.map((r) => r[profilingCol]);
    const total = vals.length;
    const nulls = columnQualityMap[profilingCol] || 0;
    const unique = new Set(vals).size;
    const nums = vals.map(Number).filter((v) => !isNaN(v));
    const mean = nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2) : "N/A";
    const min = nums.length ? Math.min(...nums) : "N/A";
    const max = nums.length ? Math.max(...nums) : "N/A";

    return { total, nulls, unique, mean, min, max };
  }, [profilingCol, data, columnQualityMap]);

  const exportAsCSV = () => {
    if (!processedData.length) return;
    const activeCols = columns.filter((c) => visibleColumns.includes(c.name));
    const header = activeCols.map((c) => `"${c.name}"`).join(",");
    const rows = processedData.map((row) =>
      activeCols.map((c) => `"${String(row[c.name] ?? "").replace(/"/g, '""')}"`).join(",")
    );
    const csvContent = "data:text/csv;charset=utf-8," + [header, ...rows].join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `dataset_${Date.now()}.csv`;
    link.click();
  };

  const exportAsJSON = () => {
    if (!processedData.length) return;
    const activeData = processedData.map((row) => {
      const filteredRow: Record<string, any> = {};
      visibleColumns.forEach((c) => (filteredRow[c] = row[c]));
      return filteredRow;
    });
    const blob = new Blob([JSON.stringify(activeData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `dataset_${Date.now()}.json`;
    link.click();
  };

  const copyAsTSV = async () => {
    if (!processedData.length) return;
    const activeCols = columns.filter((c) => visibleColumns.includes(c.name));
    const header = activeCols.map((c) => c.name).join("\t");
    const rows = processedData.map((row) =>
      activeCols.map((c) => String(row[c.name] ?? "")).join("\t")
    );
    await navigator.clipboard.writeText([header, ...rows].join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getDataTypeIcon = (type: string) => {
    switch (type) {
      case "number":
        return <Hash className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />;
      case "date":
        return <Calendar className="w-3 h-3 text-amber-600 dark:text-amber-400" />;
      case "boolean":
        return <ToggleLeft className="w-3 h-3 text-purple-600 dark:text-purple-400" />;
      default:
        return <Type className="w-3 h-3 text-blue-600 dark:text-blue-400" />;
    }
  };

  const cardStyle = isDark
    ? "bg-slate-900 border-slate-800 text-slate-100 shadow-md"
    : "bg-white border-slate-200 text-slate-900 shadow-xs";

  const formSelectClass = isDark
    ? "w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white font-semibold outline-hidden [&>option]:bg-slate-800 [&>option]:text-white cursor-pointer"
    : "w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold outline-hidden [&>option]:bg-white [&>option]:text-slate-900 cursor-pointer";

  const formInputClass = isDark
    ? "w-full text-xs p-2.5 rounded-xl border border-slate-700 bg-slate-800 text-white font-semibold outline-hidden placeholder-slate-500 focus:border-blue-500"
    : "w-full text-xs p-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 font-semibold outline-hidden placeholder-slate-400 focus:border-blue-500";

  return (
    <div className={`rounded-2xl border transition-all overflow-hidden flex flex-col ${cardStyle}`}>
      {/* Header Toolbar */}
      <div
        className={`p-4 border-b flex flex-wrap items-center justify-between gap-4 ${
          isDark ? "border-slate-800 bg-slate-900" : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="flex items-center gap-2">
            <div
              className={`p-2 rounded-lg border ${
                isDark
                  ? "bg-blue-950/60 border-blue-800/60 text-blue-400"
                  : "bg-blue-50 border-blue-200 text-blue-600"
              }`}
            >
              <Table className="w-4 h-4" />
            </div>
            <div>
              <span className={`text-xs font-bold block ${isDark ? "text-white" : "text-slate-900"}`}>
                Power Data Studio
              </span>
              <span className={`text-[11px] font-semibold ${isDark ? "text-slate-400" : "text-slate-600"}`}>
                {processedData.length.toLocaleString()} matching rows
              </span>
            </div>
          </div>

          <div className="relative flex-1 max-w-sm min-w-[180px]">
            <Search
              className={`w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 ${
                isDark ? "text-slate-400" : "text-slate-500"
              }`}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(0);
              }}
              placeholder="Search table..."
              className={`w-full text-xs pl-9 pr-3 py-1.5 rounded-xl border outline-hidden transition font-medium ${
                isDark
                  ? "bg-slate-800 border-slate-700 text-white placeholder-slate-500 focus:border-blue-500"
                  : "bg-slate-50 border-slate-300 text-slate-900 placeholder-slate-500 focus:border-blue-500 focus:bg-white"
              }`}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowFormulaModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Calculated Column</span>
          </button>

          <button
            onClick={() => {
              const firstDirty = allColumnKeys.find((k) => (columnQualityMap[k] || 0) > 0);
              setCleanTargetCol(firstDirty || "__ALL__");
              setShowCleaningModal(true);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isDark
                ? "border-slate-700 hover:bg-slate-800 text-slate-200"
                : "border-slate-300 hover:bg-slate-100 text-slate-800 bg-white"
            }`}
          >
            <Wand2 className="w-3.5 h-3.5 text-purple-500" />
            <span>Clean / Fill Nulls</span>
          </button>

          <button
            onClick={handleDeduplicate}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isDark
                ? "border-slate-700 hover:bg-slate-800 text-slate-200"
                : "border-slate-300 hover:bg-slate-100 text-slate-800 bg-white"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Deduplicate</span>
          </button>

          {selectedRows.size > 0 && (
            <button
              onClick={handleDeleteSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete ({selectedRows.size})</span>
            </button>
          )}

          <div className="relative">
            <button
              onClick={() => setShowColMenu(!showColMenu)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
                isDark
                  ? "border-slate-700 hover:bg-slate-800 text-slate-200"
                  : "border-slate-300 hover:bg-slate-100 text-slate-800 bg-white"
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Cols ({visibleColumns.length})</span>
            </button>

            {showColMenu && (
              <div
                className={`absolute right-0 mt-2 w-56 rounded-2xl border shadow-xl z-50 p-3 space-y-2 ${
                  isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
                }`}
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 text-xs font-bold">
                  <span>Show / Hide Columns</span>
                  <button
                    onClick={() => setVisibleColumns(allColumnKeys)}
                    className="text-[10px] text-blue-600 hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
                <div className="max-h-56 overflow-y-auto space-y-1">
                  {allColumnKeys.map((colName) => (
                    <label
                      key={colName}
                      className="flex items-center gap-2 p-1.5 rounded-lg text-xs font-semibold cursor-pointer select-none"
                    >
                      <input
                        type="checkbox"
                        checked={visibleColumns.includes(colName)}
                        onChange={() => {
                          if (visibleColumns.includes(colName)) {
                            if (visibleColumns.length > 1) {
                              setVisibleColumns(visibleColumns.filter((c) => c !== colName));
                            }
                          } else {
                            setVisibleColumns([...visibleColumns, colName]);
                          }
                        }}
                        className="rounded-sm accent-blue-600 cursor-pointer"
                      />
                      <span className="truncate">{colName}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={copyAsTSV}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isDark
                ? "border-slate-700 hover:bg-slate-800 text-slate-200"
                : "border-slate-300 hover:bg-slate-100 text-slate-800 bg-white"
            }`}
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? "Copied" : "TSV"}</span>
          </button>

          <button
            onClick={exportAsCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            onClick={exportAsJSON}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${
              isDark
                ? "border-slate-700 hover:bg-slate-800 text-slate-200"
                : "border-slate-300 hover:bg-slate-100 text-slate-800 bg-white"
            }`}
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Main Data Grid */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className={isDark ? "bg-slate-950" : "bg-slate-100"}>
              <th className="p-3 w-8 border-b border-slate-300 dark:border-slate-800 text-center">
                <input
                  type="checkbox"
                  checked={selectedRows.size === paginatedData.length && paginatedData.length > 0}
                  onChange={toggleSelectAll}
                  className="accent-blue-600 cursor-pointer"
                />
              </th>

              {allColumnKeys
                .filter((colName) => visibleColumns.includes(colName))
                .map((colName) => {
                  const colMeta = columns.find((c) => c.name === colName);
                  const isSorted = sortColumn === colName;
                  const hasFilter = Boolean(columnFilters[colName]?.val);

                  return (
                    <th
                      key={colName}
                      className={`px-4 py-3.5 font-extrabold border-b uppercase tracking-wider text-[11px] select-none transition ${
                        isDark ? "border-slate-800 text-slate-200" : "border-slate-300 text-slate-900"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div
                          onClick={() => handleSort(colName)}
                          className="flex items-center gap-1.5 truncate cursor-pointer hover:underline"
                        >
                          {getDataTypeIcon(colMeta?.dataType || "string")}
                          <span className="truncate">{colName}</span>
                          {isSorted && sortDirection === "asc" ? (
                            <ArrowUp className="w-3.5 h-3.5 text-blue-600 font-bold" />
                          ) : isSorted && sortDirection === "desc" ? (
                            <ArrowDown className="w-3.5 h-3.5 text-blue-600 font-bold" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-30" />
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() =>
                              setActiveFilterCol(activeFilterCol === colName ? null : colName)
                            }
                            title="Filter Column"
                            className={`p-1 rounded transition cursor-pointer ${
                              hasFilter
                                ? "bg-blue-600 text-white"
                                : "text-slate-400 hover:text-slate-600 dark:hover:text-white"
                            }`}
                          >
                            <Filter className="w-3 h-3" />
                          </button>

                          <button
                            onClick={() =>
                              setProfilingCol(profilingCol === colName ? null : colName)
                            }
                            title="Column Statistics Profiler"
                            className="p-1 text-slate-400 hover:text-blue-500 transition cursor-pointer"
                          >
                            <BarChart2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {activeFilterCol === colName && (
                        <div
                          className={`mt-2 p-2.5 rounded-xl border shadow-lg font-normal text-xs normal-case space-y-2 ${
                            isDark ? "bg-slate-900 border-slate-700 text-white" : "bg-white border-slate-300 text-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            <select
                              value={columnFilters[colName]?.op || "contains"}
                              onChange={(e) =>
                                setColumnFilters({
                                  ...columnFilters,
                                  [colName]: {
                                    op: e.target.value,
                                    val: columnFilters[colName]?.val || "",
                                  },
                                })
                              }
                              className={`text-[11px] p-1 border rounded cursor-pointer ${
                                isDark
                                  ? "bg-slate-800 border-slate-700 text-white [&>option]:bg-slate-800 [&>option]:text-white"
                                  : "bg-white border-slate-300 text-slate-900 [&>option]:bg-white [&>option]:text-slate-900"
                              }`}
                            >
                              <option value="contains">Contains</option>
                              <option value="equals">Equals</option>
                              <option value="gt">Greater Than (&gt;)</option>
                              <option value="lt">Less Than (&lt;)</option>
                            </select>
                            <input
                              type="text"
                              placeholder="Value..."
                              value={columnFilters[colName]?.val || ""}
                              onChange={(e) =>
                                setColumnFilters({
                                  ...columnFilters,
                                  [colName]: {
                                    op: columnFilters[colName]?.op || "contains",
                                    val: e.target.value,
                                  },
                                })
                              }
                              className={`text-[11px] p-1 border rounded w-24 ${
                                isDark
                                  ? "bg-slate-800 border-slate-700 text-white"
                                  : "bg-white border-slate-300 text-slate-900"
                              }`}
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              onClick={() => {
                                const next = { ...columnFilters };
                                delete next[colName];
                                setColumnFilters(next);
                                setActiveFilterCol(null);
                              }}
                              className="text-[10px] text-rose-500 hover:underline cursor-pointer"
                            >
                              Clear Filter
                            </button>
                          </div>
                        </div>
                      )}
                    </th>
                  );
                })}
            </tr>
          </thead>

          <tbody className={`divide-y font-semibold ${isDark ? "divide-slate-800 text-slate-100" : "divide-slate-200 text-slate-900"}`}>
            {paginatedData.length === 0 ? (
              <tr>
                <td
                  colSpan={visibleColumns.length + 1}
                  className="px-4 py-12 text-center text-xs font-bold text-slate-500"
                >
                  No matching records found.
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIdx) => {
                const globalRowIdx = page * pageSize + rowIdx;
                const isSelected = selectedRows.has(globalRowIdx);

                return (
                  <tr
                    key={rowIdx}
                    className={`transition-colors ${
                      isSelected
                        ? "bg-blue-50 dark:bg-blue-950/40"
                        : isDark
                        ? "hover:bg-slate-800/60"
                        : "hover:bg-blue-50/50"
                    }`}
                  >
                    <td className="p-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectRow(globalRowIdx)}
                        className="accent-blue-600 cursor-pointer"
                      />
                    </td>

                    {allColumnKeys
                      .filter((colName) => visibleColumns.includes(colName))
                      .map((colName) => {
                        const colMeta = columns.find((c) => c.name === colName);
                        const rawVal = row[colName];
                        const isNumeric = colMeta?.dataType === "number";
                        const numVal = Number(rawVal);
                        const maxVal = columnMaxValues[colName] || 1;
                        const percent =
                          isNumeric && !isNaN(numVal) && numVal > 0
                            ? Math.min(100, Math.round((numVal / maxVal) * 100))
                            : 0;

                        const isEditing =
                          editingCell?.rowIdx === rowIdx && editingCell?.colKey === colName;

                        return (
                          <td
                            key={colName}
                            onDoubleClick={() => {
                              setEditingCell({ rowIdx, colKey: colName });
                              setCellEditVal(String(rawVal ?? ""));
                            }}
                            className="px-4 py-3 relative truncate max-w-[240px] group cursor-text"
                          >
                            {isNumeric && percent > 0 && !isEditing && (
                              <div
                                style={{ width: `${percent}%` }}
                                className={`absolute left-0 bottom-0 top-0 pointer-events-none transition-all duration-300 ${
                                  isDark ? "bg-blue-500/20" : "bg-blue-100/70"
                                }`}
                              />
                            )}

                            {isEditing ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  autoFocus
                                  value={cellEditVal}
                                  onChange={(e) => setCellEditVal(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") commitCellEdit(rowIdx, colName);
                                    if (e.key === "Escape") setEditingCell(null);
                                  }}
                                  className="w-full text-xs p-1 border rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white outline-hidden border-blue-500"
                                />
                                <button
                                  onClick={() => commitCellEdit(rowIdx, colName)}
                                  className="p-1 text-emerald-600 hover:bg-emerald-50 rounded cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center justify-between relative z-10">
                                <span className="truncate">
                                  {rawVal !== undefined && rawVal !== null ? String(rawVal) : "-"}
                                </span>
                                <Edit2 className="w-2.5 h-2.5 opacity-0 group-hover:opacity-40 text-slate-400 ml-1" />
                              </div>
                            )}
                          </td>
                        );
                      })}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div
        className={`px-5 py-3.5 border-t flex flex-wrap items-center justify-between gap-4 text-xs font-bold ${
          isDark ? "border-slate-800 bg-slate-950 text-slate-300" : "border-slate-200 bg-slate-100 text-slate-800"
        }`}
      >
        <div className="flex items-center gap-2">
          <span>Show:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(0);
            }}
            className={`text-xs font-bold px-2 py-1 rounded-lg border outline-hidden cursor-pointer ${
              isDark
                ? "bg-slate-800 border-slate-700 text-white [&>option]:bg-slate-800 [&>option]:text-white"
                : "bg-white border-slate-300 text-slate-900 [&>option]:bg-white [&>option]:text-slate-900"
            }`}
          >
            <option value={10}>10 rows</option>
            <option value={25}>25 rows</option>
            <option value={50}>50 rows</option>
            <option value={100}>100 rows</option>
            <option value={-1}>Show All</option>
          </select>
          <span className="hidden sm:inline">
            | Showing {paginatedData.length ? page * (pageSize === -1 ? paginatedData.length : pageSize) + 1 : 0} to{" "}
            {Math.min((page + 1) * (pageSize === -1 ? paginatedData.length : pageSize), processedData.length)} of{" "}
            {processedData.length} records
          </span>
        </div>

        {pageSize !== -1 && totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              disabled={page === 0}
              onClick={() => setPage(0)}
              className="p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-30"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={page === 0}
              onClick={() => setPage((prev) => Math.max(0, prev - 1))}
              className="p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-30"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-extrabold">
              {page + 1} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage((prev) => Math.min(totalPages - 1, prev + 1))}
              className="p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-30"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage(totalPages - 1)}
              className="p-1.5 rounded-lg border transition cursor-pointer disabled:opacity-30"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Modal: Calculated Column */}
      {showFormulaModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-4 ${
              isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-500" /> Add Calculated Column
              </h3>
              <button onClick={() => setShowFormulaModal(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                New Column Name
              </label>
              <input
                type="text"
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="e.g. TotalFareWithTax"
                className={formInputClass}
              />
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Formula Expression
              </label>
              <input
                type="text"
                value={formulaExpression}
                onChange={(e) => setFormulaExpression(e.target.value)}
                placeholder="e.g. [Fare] * 1.18"
                className={formInputClass}
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Wrap column headers in square brackets like <code>[Age] + 10</code>. Case-insensitive.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowFormulaModal(false)}
                className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleAddCalculatedColumn}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
              >
                Create Column
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Data Cleaning & Imputation */}
      {showCleaningModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div
            className={`w-full max-w-md p-6 rounded-3xl border shadow-2xl space-y-4 ${
              isDark ? "bg-slate-900 border-slate-800 text-white" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-purple-500" /> Clean &amp; Transform Data
              </h3>
              <button onClick={() => setShowCleaningModal(false)} className="cursor-pointer">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Target Scope
              </label>

              <select
                value={cleanTargetCol}
                onChange={(e) => setCleanTargetCol(e.target.value)}
                className={formSelectClass}
              >
                <option value="__ALL__">
                  All Columns ({Object.values(columnQualityMap).reduce((a, b) => a + b, 0)} total nulls)
                </option>
                {allColumnKeys.map((colName) => {
                  const nullCount = columnQualityMap[colName] || 0;
                  return (
                    <option key={colName} value={colName}>
                      {colName} {nullCount > 0 ? `(${nullCount} nulls)` : `(Clean)`}
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Transformation / Imputation Strategy
              </label>
              <select
                value={cleanStrategy}
                onChange={(e) => setCleanStrategy(e.target.value)}
                className={formSelectClass}
              >
                <option value="mode">Auto-Fill Nulls with Mode (Most Frequent Item)</option>

                {(isTargetColNumeric || cleanTargetCol === "__ALL__") && (
                  <>
                    <option value="mean">Fill Nulls with Column Mean (Numeric)</option>
                    <option value="median">Fill Nulls with Column Median (Numeric)</option>
                    <option value="zero">Fill Nulls with 0</option>
                  </>
                )}

                <option value="unknown">Fill Nulls with "Unknown"</option>
                <option value="custom">Fill Nulls with Custom Literal Value...</option>
                <option value="drop_null_rows">Drop All Rows Containing Any Null</option>
                <option value="trim">Strip Leading &amp; Trailing Whitespace</option>
                <option value="uppercase">Convert Strings to UPPERCASE</option>
                <option value="lowercase">Convert Strings to lowercase</option>
              </select>
            </div>

            {cleanStrategy === "custom" && (
              <div>
                <label className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                  Custom Replacement Value
                </label>
                <input
                  type="text"
                  value={customFillVal}
                  onChange={(e) => setCustomFillVal(e.target.value)}
                  placeholder="e.g. S or Not Provided"
                  className={formInputClass}
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowCleaningModal(false)}
                className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleApplyClean}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold cursor-pointer transition shadow-xs"
              >
                Apply Transform
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Profiling Drawer */}
      {profilingCol && profileStats && (
        <div className="fixed bottom-6 right-6 w-80 p-5 rounded-3xl border shadow-2xl z-50 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <span className="text-xs font-black uppercase text-blue-500">
              Profile: {profilingCol}
            </span>
            <button onClick={() => setProfilingCol(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 text-xs">
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Total Entries</span>
              <span className="font-black">{profileStats.total}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Null Count</span>
              <span className="font-black text-rose-500">{profileStats.nulls}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Distinct Values</span>
              <span className="font-black">{profileStats.unique}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Mean Average</span>
              <span className="font-black">{profileStats.mean}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Min Floor</span>
              <span className="font-black">{profileStats.min}</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 font-bold block">Max Peak</span>
              <span className="font-black">{profileStats.max}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};