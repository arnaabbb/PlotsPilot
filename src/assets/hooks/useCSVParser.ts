import { useState } from "react";
import Papa from "papaparse";
import type { CSVRow, ColumnMeta, VariableType } from "../types";

function isDateString(value: any): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  if (!isNaN(Number(value))) return false;
  const dateRegex = /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/;
  if (!dateRegex.test(value) && isNaN(Date.parse(value))) return false;
  const parsed = new Date(value);
  return !isNaN(parsed.getTime());
}

function inferColumnMetadata(data: CSVRow[]): ColumnMeta[] {
  if (!data || data.length === 0) return [];
  const sampleRows = data.slice(0, 100);
  const columnNames = Object.keys(data[0] || {}).filter(
    (k) => k && k.trim() !== "" && !k.toLowerCase().startsWith("unnamed:") && k.trim() !== "#"
  );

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
        if (sampleValues.length < 5) sampleValues.push(val);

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

    let dataType: "string" | "number" | "date" | "boolean" = "string";
    if (nonNullCount > 0) {
      if (numberCount / nonNullCount >= 0.7) dataType = "number";
      else if (booleanCount / nonNullCount >= 0.7) dataType = "boolean";
      else if (dateCount / nonNullCount >= 0.7) dataType = "date";
      else dataType = "string";
    }

    let variableType: VariableType = "discrete";
    if (dataType === "number") {
      const distinctRatio = uniqueValues.size / Math.max(nonNullCount, 1);
      variableType = uniqueValues.size > 10 || distinctRatio > 0.3 ? "continuous" : "discrete";
    }

    return { name: colName, dataType, variableType, uniqueCount: uniqueValues.size, sampleValues };
  });
}

const SAMPLE_SAAS = `Month,MRR,NewUsers,ChurnRate,SatisfactionRating
Jan,12500,450,2.1,4.5
Feb,15400,560,1.8,4.6
Mar,19800,720,1.5,4.7
Apr,24200,890,1.4,4.8
May,31000,1150,1.2,4.9
Jun,39500,1420,0.9,5.0
Jul,46800,1680,0.8,5.0
Aug,53400,1920,0.7,4.9`;

const SAMPLE_TITANIC = `PassengerId,Survived,Pclass,Name,Sex,Age,SibSp,Parch,Fare,Embarked
1,0,3,"Braund, Mr. Owen Harris",male,22,1,0,7.25,S
2,1,1,"Cumings, Mrs. John Bradley",female,38,1,0,71.28,C
3,1,3,"Heikkinen, Miss. Laina",female,26,0,0,7.92,S
4,1,1,"Futrelle, Mrs. Jacques Heath",female,35,1,0,53.10,S
5,0,3,"Allen, Mr. William Henry",male,35,0,0,8.05,S
6,0,3,"Moran, Mr. James",male,,0,0,8.45,Q
7,0,1,"McCarthy, Mr. Timothy J",male,54,0,0,51.86,S
8,0,3,"Palsson, Master. Gosta Leonard",male,2,3,1,21.07,S
9,1,3,"Johnson, Mrs. Oscar W",female,27,0,2,11.13,S
10,1,2,"Nasser, Mrs. Nicholas",female,14,1,0,30.07,C
11,1,3,"Sandstrom, Miss. Marguerite Rut",female,4,1,1,16.70,S
12,1,1,"Bonnell, Miss. Elizabeth",female,58,0,0,26.55,S
13,0,3,"Saundercock, Mr. William Henry",male,20,0,0,8.05,S
14,0,3,"Vestrom, Miss. Hulda Amanda Adolfina",female,14,0,0,7.85,S
15,1,2,"Hewlett, Mrs.",female,55,0,0,16.00,S
16,0,3,"Rice, Master. Eugene",male,2,4,1,29.12,Q
17,1,2,"Williams, Mr. Charles Eugene",male,,0,0,13.00,S
18,0,3,"Vander Planke, Mrs. Julius",female,31,1,0,18.00,S
19,1,3,"Masselmani, Mrs. Fatima",female,,0,0,7.22,C`;

