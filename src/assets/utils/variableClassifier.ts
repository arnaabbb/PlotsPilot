import type { ColumnDataType, ColumnMeta, CSVRow, VariableType } from "../types";

export const analyzeColumnVariables = (
  data: CSVRow[],
  headers: string[]
): ColumnMeta[] => {
  const rowCount = data.length;
  if (rowCount === 0) return [];

  return headers.map((header) => {
    const rawValues = data
      .map((row) => row[header])
      .filter((v) => v !== null && v !== undefined && v !== "");

    const uniqueValues = new Set(rawValues);
    const uniqueCount = uniqueValues.size;

    // Numeric check
    const isAllNumeric =
      rawValues.length > 0 &&
      rawValues.every((val) => typeof val === "number" && !isNaN(val));

    // Date check
    const isDate =
      !isAllNumeric &&
      rawValues.some(
        (val) =>
          typeof val === "string" &&
          !isNaN(Date.parse(val)) &&
          isNaN(Number(val))
      );

    // Boolean check (safely handling string representations or booleans without ts(2367) error)
    const isBoolean =
      rawValues.length > 0 &&
      rawValues.every((val) => {
        const strVal = String(val).trim().toLowerCase();
        return strVal === "true" || strVal === "false" || strVal === "1" || strVal === "0";
      });

    let dataType: ColumnDataType = "string";
    if (isAllNumeric) dataType = "number";
    else if (isDate) dataType = "date";
    else if (isBoolean) dataType = "boolean";

    let variableType: VariableType = "discrete";
    let min: number | undefined;
    let max: number | undefined;

    if (dataType === "number") {
      const numericVals = rawValues as number[];
      min = Math.min(...numericVals);
      max = Math.max(...numericVals);

      const hasFloats = numericVals.some((v) => !Number.isInteger(v));
      const cardinalityRatio = uniqueCount / rowCount;

      // Continuous if it contains decimals, has high uniqueness, or large spread
      if (hasFloats || uniqueCount > 15 || (rowCount > 50 && cardinalityRatio > 0.1)) {
        variableType = "continuous";
      } else {
        variableType = "discrete";
      }
    } else {
      variableType = "discrete";
    }

    return {
      name: header,
      dataType,
      variableType,
      uniqueCount,
      min,
      max,
      sampleValues: rawValues.slice(0, 5),
    };
  });
};