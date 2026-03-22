"use client";

import { useEffect, useRef, useState } from "react";
import {
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type VendorRiskChartProps = {
  status: "Safe" | "Warning" | "Critical";
  history: Array<{ point: number; risk: number }>;
};

export function VendorRiskChart({ status, history }: VendorRiskChartProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const node = hostRef.current;
    if (!node) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) {
        return;
      }
      const nextWidth = Math.floor(entry.contentRect.width);
      if (nextWidth > 0) {
        setWidth(nextWidth);
      }
    });

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const chartHeight = 72;

  return (
    <div ref={hostRef} className="h-full w-full min-w-0">
      {width > 0 ? (
        <LineChart width={width} height={chartHeight} data={history}>
          <XAxis dataKey="point" hide />
          <YAxis hide domain={[0, 100]} />
          <Tooltip
            contentStyle={{
              backgroundColor: "#0f172a",
              borderColor: "#334155",
              borderRadius: "0.5rem",
            }}
            labelStyle={{ color: "#cbd5e1" }}
            itemStyle={{ color: "#e2e8f0" }}
          />
          <Line
            type="monotone"
            dataKey="risk"
            stroke={
              status === "Critical"
                ? "#fb7185"
                : status === "Warning"
                  ? "#f59e0b"
                  : "#10b981"
            }
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      ) : (
        <div className="h-[72px] w-full rounded-md bg-slate-900/40" />
      )}
    </div>
  );
}
