"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowUpDown,
  BellRing,
  DollarSign,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { InquiryModal } from "@/components/InquiryModal";
import { VendorCard } from "@/components/VendorCard";
import { useVendorRiskData } from "@/hooks/useVendorRiskData";
import { RiskEvent, Vendor } from "@/types/risk";

const demoVendors: Vendor[] = [
  {
    id: "techcorp-cloud",
    name: "TechCorp Cloud",
    baseSla: 99.95,
    currentRiskScore: 72,
    status: "Critical",
    riskHistory: [22, 31, 41, 57, 72],
  },
  {
    id: "global-logistics",
    name: "Global Logistics",
    baseSla: 99.7,
    currentRiskScore: 48,
    status: "Warning",
    riskHistory: [18, 24, 29, 34, 48],
  },
  {
    id: "finserve-apis",
    name: "FinServe APIs",
    baseSla: 99.9,
    currentRiskScore: 28,
    status: "Safe",
    riskHistory: [33, 30, 26, 24, 28],
  },
];

const demoEvents: RiskEvent[] = [
  {
    id: "evt-1",
    vendorId: "techcorp-cloud",
    type: "OSINT",
    severity: 72,
    description: "Latency spikes and emergency maintenance indicate elevated outage probability.",
    timestampMs: Date.parse("2026-03-22T15:00:00.000Z"),
  },
  {
    id: "evt-2",
    vendorId: "global-logistics",
    type: "SLA",
    severity: 48,
    description: "Regional route disruption is causing recurring delivery SLA misses.",
    timestampMs: Date.parse("2026-03-22T14:30:00.000Z"),
  },
];

