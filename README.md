<div align="center">

<img src="docs/screenshots/hero.png" alt="DomainScore — domain security scorecard" width="860" />

# 🛡️ DomainScore

**Your domain has a security grade. Find out what it is — and what to fix.**

A transparent, passive domain security scorecard covering TLS, HTTP headers, email authentication, and DNS resilience.

[![License: MIT](https://img.shields.io/github/license/SHARAT-S-UNNITHAN/domain-security-scorecard?style=flat-square&color=3b82f6)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-15-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Tests](https://img.shields.io/badge/tests-20%20passing-b8ff3d?style=flat-square)](lib/checks.test.ts)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-9b8cff?style=flat-square)](https://github.com/SHARAT-S-UNNITHAN/domain-security-scorecard/pulls)

[Features](#-features) · [Checks](#-what-it-checks) · [Scoring](#-scoring) · [Quick start](#-quick-start) · [API](#-api) · [Credits](#-credits)

</div>

---

## ✨ What it is

**DomainScore** runs a passive security audit of a domain and returns a clear **A+ → F grade** with a per-check breakdown. It looks at the controls that actually stop common attacks:

- 🔐 **Transport** — valid TLS, HTTPS availability, HTTP→HTTPS redirects, and HSTS
- 🧱 **HTTP headers** — CSP, clickjacking protection, `nosniff`, referrer and permissions policy
- 📧 **Email integrity** — SPF, DMARC, DKIM, and MTA-STS
- 🌐 **DNS resilience** — CAA, DNSSEC, and nameserver redundancy

No exploitation. No brute force. No accounts, API keys, or hosted services required. It runs entirely on your machine.

> **DomainScore is a self-assessment tool.** Only scan domains you own or have written permission to assess. A good grade reduces risk; it does not prove a domain is unhackable.

## 🎯 Features

| | Feature | Description |
|---|---|---|
| 🔍 | **19 real checks** | DNS, TLS, HTTP headers, and email authentication, scored out of 100 points. |
| 🧮 | **Transparent scoring** | Every point is deterministic and explained. See exactly why a domain got its grade. |
| ⚡ | **Fast** | Checks run in parallel. Most domains finish in a few seconds. |
| 📊 | **Actionable report** | Grade, category breakdown, status per check, evidence, and a concrete fix for every warning. |
| 🌍 | **Reliable DNS** | DNS-over-HTTPS (Google Public DNS) with native DNS fallback, even when a local resolver is broken. |
| 📥 | **JSON export** | Download the full report for tickets, reports, or further analysis. |
| 🛡️ | **Safe by design** | Passive lookups only; private and reserved targets are rejected. |
| 🎨 | **Responsive UI** | A fast, dark security console that works on desktop and mobile. |

## 📸 Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/hero.png" alt="DomainScore landing page with sample audit" />
      <br /><sub><b>Landing page</b> — sample audit and score ring</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/report.png" alt="DomainScore report with grade and category breakdown" />
      <br /><sub><b>Report</b> — grade, categories, and check details</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/screenshots/mobile.png" alt="DomainScore on mobile" />
      <br /><sub><b>Mobile</b> — responsive audit view</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/screenshots/full-page.png" alt="Full page DomainScore report" />
      <br /><sub><b>Full report</b> — every check and recommendation</sub>
    </td>
  </tr>
</table>

## 🔬 What it checks

### Transport — 30 points

| Check | Points | What passes |
|---|---:|---|
| TLS certificate | 10 | Trusted chain, correct hostname, not expiring within 30 days |
| HTTPS availability | 8 | Site responds over HTTPS on port 443 |
| HTTP → HTTPS redirect | 6 | Plain HTTP redirects to HTTPS (or isn't served at all) |
| HSTS | 6 | `max-age ≥ 15552000`, plus `includeSubDomains` and `preload` |

### HTTP headers — 25 points

| Check | Points | What passes |
|---|---:|---|
| Content-Security-Policy | 7 | Enforced CSP without `unsafe-inline` / `unsafe-eval` |
| Clickjacking protection | 5 | `X-Frame-Options: DENY/SAMEORIGIN` or CSP `frame-ancestors` |
| X-Content-Type-Options | 4 | `nosniff` |
| Referrer-Policy | 4 | A safe policy, never `unsafe-url` |
| Permissions-Policy | 3 | Unused browser features are restricted |
| Cross-origin isolation | 2 | Strong COOP or CORP header |

### Email integrity — 30 points

| Check | Points | What passes |
|---|---:|---|
| SPF record | 8 | Exactly one valid `v=spf1` record, no `+all`, ≤10 lookups |
| SPF enforcement | 4 | Ends with `-all` (hard fail) |
| DMARC policy | 8 | `p=reject`; `quarantine` and `none` receive partial credit |
| DMARC reporting | 3 | `rua=` aggregate reports are configured |
| DKIM signing | 4 | A key is found at a common selector |
| MTA-STS | 3 | `_mta-sts` policy record is published |

### DNS resilience — 15 points

| Check | Points | What passes |
|---|---:|---|
| CAA records | 4 | `issue` / `issuewild` restrict who can issue certificates |
| DNSSEC | 6 | A DS record is published |
| Nameserver redundancy | 5 | At least two delegated nameservers |

> Custom DKIM selectors can't be guessed remotely, so that check warns instead of failing. If DNSSEC/DNS lookups are temporarily unavailable, the check is marked **Info** and does not lower the score.

## 🧮 Scoring

The final score is the weighted percentage of **100 possible points**.

| Grade | Score | Meaning |
|---|---|---:|
| **A+** | 95–100 | Excellent posture |
| **A** | 90–94 | Strong posture |
| **B** | 80–89 | Good, minor gaps |
| **C** | 70–79 | Needs attention |
| **D** | 60–69 | Weak controls |
| **F** | 0–59 | High risk |

Every check returns one of four states:

| Status | Meaning |
|---|---|
| ✅ **Pass** | The control is present and correctly configured. |
| ⚠️ **Warn** | Present but weak, or impossible to verify remotely. |
| ❌ **Fail** | Missing or insecure. |
| ℹ️ **Info** | Could not be evaluated; no penalty applied. |

## 🚀 Quick start

```bash
# Clone
git clone https://github.com/SHARAT-S-UNNITHAN/domain-security-scorecard.git
cd domain-security-scorecard

# Install
npm install

# Run
npm run dev
```

Open **http://localhost:3000**, enter a domain you own, and run the audit. Click **View sample report** to explore the UI without scanning anything.

### Production

```bash
npm run build
npm start
```

No environment variables are required. Optionally set `NEXT_PUBLIC_SITE_URL` if you deploy it somewhere and want absolute social-preview URLs.

### Tests

```bash
npm test          # 20 unit tests
npm run test:watch
```

### Regenerate screenshots

```bash
npm run build && npm start   # terminal 1
npm run shots                # terminal 2 (uses local Edge/Chrome)
```

## 🔌 API

`POST /api/score` accepts JSON and returns a full report.

```bash
curl -X POST http://localhost:3000/api/score \
  -H "Content-Type: application/json" \
  -d '{"domain":"example.com"}'
```

| Field | Type | Required | Description |
|---|---|---|---|
| `domain` | `string` | ✅ | Domain or URL. Normalized server-side. |

Example response (trimmed):

```json
{
  "report": {
    "domain": "example.com",
    "scannedAt": "2026-12-13T09:30:00.000Z",
    "durationMs": 3180,
    "score": 72,
    "grade": "C",
    "categories": [
      { "id": "transport", "label": "Transport", "earned": 24, "max": 30 },
      { "id": "headers", "label": "HTTP headers", "earned": 18, "max": 25 },
      { "id": "email", "label": "Email integrity", "earned": 21, "max": 30 },
      { "id": "dns", "label": "DNS resilience", "earned": 9, "max": 15 }
    ],
    "checks": [
      {
        "id": "tls",
        "title": "TLS certificate",
        "category": "transport",
        "status": "pass",
        "points": 10,
        "maxPoints": 10,
        "summary": "Valid, trusted certificate on port 443.",
        "details": ["Issuer: Let's Encrypt", "Protocol: TLSv1.3"]
      }
    ],
    "warnings": []
  }
}
```

**Status codes:** `200` report · `400` invalid/private/reserved domain · `429` rate limited · `500` unexpected failure.

- Rate limit: **8 scans per minute per IP**
- Report cache: **5 minutes**, in memory only
- Private, loopback, link-local, and reserved domains are rejected before scanning

## 🏗️ How it works

```text
┌──────────────┐    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
│   Validate   │ →  │   Resolve    │ →  │  Inspect     │ →  │    Score     │
│   domain     │    │   DNS / TLS  │    │  headers &   │    │  & grade     │
│   + SSRF     │    │   via DoH    │    │  email policy│    │  100 points  │
└──────────────┘    └──────────────┘    └──────────────┘    └──────────────┘
```

1. **Validate** — normalize the input, reject IPs, localhost, internal suffixes, and domains resolving to private addresses.
2. **Resolve** — query A/AAAA, TXT, CAA, NS, and DS records in parallel via DNS-over-HTTPS, with native DNS fallback.
3. **Inspect** — perform a TLS handshake, fetch the HTTPS response headers, and evaluate SPF, DMARC, DKIM, and MTA-STS.
4. **Score** — apply deterministic points, build category totals, assign a grade, and return actionable advice.

## 📁 Project structure

```text
domain-security-scorecard/
├─ app/
│  ├─ api/score/route.ts     # Validation, rate limiting, cache, scan endpoint
│  ├─ page.tsx               # Landing page, sample audit, methodology
│  ├─ layout.tsx             # Metadata and theme
│  ├─ opengraph-image.tsx    # Generated social preview
│  └─ globals.css            # Theme tokens and component styles
├─ components/
│  ├─ Scanner.tsx            # Audit form, report, categories, checks
│  ├─ ScoreRing.tsx          # Animated grade ring
│  └─ icons.tsx              # Inline SVG icon set
├─ lib/
│  ├─ checks.ts              # All 19 checks and the scan orchestrator
│  ├─ checks.test.ts         # Vitest unit tests
│  ├─ dns.ts                 # DoH + native DNS resolvers
│  ├─ tls.ts                 # TLS handshake and certificate inspection
│  ├─ http.ts                # Timeout-safe HTTPS fetcher
│  ├─ scoring.ts             # Points, categories, grades
│  ├─ normalize.ts           # Domain normalization and blocklist
│  ├─ ip.ts                  # Public/private IP detection
│  ├─ demo.ts                # Sample report
│  └─ types.ts               # Shared types and category metadata
├─ scripts/screenshot.mjs    # Playwright screenshot capture
├─ docs/screenshots/         # README images
└─ LICENSE
```

## 🔒 Privacy & ethics

- **Passive only** — DNS lookups, a TLS handshake, and benign HTTPS GET requests. No exploitation or credential attacks.
- **No database** — reports live in memory for five minutes to speed up repeat scans and are then discarded.
- **No tracking** — no analytics, no cookies, no third-party scripts.
- **Public data only** — the audit uses public DNS and public HTTPS responses.
- **DNS-over-HTTPS** — DNS queries are sent to Google Public DNS (`dns.google`) for reliability, with native DNS as a fallback.
- **Authorized targets only** — you are responsible for ensuring you have permission to assess a domain.

## 🧰 Tech stack

- [Next.js 15](https://nextjs.org) — App Router and Route Handlers
- [React 19](https://react.dev) + [TypeScript 5](https://www.typescriptlang.org)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Vitest](https://vitest.dev) — 20 unit tests
- [Playwright](https://playwright.dev) — README screenshots
- Node.js `dns`, `tls`, and `fetch`

## 🧪 Test coverage

The test suite covers the deterministic core:

- Domain normalization and reserved-domain blocking
- Public/private IP classification
- Grade thresholds and category score maths
- SPF parsing: valid, duplicate, `+all`, soft fail, lookup limit
- DMARC parsing: `none`, `quarantine`, `reject`, and reporting
- Demo report point budgets

```bash
npm test
# Test Files  1 passed (1)
# Tests       20 passed (20)
```

## 🤝 Contributing

Contributions are welcome — especially new checks, RFC-aligned scoring improvements, and UI polish.

1. Fork the repo and create a branch.
2. Add or update tests (`npm test`).
3. Make sure `npm run build` passes.
4. Open a pull request describing the change.

Please keep checks passive and non-exploitative.

## 🙌 Credits

Built with care by **[Sharat S Unnithan](https://github.com/SHARAT-S-UNNITHAN)**.

Standing on the shoulders of excellent security resources:

- [OWASP Secure Headers Project](https://owasp.org/www-project-secure-headers/) — header guidance
- [MDN Web Docs](https://developer.mozilla.org/) — HTTP and web platform references
- [RFC 7208](https://www.rfc-editor.org/rfc/rfc7208) — SPF
- [RFC 7489](https://www.rfc-editor.org/rfc/rfc7489) — DMARC
- [RFC 6376](https://www.rfc-editor.org/rfc/rfc6376) — DKIM
- [RFC 8461](https://www.rfc-editor.org/rfc/rfc8461) — MTA-STS
- [RFC 6797](https://www.rfc-editor.org/rfc/rfc6797) — HSTS
- [RFC 8659](https://www.rfc-editor.org/rfc/rfc8659) — CAA
- [Google Public DNS](https://developers.google.com/speed/public-dns/docs/doh) — DNS-over-HTTPS
- [Next.js](https://nextjs.org), [Tailwind CSS](https://tailwindcss.com), [Vitest](https://vitest.dev), and [Playwright](https://playwright.dev)

And thanks to everyone who maintains the open security tooling that inspired this project.

## 📄 License

Released under the [MIT License](LICENSE). © 2026 Sharat S Unnithan.

---

<div align="center">

**DomainScore** — audit the controls that stop spoofing, downgrade attacks, and browser-side exploitation.

[⭐ Star the repo](https://github.com/SHARAT-S-UNNITHAN/domain-security-scorecard/stargazers) · [🐛 Report an issue](https://github.com/SHARAT-S-UNNITHAN/domain-security-scorecard/issues) · [🔐 Authorized testing only](LICENSE)

</div>
