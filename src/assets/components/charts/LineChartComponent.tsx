import React from "react";
import {
  LineChart,
  Line,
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

export const LineChartComponent: React.FC<Props> = ({ data, xAxis, yAxis }) => (
  <ResponsiveContainer width="100%" height="100%">
    <LineChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
      <XAxis dataKey={xAxis} stroke="#64748b" fontSize={12} />
      <YAxis stroke="#64748b" fontSize={12} />
      <Tooltip />
      <Legend />
      <Line type="monotone" dataKey={yAxis} stroke="#4f46e5" strokeWidth={3} dot={{ r: 4 }} />
    </LineChart>
  </ResponsiveContainer>
);