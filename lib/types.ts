export type CheckStatus = "pass" | "warn" | "fail" | "info";

export type CategoryId = "transport" | "headers" | "email" | "dns";

export interface SecurityCheck {
  id: string;
  title: string;
  category: CategoryId;
  status: CheckStatus;
  points: number;
  maxPoints: number;
  summary: string;
  details?: string[];
  advice?: string;
}

export interface CategoryScore {
  id: CategoryId;
  label: string;
  earned: number;
  max: number;
}

export interface ScoreReport {
  domain: string;
  scannedAt: string;
  durationMs: number;
  score: number;
  grade: string;
  checks: SecurityCheck[];
  categories: CategoryScore[];
  warnings: string[];
  demo?: boolean;
}

export interface ScanResponse {
  report?: ScoreReport;
  error?: string;
}

export const CATEGORY_META: Record<
  CategoryId,
  { label: string; short: string; description: string }
> = {
  transport: {
    label: "Transport",
    short: "TLS",
    description: "Certificate health, HTTPS availability, redirects, and HSTS.",
  },
  headers: {
    label: "HTTP headers",
    short: "Headers",
    description: "Browser hardening headers that reduce XSS, clickjacking, and data leakage.",
  },
  email: {
    label: "Email integrity",
    short: "Email",
    description: "SPF, DMARC, DKIM, and MTA-STS records that stop spoofing.",
  },
  dns: {
    label: "DNS resilience",
    short: "DNS",
    description: "CAA, DNSSEC, and nameserver redundancy for the zone itself.",
  },
};
