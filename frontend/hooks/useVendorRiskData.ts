"use client";

import { useEffect, useState } from "react";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
} from "firebase/firestore";
import { getFirebaseClient } from "@/lib/firebase";
import { RiskEvent, Vendor } from "@/types/risk";

type UseVendorRiskDataResult = {
  vendors: Vendor[];
  riskEvents: RiskEvent[];
  loading: boolean;
};

function toEpochMs(value: unknown): number {
  if (!value) {
    return Date.now();
  }
  if (value instanceof Timestamp) {
    return value.toMillis();
  }
  if (typeof value === "object" && value !== null && "seconds" in value) {
    const seconds = Number((value as { seconds: number }).seconds);
    return seconds * 1000;
  }
  return Date.now();
}

export function useVendorRiskData(): UseVendorRiskDataResult {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [riskEvents, setRiskEvents] = useState<RiskEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let stopVendors = () => {};
    let stopEvents = () => {};
    let settled = false;

    try {
      const { db } = getFirebaseClient();

      const vendorsQuery = query(
        collection(db, "vendors"),
        orderBy("currentRiskScore", "desc")
      );
      const eventsQuery = query(
        collection(db, "risk_events"),
        orderBy("timestamp", "desc"),
        limit(10)
      );

      stopVendors = onSnapshot(vendorsQuery, (snapshot) => {
        const nextVendors = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: data.id ?? doc.id,
            name: data.name ?? "Unknown Vendor",
            baseSla: Number(data.baseSla ?? 99.9),
            currentRiskScore: Number(data.currentRiskScore ?? 0),
            status: data.status ?? "Safe",
            riskHistory: Array.isArray(data.riskHistory)
              ? data.riskHistory.map((v: unknown) => Number(v))
              : undefined,
          } as Vendor;
        });

        setVendors(nextVendors);
        if (!settled) {
          settled = true;
          setLoading(false);
        }
      });

      stopEvents = onSnapshot(eventsQuery, (snapshot) => {
        const nextEvents = snapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            vendorId: data.vendorId ?? "unknown",
            type: data.type ?? "OSINT",
            severity: Number(data.severity ?? 0),
            description: data.description ?? "No description available.",
            timestampMs: toEpochMs(data.timestamp),
          } as RiskEvent;
        });

        setRiskEvents(nextEvents);
        if (!settled) {
          settled = true;
          setLoading(false);
        }
      });
    } catch (error) {
      console.error("Firebase client initialization failed:", error);
      queueMicrotask(() => setLoading(false));
    }

    return () => {
      stopVendors();
      stopEvents();
    };
  }, []);

  return { vendors, riskEvents, loading };
}