const SAMPLE_CRYPTO = `Date,Bitcoin,Ethereum,Solana,VolumeUSD
2024-01-01,42200.50,2280.10,98.50,14200000
2024-01-02,43150.00,2345.80,104.20,18900000
2024-01-03,42800.25,2310.40,101.80,16400000
2024-01-04,44100.80,2420.60,109.40,21300000
2024-01-05,43900.00,2390.00,106.10,17500000
2024-01-06,45300.75,2510.30,114.70,24600000
2024-01-07,46800.00,2640.50,122.90,29800000
2024-01-08,46100.20,2590.10,119.30,22100000`;

const SAMPLE_HR = `Department,Headcount,AvgSalary,PerformanceScore,AttritionRate
Engineering,140,128000,4.6,3.2
Product,35,115000,4.4,4.1
Sales,85,92000,4.1,8.5
Marketing,45,86000,4.3,6.2
Design,25,98000,4.7,2.8
Operations,60,74000,3.9,9.4
CustomerSupport,50,58000,4.2,11.2`;

export function useCSVParser() {
  const [data, setData] = useState<CSVRow[]>([]);
  const [columns, setColumns] = useState<ColumnMeta[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);

  const processParsedData = (parsedRows: CSVRow[], name: string) => {
    if (!parsedRows || parsedRows.length === 0) {
      setError("Parsed dataset contains no valid records.");
      return;
    }
    const detectedMeta = inferColumnMetadata(parsedRows);
    setData(parsedRows);
    setColumns(detectedMeta);
    setFileName(name);
    setError(null);

    // Save lightweight session metadata for quick resume
    try {
      localStorage.setItem(
        "plotspilot_last_session",
        JSON.stringify({
          fileName: name,
          rowCount: parsedRows.length,
          savedAt: new Date().toISOString(),
        })
      );
    } catch {
      // Ignore storage errors
    }
  };

  const parseFile = (file: File) => {
    setError(null);
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        processParsedData(results.data as CSVRow[], file.name);
      },
      error: (err) => {
        setError(`Failed to parse CSV file: ${err.message}`);
      },
    });
  };

  const parseRawText = (text: string, customName = "pasted_data.csv") => {
    setError(null);
    if (!text.trim()) {
      setError("Input cannot be empty.");
      return;
    }
    Papa.parse(text, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        processParsedData(results.data as CSVRow[], customName);
      },
      error: (err : Error) => {
        setError(`Failed to parse text: ${err.message}`);
      },
    });
  };

  const parseRemoteURL = async (url: string) => {
    setError(null);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP Error: ${response.status}`);
      const text = await response.text();
      const extractedName = url.split("/").pop() || "remote_dataset.csv";
      parseRawText(text, extractedName);
    } catch (err: any) {
      setError(`Failed to fetch CSV from URL: ${err.message}. Ensure the URL allows CORS.`);
    }
  };

  const loadSampleData = (key: "saas" | "titanic" | "crypto" | "hr" = "saas") => {
    switch (key) {
      case "titanic":
        Papa.parse(SAMPLE_TITANIC, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (res) => processParsedData(res.data as CSVRow[], "titanic_passengers.csv"),
        });
        break;
      case "crypto":
        Papa.parse(SAMPLE_CRYPTO, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (res) => processParsedData(res.data as CSVRow[], "crypto_trends_2024.csv"),
        });
        break;
      case "hr":
        Papa.parse(SAMPLE_HR, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (res) => processParsedData(res.data as CSVRow[], "hr_department_metrics.csv"),
        });
        break;
      case "saas":
      default:
        Papa.parse(SAMPLE_SAAS, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (res) => processParsedData(res.data as CSVRow[], "saas_revenue_metrics.csv"),
        });
        break;
    }
  };

  return {
    data,
    setData,
    columns,
    setColumns,
    fileName,
    error,
    parseFile,
    parseRawText,
    parseRemoteURL,
    loadSampleData,
  };
}