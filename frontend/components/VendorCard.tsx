"use client";

import dynamic from "next/dynamic";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { Vendor } from "@/types/risk";

const VendorRiskChart = dynamic(
  () => import("@/components/VendorRiskChart").then((mod) => mod.VendorRiskChart),
  {
    ssr: false,
    loading: () => <div className="h-full w-full rounded-lg bg-slate-800/60" />,
  }
);

type VendorCardProps = {
  vendor: Vendor;
  onGenerateInquiry: (vendor: Vendor) => void;
};

const STATUS_STYLES: Record<Vendor["status"], string> = {
  Safe: "text-emerald-300 border-emerald-500/40 bg-emerald-500/10",
  Warning: "text-amber-300 border-amber-500/40 bg-amber-500/10",
  Critical: "text-rose-300 border-rose-500/40 bg-rose-500/10",
};

function getHistory(vendor: Vendor): Array<{ point: number; risk: number }> {
  const seeded = vendor.riskHistory;
  const series = seeded && seeded.length > 0 ? seeded : generateDramaticHistory(vendor);
  return series.map((risk, idx) => ({ point: idx + 1, risk }));
}

function hash(text: string): number {
  return text.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0);
}

function clampScore(value: number): number {
  return Math.max(5, Math.min(98, Math.round(value)));
}

function generateDramaticHistory(vendor: Vendor): number[] {
  const points = 12;
  const seed = hash(vendor.id);
  const baseline = Math.max(10, vendor.currentRiskScore - 26 - (seed % 8));
  const trend = (vendor.currentRiskScore - baseline) / (points - 1);

  return Array.from({ length: points }, (_, idx) => {
    const wave = Math.sin((idx + seed % 7) * 0.92) * 7;
    const lateSpike = idx > points - 4 ? (idx - (points - 4)) * 4.5 : 0;
    const value = baseline + trend * idx + wave + lateSpike;
    return idx === points - 1 ? vendor.currentRiskScore : clampScore(value);
  });
}

export function VendorCard({ vendor, onGenerateInquiry }: VendorCardProps) {
  const statusStyle = STATUS_STYLES[vendor.status];
  const showInquiry = vendor.status === "Warning" || vendor.status === "Critical";
  const history = getHistory(vendor);

  return (
    <article className="rounded-2xl border border-slate-700/60 bg-slate-900/70 p-4 shadow-[0_0_0_1px_rgba(51,65,85,0.2)] backdrop-blur">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">{vendor.name}</h3>
          <p className="text-xs text-slate-400">Base SLA {vendor.baseSla.toFixed(2)}%</p>
        </div>
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle}`}
        >
          {vendor.status === "Safe" ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <AlertTriangle className="h-3.5 w-3.5" />
          )}
          {vendor.status}
        </span>
      </div>

      <div className="h-24 w-full">
        <VendorRiskChart status={vendor.status} history={history} />
      </div>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-sm text-slate-300">Risk Score</p>
        <p className="text-lg font-semibold text-slate-100">{vendor.currentRiskScore}/100</p>
      </div>

      {showInquiry ? (
        <button
          type="button"
          onClick={() => onGenerateInquiry(vendor)}
          className="mt-4 w-full rounded-lg border border-cyan-500/50 bg-cyan-500/10 px-3 py-2 text-sm font-medium text-cyan-300 transition hover:bg-cyan-500/20"
        >
          Generate Inquiry
        </button>
      ) : null}
    </article>
  );
}
