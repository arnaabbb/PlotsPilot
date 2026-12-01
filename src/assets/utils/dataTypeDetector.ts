import type { CSVRow, ColumnMeta, VariableType } from "../types";

/**
 * Checks if a value can be parsed into a valid Date object.
 */
function isDateString(value: any): boolean {
  if (typeof value !== "string" || !value.trim()) return false;

  // Avoid treating small integers/years or plain numbers as dates
  if (!isNaN(Number(value))) return false;

  // Basic regex check for common date formats (YYYY-MM-DD, DD/MM/YYYY, ISO strings, etc.)
  const dateRegex = /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/;
  if (!dateRegex.test(value) && isNaN(Date.parse(value))) {
    return false;
  }

  const parsed = new Date(value);
  return !isNaN(parsed.getTime());
}

/**
 * Infers column data types and variable classifications (continuous vs discrete)
 * by sampling rows across the dataset.
 */
export function inferColumnMetadata(data: CSVRow[]): ColumnMeta[] {
  if (!data || data.length === 0) return [];

  const sampleSize = Math.min(data.length, 100);
  const sampleRows = data.slice(0, sampleSize);
  const columnNames = Object.keys(data[0] || {});

  return columnNames.map((colName) => {
    let numberCount = 0;
    let booleanCount = 0;
    let dateCount = 0;
    let stringCount = 0;
    let nonNullCount = 0;
    const sampleValues: any[] = [];
    const uniqueValues = new Set<any>();

    sampleRows.forEach((row) => {
      const val = row[colName];

      if (val !== null && val !== undefined && String(val).trim() !== "") {
        nonNullCount++;
        uniqueValues.add(val);

        if (sampleValues.length < 5) {
          sampleValues.push(val);
        }

        if (typeof val === "boolean" || val === "true" || val === "false") {
          booleanCount++;
        } else if (typeof val === "number" || (!isNaN(Number(val)) && !isNaN(parseFloat(String(val))))) {
          numberCount++;
        } else if (isDateString(val)) {
          dateCount++;
        } else {
          stringCount++;
        }
      }
    });

    // Determine the dominant data type
    let dataType: "string" | "number" | "date" | "boolean" = "string";

    if (nonNullCount > 0) {
      if (numberCount / nonNullCount >= 0.7) {
        dataType = "number";
      } else if (booleanCount / nonNullCount >= 0.7) {
        dataType = "boolean";
      } else if (dateCount / nonNullCount >= 0.7) {
        dataType = "date";
      } else {
        dataType = "string";
      }
    }

    // Determine continuous vs discrete variable classification
    let variableType: VariableType = "discrete";

    if (dataType === "number") {
      // Numbers with high cardinality are continuous; low cardinality (e.g. 0/1 binary flags) act as discrete
      const distinctRatio = uniqueValues.size / Math.max(nonNullCount, 1);
      if (uniqueValues.size > 10 || distinctRatio > 0.3) {
        variableType = "continuous";
      } else {
        variableType = "discrete";
      }
    } else {
      variableType = "discrete";
    }

    return {
      name: colName,
      dataType,
      variableType,
      uniqueCount: uniqueValues.size,
      sampleValues,
    };
  });
}