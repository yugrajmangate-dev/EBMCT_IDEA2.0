export type VendorStatus = "Safe" | "Warning" | "Critical";

export type Vendor = {
  id: string;
  name: string;
  baseSla: number;
  currentRiskScore: number;
  status: VendorStatus;
  riskHistory?: number[];
};

export type RiskEventType = "OSINT" | "SLA" | "Policy";

export type RiskEvent = {
  id: string;
  vendorId: string;
  type: RiskEventType;
  severity: number;
  description: string;
  timestampMs: number;
};
