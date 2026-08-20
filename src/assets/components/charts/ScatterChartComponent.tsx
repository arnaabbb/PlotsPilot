import React from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";
import type { CSVRow } from "../../types";

interface Props {
  data: CSVRow[];
  xAxis: string;
  yAxis: string;
}

export const ScatterChartComponent: React.FC<Props> = ({ data, xAxis, yAxis }) => (
  <ResponsiveContainer width="100%" height="100%">
    <ScatterChart margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
      <XAxis dataKey={xAxis} type="number" stroke="#64748b" fontSize={12} />
      <YAxis dataKey={yAxis} stroke="#64748b" fontSize={12} />
      <Tooltip cursor={{ strokeDasharray: "3 3" }} />
      <Legend />
      <Scatter name="Points" data={data} fill="#4f46e5" />
    </ScatterChart>
  </ResponsiveContainer>
);