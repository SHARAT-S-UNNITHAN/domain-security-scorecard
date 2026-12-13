"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { DEMO_REPORT } from "@/lib/demo";
import {
  CATEGORY_META,
  type CategoryId,
  type CheckStatus,
  type ScoreReport,
  type SecurityCheck,
} from "@/lib/types";
import { gradeTone, ScoreRing } from "@/components/ScoreRing";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Download,
  Globe,
  Info,
  Layers,
  Lock,
  Mail,
  Radar,
  Server,
  Spark,
  X,
} from "@/components/icons";

const STATUS_META: Record<
  CheckStatus,
  { label: string; className: string; icon: typeof Check }
> = {
  pass: {
    label: "Pass",
    className: "border-lime/30 bg-lime/10 text-lime",
    icon: Check,
  },
  warn: {
    label: "Warn",
    className: "border-amber/30 bg-amber/10 text-amber",
    icon: AlertTriangle,
  },
  fail: {
    label: "Fail",
    className: "border-coral/30 bg-coral/10 text-coral",
    icon: X,
  },
  info: {
    label: "Info",
    className: "border-cyan/30 bg-cyan/10 text-cyan",
    icon: Info,
  },
};

const CATEGORY_ICONS: Record<CategoryId, typeof Lock> = {
  transport: Lock,
  headers: Layers,
  email: Mail,
  dns: Server,
};

const CATEGORY_TONES: Record<CategoryId, string> = {
  transport: "text-lime",
  headers: "text-cyan",
  email: "text-violet",
  dns: "text-amber",
};

const CATEGORY_BARS: Record<CategoryId, string> = {
  transport: "bg-lime",
  headers: "bg-cyan",
  email: "bg-violet",
  dns: "bg-amber",
};

