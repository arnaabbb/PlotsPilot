import type { CSVRow, DataBin } from "../types";

/**
 * Groups continuous numeric data into equal-width bins for histogram visualization.
 */
export const createContinuousBins = (
  data: CSVRow[],
  columnName: string,
  binCount: number = 8
): DataBin[] => {
  const values = data
    .map((row) => Number(row[columnName]))
    .filter((v) => !isNaN(v) && v !== null && v !== undefined);

  if (values.length === 0) return [];

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min;

  if (range === 0) {
    return [{ range: `${min}`, count: values.length, binStart: min, binEnd: max }];
  }

  const step = range / binCount;
  const bins: DataBin[] = Array.from({ length: binCount }, (_, i) => {
    const binStart = min + i * step;
    const binEnd = binStart + step;
    return {
      range: `${binStart.toFixed(1)} - ${binEnd.toFixed(1)}`,
      binStart,
      binEnd,
      count: 0,
    };
  });

  values.forEach((val) => {
    const binIndex = Math.min(
      Math.floor((val - min) / step),
      binCount - 1
    );
    if (bins[binIndex]) {
      bins[binIndex].count += 1;
    }
  });

  return bins;
};