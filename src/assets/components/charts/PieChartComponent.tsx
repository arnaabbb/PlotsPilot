import React from "react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import type { CSVRow } from "../../types";

const PALETTE = ["#4f46e5", "#06b6d4", "#10b981", "#f59e0b", "#ec4899", "#8b5cf6"];

interface Props {
  data: CSVRow[];
  xAxis: string;
  yAxis: string;
}

export const PieChartComponent: React.FC<Props> = ({ data, xAxis, yAxis }) => (
  <ResponsiveContainer width="100%" height="100%">
    <PieChart>
      <Tooltip />
      <Legend />
      <Pie
        data={data.slice(0, 10)}
        dataKey={yAxis}
        nameKey={xAxis}
        cx="50%"
        cy="50%"
        outerRadius={110}
        innerRadius={50}
        paddingAngle={3}
      >
        {data.slice(0, 10).map((_, index) => (
          <Cell key={`cell-${index}`} fill={PALETTE[index % PALETTE.length]} />
        ))}
      </Pie>
    </PieChart>
  </ResponsiveContainer>
);