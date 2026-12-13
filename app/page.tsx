import Scanner from "@/components/Scanner";
import { ScoreRing, gradeTone } from "@/components/ScoreRing";
import {
  ArrowRight,
  Check,
  Clock,
  Github,
  Globe,
  Layers,
  Lock,
  Mail,
  Radar,
  Server,
  Shield,
  Spark,
} from "@/components/icons";
import { DEMO_REPORT } from "@/lib/demo";
import { CATEGORY_META, type CategoryId } from "@/lib/types";

const GITHUB_URL = "https://github.com/SHARAT-S-UNNITHAN/domain-security-scorecard";
const PROFILE_URL = "https://github.com/SHARAT-S-UNNITHAN";

const CATEGORY_ORDER: CategoryId[] = ["transport", "headers", "email", "dns"];

const CATEGORY_CHECKS: Record<CategoryId, string[]> = {
  transport: [
    "TLS certificate",
    "HTTPS availability",
    "HTTP → HTTPS redirect",
    "HSTS policy",
  ],
  headers: [
    "Content-Security-Policy",
    "Clickjacking protection",
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Cross-origin isolation",
  ],
  email: [
    "SPF record",
    "SPF enforcement",
    "DMARC policy",
    "DMARC reporting",
    "DKIM signing",
    "MTA-STS",
  ],
  dns: ["CAA records", "DNSSEC", "Nameserver redundancy"],
};