function formatClock(timestampMs: number): string {
  return new Intl.DateTimeFormat("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(timestampMs));
}

function renderSeverityColor(score: number): string {
  if (score >= 70) {
    return "text-rose-300";
  }
  if (score >= 40) {
    return "text-amber-300";
  }
  return "text-emerald-300";
}

function formatAge(nowMs: number, timestampMs: number): string {
  const deltaSeconds = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (deltaSeconds < 60) {
    return `${deltaSeconds}s ago`;
  }
  const minutes = Math.floor(deltaSeconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

type SortMode = "risk-desc" | "risk-asc" | "name-asc";
type FilterMode = "All" | "Safe" | "Warning" | "Critical";

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function formatUsdInteger(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

function timelineHeightClass(value: number): string {
  if (value >= 95) return "h-20";
  if (value >= 88) return "h-18";
  if (value >= 80) return "h-16";
  if (value >= 72) return "h-14";
  if (value >= 64) return "h-12";
  if (value >= 56) return "h-10";
  if (value >= 48) return "h-8";
  if (value >= 40) return "h-7";
  return "h-6";
}

export default function Home() {
  const { vendors, riskEvents, loading } = useVendorRiskData();
  const displayVendors = vendors.length > 0 ? vendors : demoVendors;
  const displayEvents = riskEvents.length > 0 ? riskEvents : demoEvents;

  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSimulationRunning, setIsSimulationRunning] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterMode, setFilterMode] = useState<FilterMode>("All");
  const [sortMode, setSortMode] = useState<SortMode>("risk-desc");
  const [isHydrated, setIsHydrated] = useState(false);
  const [nowMs, setNowMs] = useState(0);
  const [simulationResult, setSimulationResult] = useState<{
    ok: boolean;
    durationMs: number;
    summary: string;
    atMs: number;
  } | null>(null);
  const [flashedEventIds, setFlashedEventIds] = useState<Set<string>>(new Set());
  const previousEventIdsRef = useRef<string[]>([]);
  const flashTimeoutsRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    return () => {
      flashTimeoutsRef.current.forEach((timer) => clearTimeout(timer));
      flashTimeoutsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (displayEvents.length === 0) {
      return;
    }

    const previous = previousEventIdsRef.current;
    const current = displayEvents.map((event) => event.id);
    previousEventIdsRef.current = current;

    if (previous.length === 0) {
      return;
    }

    const nextIds = current.filter((id) => !previous.includes(id));
    if (nextIds.length === 0) {
      return;
    }

    setFlashedEventIds((prev) => {
      const merged = new Set(prev);
      nextIds.forEach((id) => merged.add(id));
      return merged;
    });

    nextIds.forEach((id) => {
      const existing = flashTimeoutsRef.current.get(id);
      if (existing) {
        clearTimeout(existing);
      }

      const timer = setTimeout(() => {
        setFlashedEventIds((prev) => {
          if (!prev.has(id)) {
            return prev;
          }
          const merged = new Set(prev);
          merged.delete(id);
          return merged;
        });
        flashTimeoutsRef.current.delete(id);
      }, 1800);

      flashTimeoutsRef.current.set(id, timer);
    });

    return () => {
      nextIds.forEach((id) => {
        const timer = flashTimeoutsRef.current.get(id);
        if (timer) {
          clearTimeout(timer);
          flashTimeoutsRef.current.delete(id);
        }
      });
    };
  }, [displayEvents]);

  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    setIsHydrated(true);
    setNowMs(Date.now());
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const metrics = useMemo(() => {
    const total = displayVendors.length;
    const critical = displayVendors.filter((vendor) => vendor.status === "Critical").length;
    const avgRisk =
      total > 0
        ? displayVendors.reduce((sum, vendor) => sum + vendor.currentRiskScore, 0) / total
        : 0;
    const avgHealth = Math.max(0, Math.round(100 - avgRisk));
    const estimatedRevenueAtRisk = displayVendors.reduce((sum, vendor) => {
      const exposureWeight = vendor.status === "Critical" ? 1250 : vendor.status === "Warning" ? 420 : 80;
      return sum + vendor.currentRiskScore * exposureWeight;
    }, 0);

    return { total, critical, avgHealth, avgRisk, estimatedRevenueAtRisk };
  }, [displayVendors]);

  const vendorById = useMemo(
    () => new Map(displayVendors.map((vendor) => [vendor.id, vendor])),
    [displayVendors]
  );

  const selectedRiskDescription = useMemo(() => {
    if (!selectedVendor) {
      return "No specific event selected.";
    }
    const event = displayEvents.find((entry) => entry.vendorId === selectedVendor.id);
    return event?.description ?? "Repeated operational degradation with potential SLA impact.";
  }, [displayEvents, selectedVendor]);

  const selectedVendorEvent = useMemo(() => {
    if (!selectedVendor) {
      return null;
    }
    return displayEvents.find((entry) => entry.vendorId === selectedVendor.id) ?? null;
  }, [displayEvents, selectedVendor]);

  const filteredVendors = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    const next = displayVendors.filter((vendor) => {
      const matchesSearch = query.length === 0 || vendor.name.toLowerCase().includes(query);
      const matchesFilter = filterMode === "All" || vendor.status === filterMode;
      return matchesSearch && matchesFilter;
    });

    next.sort((a, b) => {
      if (sortMode === "risk-asc") {
        return a.currentRiskScore - b.currentRiskScore;
      }
      if (sortMode === "name-asc") {
        return a.name.localeCompare(b.name);
      }
      return b.currentRiskScore - a.currentRiskScore;
    });

    return next;
  }, [displayVendors, filterMode, searchTerm, sortMode]);

  const healthTimeline = useMemo(() => {
    const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const base = metrics.avgHealth;
    const offsets = [-14, -11, -6, -3, -8, -2, 0];

    return labels.map((label, index) => ({
      label,
      value: clamp(base + offsets[index], 20, 100),
    }));
  }, [metrics.avgHealth]);

  const lastEvent = displayEvents[0];
  const lastEventAge =
    isHydrated && lastEvent ? formatAge(nowMs, lastEvent.timestampMs) : "No events yet";

  async function runSimulation(): Promise<void> {
    if (isSimulationRunning) {
      return;
    }

    setIsSimulationRunning(true);
    try {
      const response = await fetch("/api/run-simulation", { method: "POST" });
      const payload = (await response.json()) as {
        ok: boolean;
        message?: string;
        durationMs?: number;
        summary?: string;
      };

      const durationMs = payload.durationMs ?? 0;
      const summary = payload.summary ?? "Simulation run finished.";

      if (!response.ok || !payload.ok) {
        setSimulationResult({ ok: false, durationMs, summary, atMs: Date.now() });
        setToastMessage(payload.message ?? "Simulation failed. Check terminal logs.");
        return;
      }

      setSimulationResult({ ok: true, durationMs, summary, atMs: Date.now() });
      setToastMessage("Simulation completed. Live feed should update in seconds.");
    } catch {
      setSimulationResult({
        ok: false,
        durationMs: 0,
        summary: "Unable to trigger simulation endpoint.",
        atMs: Date.now(),
      });
      setToastMessage("Unable to trigger simulation. Please retry.");
    } finally {
      setIsSimulationRunning(false);
    }
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(1200px_500px_at_10%_-10%,rgba(34,211,238,0.16),transparent),radial-gradient(900px_500px_at_95%_5%,rgba(251,113,133,0.16),transparent),linear-gradient(180deg,#020617,#0f172a)] px-4 py-8 text-slate-100 sm:px-6 lg:px-10">
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/70 px-5 py-4 backdrop-blur">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-cyan-300">Trust Pulse</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-100">Live vendor intelligence for faster, safer decisions.</h1>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <div className="flex items-center gap-2 rounded-full border border-slate-600/70 bg-slate-950/50 px-3 py-1 text-xs text-slate-300">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  lastEvent ? "bg-emerald-400 animate-pulse" : "bg-slate-600"
                }`}
              />
              Last event: {lastEventAge}
            </div>
            {simulationResult ? (
              <div
                className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
                  simulationResult.ok
                    ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-400/40 bg-rose-500/10 text-rose-300"
                }`}
              >
                <span>{simulationResult.ok ? "Simulation OK" : "Simulation Failed"}</span>
                <span className="opacity-80">{(simulationResult.durationMs / 1000).toFixed(1)}s</span>
                <span className="max-w-64 truncate" title={simulationResult.summary}>
                  {simulationResult.summary}
                </span>
              </div>
            ) : null}
            <button
              type="button"
              onClick={runSimulation}
              disabled={isSimulationRunning}
              className="rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300 transition hover:bg-cyan-500/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSimulationRunning ? "Running..." : "Run Simulation"}
            </button>
            <div className="flex items-center gap-2 rounded-full border border-cyan-400/40 bg-cyan-500/10 px-3 py-1 text-xs font-medium text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Trust Pulse Live
            </div>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <article className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
            <div className="mb-2 flex items-center gap-2 text-slate-300">
              <Activity className="h-4 w-4 text-cyan-300" />
              <h2 className="text-sm font-medium">Total Vendors Monitored</h2>
            </div>
            <p className="text-3xl font-semibold text-slate-100">{metrics.total}</p>
          </article>
          <article className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
            <div className="mb-2 flex items-center gap-2 text-slate-300">
              <ShieldAlert className="h-4 w-4 text-rose-300" />
              <h2 className="text-sm font-medium">Active Critical Alerts</h2>
            </div>
            <p className="text-3xl font-semibold text-rose-300">{metrics.critical}</p>
          </article>
          <article className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
            <div className="mb-2 flex items-center gap-2 text-slate-300">
              <BellRing className="h-4 w-4 text-emerald-300" />
              <h2 className="text-sm font-medium">Average System Health</h2>
            </div>
            <p className="text-3xl font-semibold text-emerald-300">{metrics.avgHealth}%</p>
          </article>
          <article className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
            <div className="mb-2 flex items-center gap-2 text-slate-300">
              <DollarSign className="h-4 w-4 text-amber-300" />
              <h2 className="text-sm font-medium">Est. Revenue at Risk / hr</h2>
            </div>
            <p className="text-3xl font-semibold text-amber-300">
              ${formatUsdInteger(metrics.estimatedRevenueAtRisk)}
            </p>
          </article>
        </section>

        <section className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm uppercase tracking-[0.16em] text-slate-400">7-Day System Health</h2>
            <span className="text-xs text-slate-400">Context for risk trend</span>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {healthTimeline.map((entry) => (
              <div key={entry.label} className="rounded-lg border border-slate-700/60 bg-slate-950/50 p-2">
                <div className="mb-1 text-center text-[11px] text-slate-500">{entry.label}</div>
                <div className="flex h-20 items-end justify-center">
                  <div
                    className={`w-5 rounded-t-md bg-linear-to-t from-cyan-500/70 to-emerald-400/70 ${timelineHeightClass(
                      entry.value
                    )}`}
                  />
                </div>
                <div className="mt-1 text-center text-[11px] font-medium text-slate-300">{entry.value}%</div>
              </div>
            ))}
          </div>
        </section>

        <section className="grid min-h-130 gap-4 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm uppercase tracking-[0.16em] text-slate-400">Vendor Grid</h2>
              {loading ? <span className="text-xs text-cyan-300">Syncing...</span> : null}
            </div>
            <div className="mb-4 grid gap-2 sm:grid-cols-3">
              <label className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-500" />
                <input
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search vendor"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/70 py-2 pl-9 pr-3 text-sm text-slate-200 outline-none ring-cyan-400/30 placeholder:text-slate-500 focus:ring"
                />
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-3">
                <ShieldAlert className="h-4 w-4 text-slate-500" />
                <select
                  aria-label="Filter vendors by status"
                  title="Filter vendors by status"
                  value={filterMode}
                  onChange={(event) => setFilterMode(event.target.value as FilterMode)}
                  className="w-full bg-transparent py-2 text-sm text-slate-200 outline-none"
                >
                  <option className="bg-slate-900 text-slate-100" value="All">All statuses</option>
                  <option className="bg-slate-900 text-slate-100" value="Critical">Critical</option>
                  <option className="bg-slate-900 text-slate-100" value="Warning">Warning</option>
                  <option className="bg-slate-900 text-slate-100" value="Safe">Safe</option>
                </select>
              </label>

              <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950/70 px-3">
                <ArrowUpDown className="h-4 w-4 text-slate-500" />
                <select
                  aria-label="Sort vendors"
                  title="Sort vendors"
                  value={sortMode}
                  onChange={(event) => setSortMode(event.target.value as SortMode)}
                  className="w-full bg-transparent py-2 text-sm text-slate-200 outline-none"
                >
                  <option className="bg-slate-900 text-slate-100" value="risk-desc">Risk score: High to Low</option>
                  <option className="bg-slate-900 text-slate-100" value="risk-asc">Risk score: Low to High</option>
                  <option className="bg-slate-900 text-slate-100" value="name-asc">Name: A to Z</option>
                </select>
              </label>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredVendors.map((vendor) => (
                <VendorCard
                  key={vendor.id}
                  vendor={vendor}
                  onGenerateInquiry={(pickedVendor) => setSelectedVendor(pickedVendor)}
                />
              ))}
            </div>
            {filteredVendors.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">No vendors match your current filter/search.</p>
            ) : null}
          </section>

          <section className="rounded-2xl border border-slate-700/60 bg-slate-900/75 p-4">
            <h2 className="mb-4 text-sm uppercase tracking-[0.16em] text-slate-400">Live Alert Feed</h2>
            <div className="max-h-135 space-y-2 overflow-y-auto pr-1">
              {displayEvents.map((event) => {
                const vendor = vendorById.get(event.vendorId);
                const flashing = flashedEventIds.has(event.id);

                return (
                  <article
                    key={event.id}
                    className={`rounded-xl border border-slate-700/70 bg-slate-950/70 p-3 transition ${
                      flashing ? "animate-pulse border-cyan-400/70" : ""
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">{vendor?.name ?? event.vendorId}</span>
                      <span className="text-slate-500" suppressHydrationWarning>
                        {isHydrated ? formatClock(event.timestampMs) : "--:--:--"}
                      </span>
                    </div>
                    <div className="mb-1 flex items-center gap-2 text-xs">
                      <span className="rounded-md border border-slate-700 bg-slate-800 px-2 py-0.5 text-slate-300">
                        {event.type}
                      </span>
                      <span className={`font-semibold ${renderSeverityColor(event.severity)}`}>
                        Severity {event.severity}
                      </span>
                    </div>
                    <p className="text-sm leading-5 text-slate-300">{event.description}</p>
                  </article>
                );
              })}
            </div>
          </section>
        </section>
      </main>

      <InquiryModal
        isOpen={Boolean(selectedVendor)}
        vendorName={selectedVendor?.name ?? ""}
        riskScore={selectedVendor?.currentRiskScore ?? 0}
        riskDescription={selectedRiskDescription}
        eventTimestampMs={selectedVendorEvent?.timestampMs}
        onClose={() => setSelectedVendor(null)}
        onSend={() => {
          setToastMessage(`Inquiry sent to ${selectedVendor?.name} successfully.`);
          setSelectedVendor(null);
        }}
      />

      {toastMessage ? (
        <div className="fixed bottom-4 right-4 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-3 text-sm text-emerald-200 shadow-lg">
          {toastMessage}
        </div>
      ) : null}
    </div>
  );
}
