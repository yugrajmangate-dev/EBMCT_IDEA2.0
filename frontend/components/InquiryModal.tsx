"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";

type InquiryModalProps = {
  isOpen: boolean;
  vendorName: string;
  riskScore: number;
  riskDescription: string;
  eventTimestampMs?: number;
  onClose: () => void;
  onSend: (draft: string) => void;
};

function formatIncidentTime(timestampMs?: number): string {
  if (!timestampMs) {
    return "recent monitoring window";
  }

  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(timestampMs));
}

function buildDraft(
  vendorName: string,
  riskScore: number,
  riskDescription: string,
  eventTimestampMs?: number
): string {
  const incidentTime = formatIncidentTime(eventTimestampMs);

  return `Subject: URGENT: SLA Impact & Risk Alert - ${vendorName}\n\nHi ${vendorName} Support Team,\n\nOur evidence-based Trust Pulse monitor has detected a material risk score of ${riskScore}/100 associated with your services.\n\nObserved signal at ${incidentTime}:\n"${riskDescription}"\n\nGiven our SLA and operational resilience obligations, please provide within one business day:\n1) confirmed root cause\n2) business impact and affected services\n3) immediate mitigation actions in progress\n4) estimated time to full resolution (ETR)\n\nPlease include evidence that confirms whether service availability, transaction integrity, or client data obligations were impacted.\n\nRegards,\nVendor Risk Management Office\nTrust Pulse Monitoring Team`;
}

export function InquiryModal({
  isOpen,
  vendorName,
  riskScore,
  riskDescription,
  eventTimestampMs,
  onClose,
  onSend,
}: InquiryModalProps) {
  const [isGenerating, setIsGenerating] = useState(true);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    queueMicrotask(() => {
      setIsGenerating(true);
      setDraft("");
    });

    const timer = setTimeout(() => {
      setDraft(buildDraft(vendorName, riskScore, riskDescription, eventTimestampMs));
      setIsGenerating(false);
    }, 1200);

    return () => clearTimeout(timer);
  }, [isOpen, vendorName, riskScore, riskDescription, eventTimestampMs]);

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700 px-5 py-4">
          <h2 className="text-lg font-semibold text-slate-100">AI Generated Vendor Inquiry</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4">
          <p className="text-sm text-slate-400">
            Preview draft for <span className="font-semibold text-slate-200">{vendorName}</span>
          </p>
          {isGenerating ? (
            <div className="flex h-72 flex-col items-center justify-center gap-4 rounded-xl border border-slate-700 bg-slate-950/80">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-cyan-400 border-t-transparent" />
              <p className="text-sm text-slate-400">Analyzing risk signals and drafting inquiry...</p>
            </div>
          ) : (
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label="Generated legal inquiry email"
              className="h-72 w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 p-3 text-sm leading-6 text-slate-200"
            />
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-slate-700 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-600 px-4 py-2 text-sm text-slate-300 transition hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => onSend(draft)}
            className="rounded-lg bg-cyan-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Send Inquiry
          </button>
        </div>
      </div>
    </div>
  );
}