function downloadJson(report: ScoreReport) {
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `domainscore-${report.domain}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function CheckRow({ check }: { check: SecurityCheck }) {
  const meta = STATUS_META[check.status];
  const StatusIcon = meta.icon;

  return (
    <li className="rounded-xl border border-line/70 bg-night/60 p-4 transition hover:border-line">
      <div className="flex flex-wrap items-start gap-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${meta.className}`}
        >
          <StatusIcon className="h-3 w-3" />
          {meta.label}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-bold text-frost">{check.title}</h4>
            <span className="font-mono text-[11px] text-mist">
              {check.points}/{check.maxPoints} pts
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-mist">{check.summary}</p>

          {check.details && check.details.length > 0 && (
            <ul className="mt-2 space-y-1">
              {check.details.map((detail) => (
                <li
                  key={detail}
                  className="break-all rounded-md bg-void/70 px-2.5 py-1.5 font-mono text-[11px] leading-relaxed text-mist/80"
                >
                  {detail}
                </li>
              ))}
            </ul>
          )}

          {check.advice && check.status !== "pass" && (
            <p className="mt-2.5 flex items-start gap-1.5 text-xs leading-relaxed text-amber/90">
              <Spark className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {check.advice}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

function ReportView({ report, onReset }: { report: ScoreReport; onReset: () => void }) {
  const groups = useMemo(
    () =>
      (Object.keys(CATEGORY_META) as CategoryId[]).map((id) => ({
        id,
        ...CATEGORY_META[id],
        checks: report.checks.filter((check) => check.category === id),
        category: report.categories.find((category) => category.id === id),
      })),
    [report],
  );

  return (
    <section id="report" className="scroll-mt-24">
      <div className="panel relative overflow-hidden rounded-2xl p-5 sm:p-7">
        <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-lime/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
            <ScoreRing score={report.score} grade={report.grade} />
            <div className="text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <span className="label-pill">Audit complete</span>
                {report.demo && <span className="label-pill border-violet/30 text-violet">Sample data</span>}
              </div>
              <h3 className="mt-2 break-all text-2xl font-black tracking-tight text-frost sm:text-3xl">
                {report.domain}
              </h3>
              <p className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 font-mono text-[11px] text-mist sm:justify-start">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {(report.durationMs / 1000).toFixed(1)}s
                </span>
                <span>{new Date(report.scannedAt).toLocaleString()}</span>
                <span>{report.checks.length} checks</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => downloadJson(report)}
              className="btn-ghost"
            >
              <Download className="h-4 w-4" /> JSON
            </button>
            <button type="button" onClick={onReset} className="btn-primary">
              New scan <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {report.warnings.length > 0 && (
          <ul className="relative mt-5 space-y-2">
            {report.warnings.map((warning) => (
              <li
                key={warning}
                className="flex items-start gap-2 rounded-lg border border-amber/20 bg-amber/5 px-3 py-2 text-xs leading-relaxed text-amber/90"
              >
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {warning}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map((group) => {
          const Icon = CATEGORY_ICONS[group.id];
          const earned = group.category?.earned ?? 0;
          const max = group.category?.max ?? 0;
          const percent = max === 0 ? 0 : Math.round((earned / max) * 100);
          return (
            <div key={group.id} className="panel rounded-xl p-4">
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-wider ${CATEGORY_TONES[group.id]}`}>
                  <Icon className="h-3.5 w-3.5" />
                  {group.label}
                </span>
                <span className="font-mono text-xs text-mist">
                  {earned}/{max}
                </span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line">
                <div
                  className={`h-full rounded-full ${CATEGORY_BARS[group.id]}`}
                  style={{ width: `${percent}%` }}
                />
              </div>
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-mist/60">
                {percent}% of {max} points
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 space-y-8">
        {groups.map((group) => {
          const Icon = CATEGORY_ICONS[group.id];
          return (
            <div key={group.id}>
              <div className="flex flex-wrap items-center gap-2 border-b border-line/70 pb-3">
                <span className={`grid h-8 w-8 place-items-center rounded-lg border border-line bg-panel ${CATEGORY_TONES[group.id]}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="text-base font-black uppercase tracking-wide text-frost">
                  {group.label}
                </h3>
                <span className="font-mono text-[11px] text-mist">
                  {group.category?.earned}/{group.category?.max} pts
                </span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {group.checks.map((check) => (
                  <CheckRow key={check.id} check={check} />
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default function Scanner() {
  const [domain, setDomain] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ScoreReport | null>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!report) return;
    const timer = window.setTimeout(() => {
      reportRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [report]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const target = domain.trim();
    if (!target) {
      setError("Enter a domain first, for example example.com.");
      return;
    }

    setLoading(true);
    setError(null);
    setReport(null);

    try {
      const response = await fetch("/api/score", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domain: target }),
      });
      const payload = (await response.json()) as {
        report?: ScoreReport;
        error?: string;
        cached?: boolean;
      };

      if (!response.ok || !payload.report) {
        setError(payload.error ?? "The scan failed. Try again in a moment.");
        return;
      }

      setReport(payload.report);
      setDomain(payload.report.domain);
    } catch {
      setError("Network error — check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  function runDemo() {
    setError(null);
    setLoading(false);
    setDomain("example.com");
    setReport(DEMO_REPORT);
  }

  function reset() {
    setReport(null);
    setError(null);
    setDomain("");
    window.setTimeout(() => {
      document.getElementById("scan")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  }

  return (
    <div ref={reportRef} className="space-y-6">
      <form
        id="scan"
        onSubmit={handleSubmit}
        className="panel relative scroll-mt-24 overflow-hidden rounded-2xl p-5 sm:p-7"
      >
        <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-cyan/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-cyan">
                Target
              </p>
              <h2 className="mt-1 text-2xl font-black uppercase tracking-tight text-frost">
                Run an audit
              </h2>
            </div>
            <span className="label-pill">
              <Lock className="h-3 w-3" /> Passive checks only
            </span>
          </div>

          <label
            htmlFor="target"
            className="mt-6 block font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-mist"
          >
            Domain
          </label>
          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Globe className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mist/50" />
              <input
                id="target"
                name="domain"
                value={domain}
                onChange={(event) => setDomain(event.target.value)}
                placeholder="example.com"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                className="h-12 w-full rounded-xl border border-line bg-void/80 pl-10 pr-3 font-mono text-sm font-semibold tracking-wide text-frost outline-none placeholder:text-mist/30 focus:border-lime/60 focus:ring-4 focus:ring-lime/10"
              />
            </div>
            <button
              type="submit"
              disabled={loading || domain.trim().length === 0}
              className="btn-primary h-12 shrink-0 px-5 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? (
                <>
                  <Radar className="h-4 w-4 animate-spin" /> Auditing
                </>
              ) : (
                <>
                  Run audit <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs leading-relaxed text-mist/70">
              DNS, TLS, HTTP headers, SPF, DMARC, DKIM and more — no exploitation, no stored data.
            </p>
            <button
              type="button"
              onClick={runDemo}
              className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-cyan transition hover:text-lime"
            >
              <Spark className="h-3.5 w-3.5" /> View sample report
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-coral/30 bg-coral/10 px-3 py-2.5 text-sm font-semibold text-coral"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {loading && (
            <div className="mt-5 rounded-xl border border-dashed border-line bg-void/50 p-4">
              <div className="flex items-center gap-3">
                <Radar className="h-7 w-7 shrink-0 animate-spin text-lime" />
                <div>
                  <p className="font-mono text-xs font-bold uppercase tracking-wider text-frost">
                    Auditing {domain.trim() || "target"}…
                  </p>
                  <p className="mt-0.5 text-xs text-mist">
                    Resolving DNS · inspecting TLS · reading headers · checking email policy
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </form>

      {report && <ReportView report={report} onReset={reset} />}
    </div>
  );
}