const CATEGORY_POINTS: Record<CategoryId, number> = {
  transport: 30,
  headers: 25,
  email: 30,
  dns: 15,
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

const GRADES = [
  { grade: "A+", range: "95–100", note: "Excellent posture" },
  { grade: "A", range: "90–94", note: "Strong posture" },
  { grade: "B", range: "80–89", note: "Good, minor gaps" },
  { grade: "C", range: "70–79", note: "Needs attention" },
  { grade: "D", range: "60–69", note: "Weak controls" },
  { grade: "F", range: "0–59", note: "High risk" },
];

function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-line/60 bg-void/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#" className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-lime/30 bg-lime/10 text-lime">
            <Shield className="h-5 w-5" />
          </span>
          <span className="font-mono text-sm font-black tracking-[0.14em] text-frost">
            DOMAIN<span className="text-lime">SCORE</span>
          </span>
        </a>

        <nav className="hidden items-center gap-7 font-mono text-[11px] font-bold uppercase tracking-wider text-mist md:flex">
          <a href="#scan" className="transition hover:text-lime">Audit</a>
          <a href="#checks" className="transition hover:text-lime">Checks</a>
          <a href="#scoring" className="transition hover:text-lime">Scoring</a>
          <a href="#method" className="transition hover:text-lime">Method</a>
        </nav>

        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer"
          className="btn-ghost"
        >
          <Github className="h-4 w-4" />
          <span className="hidden sm:inline">GitHub</span>
        </a>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="grid-overlay pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-6xl px-5 pb-12 pt-16 sm:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-cyan/25 bg-cyan/5 px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan">
              <Radar className="h-3.5 w-3.5" />
              Passive domain security audit
            </span>

            <h1 className="mt-5 text-4xl font-black leading-[1.02] tracking-tight text-frost sm:text-6xl">
              Your domain has a{" "}
              <span className="bg-gradient-to-r from-lime via-lime to-cyan bg-clip-text text-transparent">
                security grade.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-mist sm:text-lg">
              DomainScore audits TLS, HTTP headers, email authentication, and DNS
              resilience in one pass — then tells you exactly what to fix. No
              exploitation, no stored reports.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#scan" className="btn-primary px-5 py-3">
                Scan your domain <ArrowRight className="h-4 w-4" />
              </a>
              <a href="#checks" className="btn-ghost px-4 py-3">
                See what we check
              </a>
            </div>

            <dl className="mt-9 grid max-w-md grid-cols-3 gap-3">
              {[
                ["19", "checks"],
                ["4", "categories"],
                ["100", "points"],
              ].map(([value, label]) => (
                <div
                  key={label}
                  className="rounded-xl border border-line/70 bg-panel/50 px-3 py-2.5"
                >
                  <dt className="text-2xl font-black leading-none text-frost">{value}</dt>
                  <dd className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-mist">
                    {label}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="animate-float-soft">
            <div className="panel relative overflow-hidden p-5 sm:p-6">
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-lime/10 blur-3xl" />
              <div className="relative flex items-center justify-between">
                <span className="label-pill">
                  <Spark className="h-3 w-3" /> Sample audit
                </span>
                <span className="font-mono text-xs text-mist">example.com</span>
              </div>

              <div className="relative mt-5 flex items-center gap-4">
                <ScoreRing
                  score={DEMO_REPORT.score}
                  grade={DEMO_REPORT.grade}
                  compact
                />
                <div className="min-w-0 flex-1 space-y-3">
                  {DEMO_REPORT.categories.map((category) => {
                    const percent = Math.round((category.earned / category.max) * 100);
                    return (
                      <div key={category.id}>
                        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                          <span className="text-mist">{category.label}</span>
                          <span className="text-mist/70">
                            {category.earned}/{category.max}
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                          <div
                            className={`h-full rounded-full ${CATEGORY_BARS[category.id]}`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="relative mt-5 flex items-center justify-between border-t border-line/70 pt-4 font-mono text-[10px] uppercase tracking-wider text-mist/60">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-3 w-3" /> 3.2s
                </span>
                <span>19 checks · 4 layers</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ScannerSection() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-8">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-lime">
            Live audit
          </p>
          <h2 className="mt-1 text-2xl font-black uppercase tracking-tight text-frost sm:text-3xl">
            Score a domain
          </h2>
        </div>
        <p className="max-w-md text-xs leading-relaxed text-mist/70">
          Public DNS and HTTPS only. Use it on domains you own or are authorised
          to assess.
        </p>
      </div>
      <Scanner />
    </section>
  );
}

function ChecksSection() {
  return (
    <section id="checks" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
      <div className="max-w-2xl">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-cyan">
          Coverage
        </p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-frost sm:text-4xl">
          19 checks. Four layers. One score.
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-mist sm:text-base">
          Every check maps to a recognised control, scored against published
          guidance and weighted by impact. Missing a control is a finding, not a
          failure of the scanner.
        </p>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {CATEGORY_ORDER.map((id) => {
          const Icon = CATEGORY_ICONS[id];
          return (
            <div
              key={id}
              className="panel group p-5 transition hover:border-line hover:bg-panel-2/60"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className={`grid h-10 w-10 place-items-center rounded-xl border border-line bg-void/60 ${CATEGORY_TONES[id]}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-black uppercase tracking-wide text-frost">
                      {CATEGORY_META[id].label}
                    </h3>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-mist/60">
                      {CATEGORY_CHECKS[id].length} checks
                    </p>
                  </div>
                </div>
                <span className={`font-mono text-sm font-bold ${CATEGORY_TONES[id]}`}>
                  {CATEGORY_POINTS[id]} pts
                </span>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-mist">
                {CATEGORY_META[id].description}
              </p>

              <ul className="mt-4 flex flex-wrap gap-1.5">
                {CATEGORY_CHECKS[id].map((check) => (
                  <li
                    key={check}
                    className="rounded-md border border-line/70 bg-void/50 px-2 py-1 font-mono text-[10px] text-mist/80"
                  >
                    {check}
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ScoringSection() {
  return (
    <section
      id="scoring"
      className="scroll-mt-24 border-y border-line/60 bg-night/40"
    >
      <div className="mx-auto max-w-6xl px-5 py-20">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-lime">
              Scoring
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-frost sm:text-4xl">
              A grade you can defend.
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-mist sm:text-base">
              The score is a weighted percentage of 100 points. Points are
              transparent and deterministic, so you can see exactly why a domain
              landed on its grade.
            </p>

            <ul className="mt-6 space-y-2">
              {GRADES.map((item) => (
                <li
                  key={item.grade}
                  className="flex items-center gap-3 rounded-xl border border-line/60 bg-panel/40 px-3.5 py-2.5"
                >
                  <span
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-void/60 font-mono text-sm font-black ${gradeTone(
                      item.grade,
                    )}`}
                  >
                    {item.grade}
                  </span>
                  <span className="w-16 font-mono text-xs text-mist">{item.range}</span>
                  <span className="text-sm text-mist/80">{item.note}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="panel h-fit p-5 sm:p-6">
            <h3 className="text-sm font-black uppercase tracking-wide text-frost">
              Point distribution
            </h3>
            <div className="mt-5 space-y-4">
              {CATEGORY_ORDER.map((id) => (
                <div key={id}>
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-mist">{CATEGORY_META[id].label}</span>
                    <span className={CATEGORY_TONES[id]}>{CATEGORY_POINTS[id]} pts</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line">
                    <div
                      className={`h-full rounded-full ${
                        id === "transport"
                          ? "bg-lime"
                          : id === "headers"
                            ? "bg-cyan"
                            : id === "email"
                              ? "bg-violet"
                              : "bg-amber"
                      }`}
                      style={{ width: `${CATEGORY_POINTS[id]}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-6 rounded-xl border border-line/70 bg-void/50 p-4">
              <p className="flex items-start gap-2 text-xs leading-relaxed text-mist">
                <Spark className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
                Some findings can&apos;t be verified remotely (for example custom
                DKIM selectors). Those checks return a warning and explain the
                manual step instead of guessing.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function MethodSection() {
  const principles = [
    {
      icon: Radar,
      title: "Passive by design",
      body: "DNS lookups, a TLS handshake, and benign HTTPS requests. No exploitation, brute force, or credential attacks.",
    },
    {
      icon: Globe,
      title: "Nothing stored",
      body: "Reports are generated on demand and kept in memory for five minutes to speed up repeat scans. No database, no analytics.",
    },
    {
      icon: Check,
      title: "Transparent logic",
      body: "Every point, warning, and recommendation is visible in the report. The checks map to RFCs and OWASP guidance.",
    },
  ];

  return (
    <section id="method" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
      <div className="max-w-2xl">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-violet">
          Method
        </p>
        <h2 className="mt-2 text-3xl font-black tracking-tight text-frost sm:text-4xl">
          Safe to run, easy to trust.
        </h2>
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {principles.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="panel p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-void/60 text-cyan">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-base font-black text-frost">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mist">{item.body}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber/20 bg-amber/5 px-4 py-3.5">
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
        <p className="text-xs leading-relaxed text-amber/90">
          DomainScore is a self-assessment tool. Only scan domains you own or have
          written permission to assess. A good grade reduces risk; it does not
          prove a domain is unhackable.
        </p>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line/60 bg-night/50">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-10 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <a href="#" className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-lg border border-lime/30 bg-lime/10 text-lime">
                <Shield className="h-5 w-5" />
              </span>
              <span className="font-mono text-sm font-black tracking-[0.14em] text-frost">
                DOMAIN<span className="text-lime">SCORE</span>
              </span>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-mist">
              A transparent domain security scorecard for defenders. Audit the
              controls that stop spoofing, downgrade attacks, and browser-side
              exploitation.
            </p>
            <p className="mt-4 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-mist/60">
              <Lock className="h-3 w-3" /> Passive checks only
            </p>
          </div>

          <div>
            <h3 className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-mist/50">
              Project
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                ["Audit a domain", "#scan"],
                ["What we check", "#checks"],
                ["Scoring", "#scoring"],
                ["Method", "#method"],
              ].map(([label, href]) => (
                <li key={href}>
                  <a href={href} className="text-mist transition hover:text-lime">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-mist/50">
              Credits
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-mist">
              <li>
                Built by{" "}
                <a
                  href={PROFILE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-frost underline decoration-lime/40 underline-offset-4 transition hover:text-lime"
                >
                  Sharat S Unnithan
                </a>
              </li>
              <li>
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 transition hover:text-lime"
                >
                  Source on GitHub <Github className="h-3 w-3" />
                </a>
              </li>
              <li className="text-xs leading-relaxed text-mist/60">
                References: OWASP Secure Headers Project, MDN, RFC 7208 (SPF),
                RFC 7489 (DMARC), RFC 6376 (DKIM), RFC 8461 (MTA-STS), and Google
                Public DNS.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-line/60 pt-5 font-mono text-[10px] uppercase tracking-wider text-mist/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 DomainScore · MIT License</p>
          <p>Built for authorized testing only</p>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <div className="relative">
      <Header />
      <main>
        <Hero />
        <ScannerSection />
        <ChecksSection />
        <ScoringSection />
        <MethodSection />
      </main>
      <Footer />
    </div>
  );
}
