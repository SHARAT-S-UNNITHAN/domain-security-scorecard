import {
  checkDnssec,
  resolveAddresses,
  resolveCaa,
  resolveNs,
  resolveTxt,
  type DnssecResult,
} from "./dns";
import { fetchPage, type PageResult } from "./http";
import { isPublicIp } from "./ip";
import { computeScore, statusFor } from "./scoring";
import { inspectTls, type TlsInfo } from "./tls";
import type { ScoreReport, SecurityCheck } from "./types";

const DKIM_SELECTORS = [
  "default",
  "google",
  "selector1",
  "selector2",
  "k1",
  "s1",
  "s2",
  "mail",
  "dkim",
  "smtp",
  "mandrill",
  "amazonses",
];

export class PrivateAddressError extends Error {
  constructor() {
    super("This domain resolves to a private or reserved address and cannot be scanned.");
    this.name = "PrivateAddressError";
  }
}

interface CaaRecordLike {
  issue?: string;
  issuewild?: string;
  iodef?: string;
}

interface ScanContext {
  domain: string;
  tls: TlsInfo;
  https: PageResult;
  http: PageResult;
  txt: string[];
  dmarc: string[];
  mtaSts: string[];
  caa: CaaRecordLike[];
  ns: string[];
  dnssec: DnssecResult;
  dkim: Array<{ selector: string; records: string[] }>;
}

function header(page: PageResult, name: string): string | null {
  return page.headers?.get(name) ?? null;
}

function certificateCheck(tls: TlsInfo): SecurityCheck {
  const base = {
    id: "tls",
    title: "TLS certificate",
    category: "transport" as const,
    maxPoints: 10,
  };

  if (!tls.connected) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: tls.error ?? "Could not establish a TLS connection.",
      advice: "Serve HTTPS on port 443 with a certificate from a trusted certificate authority.",
    };
  }

  const details = [
    tls.subject ? `Subject: ${tls.subject}` : null,
    tls.issuer ? `Issuer: ${tls.issuer}` : null,
    tls.protocol ? `Protocol: ${tls.protocol}` : null,
    tls.validTo ? `Expires: ${new Date(tls.validTo).toISOString().slice(0, 10)}` : null,
    tls.daysRemaining !== undefined ? `Days remaining: ${tls.daysRemaining}` : null,
  ].filter((item): item is string => Boolean(item));

  if (!tls.authorized) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: tls.error ?? "The certificate is not trusted.",
      details,
      advice: "Install a valid certificate for this exact hostname and keep the chain complete.",
    };
  }

  if (tls.daysRemaining !== undefined && tls.daysRemaining <= 0) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "The TLS certificate has expired.",
      details,
      advice: "Renew the certificate and automate renewal to avoid future outages.",
    };
  }

  if (tls.daysRemaining !== undefined && tls.daysRemaining < 30) {
    return {
      ...base,
      status: "warn",
      points: 6,
      summary: `Certificate is valid but expires in ${tls.daysRemaining} days.`,
      details,
      advice: "Renew before expiry and automate certificate renewal.",
    };
  }

  return {
    ...base,
    status: "pass",
    points: 10,
    summary: "Valid, trusted certificate on port 443.",
    details,
  };
}

function httpsCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "https",
    title: "HTTPS availability",
    category: "transport" as const,
    maxPoints: 8,
  };

  if (!page.ok) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: `HTTPS request failed: ${page.error ?? "unknown error"}.`,
      advice: "Make the site reachable over HTTPS on port 443.",
    };
  }

  if (page.status >= 500) {
    return {
      ...base,
      status: "warn",
      points: 4,
      summary: `HTTPS is reachable but returned HTTP ${page.status}.`,
      advice: "Investigate the server error; availability is part of a secure baseline.",
    };
  }

  return {
    ...base,
    status: "pass",
    points: 8,
    summary: `HTTPS responded with HTTP ${page.status}.`,
  };
}

function redirectCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "http-redirect",
    title: "HTTP to HTTPS redirect",
    category: "transport" as const,
    maxPoints: 6,
  };

  if (!page.ok) {
    return {
      ...base,
      status: "pass",
      points: 6,
      summary: "Plain HTTP is not served — the site is HTTPS-only.",
      advice: "Keep port 80 closed, or redirect it to HTTPS if you need to serve it at all.",
    };
  }

  if (page.status >= 300 && page.status < 400) {
    const location = page.location ?? "";
    if (/^https:\/\//i.test(location)) {
      return {
        ...base,
        status: "pass",
        points: 6,
        summary: `HTTP ${page.status} redirects to HTTPS.`,
        details: [`Location: ${location}`],
      };
    }
    return {
      ...base,
      status: "warn",
      points: 2,
      summary: "HTTP redirects, but not to an HTTPS URL.",
      details: [location ? `Location: ${location}` : "No Location header."],
      advice: "Redirect all plain HTTP requests to the HTTPS origin with a 301 or 308.",
    };
  }

  return {
    ...base,
    status: "fail",
    points: 0,
    summary: `Plain HTTP responds with HTTP ${page.status} instead of redirecting.`,
    advice: "Send a 301 or 308 redirect from HTTP to HTTPS.",
  };
}

function hstsCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "hsts",
    title: "Strict-Transport-Security",
    category: "transport" as const,
    maxPoints: 6,
  };

  if (!page.headers) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "Website headers could not be read.",
      advice: "Serve the site over HTTPS so response headers can be evaluated.",
    };
  }

  const value = header(page, "strict-transport-security");
  if (!value) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "HSTS header is missing.",
      advice:
        "Add Strict-Transport-Security with a max-age of at least 15552000 seconds, then includeSubDomains and preload when ready.",
    };
  }

  const maxAge = Number(value.match(/max-age\s*=\s*(\d+)/i)?.[1] ?? 0);
  const includeSubdomains = /includeSubDomains/i.test(value);
  const preload = /preload/i.test(value);

  let points = 0;
  if (maxAge >= 15_552_000) points += 4;
  else if (maxAge > 0) points += 2;
  if (includeSubdomains) points += 1;
  if (preload) points += 1;

  const details = [
    `max-age=${maxAge}`,
    includeSubdomains ? "includeSubDomains enabled" : "includeSubDomains missing",
    preload ? "preload enabled" : "preload not set",
  ];

  if (points >= 6) {
    return {
      ...base,
      status: "pass",
      points: 6,
      summary: "Strong HSTS policy with subdomains and preload.",
      details,
    };
  }

  return {
    ...base,
    status: statusFor(points, 6),
    points,
    summary:
      maxAge > 0
        ? "HSTS is present but the policy can be stronger."
        : "HSTS is present without a usable max-age.",
    details,
    advice:
      "Use max-age=31536000; includeSubDomains; preload once every subdomain supports HTTPS.",
  };
}

function cspCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "csp",
    title: "Content-Security-Policy",
    category: "headers" as const,
    maxPoints: 7,
  };

  if (!page.headers) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "Website headers could not be read.",
      advice: "Serve the site over HTTPS so response headers can be evaluated.",
    };
  }

  const csp = header(page, "content-security-policy");
  const reportOnly = header(page, "content-security-policy-report-only");

  if (!csp && reportOnly) {
    return {
      ...base,
      status: "warn",
      points: 3,
      summary: "Only a report-only CSP is configured.",
      details: [reportOnly],
      advice: "Move from Content-Security-Policy-Report-Only to an enforcing policy.",
    };
  }

  if (!csp) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "No Content-Security-Policy header.",
      advice:
        "Start with a restrictive default-src, then allow only the script, style, and image origins you need.",
    };
  }

  const directives = csp.split(";").map((directive) => directive.trim());
  const scriptDirective =
    directives.find((directive) => /^script-src\b/i.test(directive)) ??
    directives.find((directive) => /^default-src\b/i.test(directive));
  const allowsUnsafe = Boolean(
    scriptDirective && /unsafe-inline|unsafe-eval/i.test(scriptDirective),
  );

  if (allowsUnsafe) {
    return {
      ...base,
      status: "warn",
      points: 4,
      summary: "CSP is present but allows unsafe inline or eval scripts.",
      details: [csp],
      advice: "Replace unsafe-inline and unsafe-eval with nonces or hashes.",
    };
  }

  return {
    ...base,
    status: "pass",
    points: 7,
    summary: "Content-Security-Policy is enforced without unsafe script sources.",
    details: [csp],
  };
}

function frameCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "frame-ancestors",
    title: "Clickjacking protection",
    category: "headers" as const,
    maxPoints: 5,
  };

  if (!page.headers) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "Website headers could not be read.",
    };
  }

  const xfo = header(page, "x-frame-options")?.trim().toLowerCase() ?? "";
  const csp = header(page, "content-security-policy") ?? "";
  const hasFrameAncestors = /frame-ancestors/i.test(csp);

  if (xfo === "deny" || xfo === "sameorigin" || hasFrameAncestors) {
    return {
      ...base,
      status: "pass",
      points: 5,
      summary: hasFrameAncestors
        ? "Framing is restricted by CSP frame-ancestors."
        : `Framing is restricted by X-Frame-Options: ${xfo}.`,
      details: [
        xfo ? `X-Frame-Options: ${xfo}` : null,
        hasFrameAncestors ? "CSP frame-ancestors present" : null,
      ].filter((item): item is string => Boolean(item)),
    };
  }

  return {
    ...base,
    status: xfo ? "warn" : "fail",
    points: xfo ? 2 : 0,
    summary: xfo
      ? `X-Frame-Options uses a weak or deprecated value: ${xfo}.`
      : "No clickjacking protection header.",
    advice: "Send X-Frame-Options: DENY, or use CSP frame-ancestors 'none'.",
  };
}

function contentTypeCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "nosniff",
    title: "X-Content-Type-Options",
    category: "headers" as const,
    maxPoints: 4,
  };
  const value = page.headers ? header(page, "x-content-type-options") : null;
  if (value && /nosniff/i.test(value)) {
    return {
      ...base,
      status: "pass",
      points: 4,
      summary: "nosniff is enabled.",
      details: [value],
    };
  }
  return {
    ...base,
    status: "fail",
    points: 0,
    summary: "X-Content-Type-Options: nosniff is missing.",
    advice: "Add X-Content-Type-Options: nosniff to every response.",
  };
}

function referrerCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "referrer-policy",
    title: "Referrer-Policy",
    category: "headers" as const,
    maxPoints: 4,
  };
  const value = page.headers ? header(page, "referrer-policy") : null;
  if (!value) {
    return {
      ...base,
      status: "fail",
      points: 0,
      summary: "Referrer-Policy is missing.",
      advice: "Use strict-origin-when-cross-origin or no-referrer.",
    };
  }
  if (/unsafe-url/i.test(value)) {
    return {
      ...base,
      status: "warn",
      points: 2,
      summary: "Referrer-Policy allows full URL leakage.",
      details: [value],
      advice: "Replace unsafe-url with strict-origin-when-cross-origin.",
    };
  }
  return {
    ...base,
    status: "pass",
    points: 4,
    summary: "A safe Referrer-Policy is configured.",
    details: [value],
  };
}

function permissionsCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "permissions-policy",
    title: "Permissions-Policy",
    category: "headers" as const,
    maxPoints: 3,
  };
  const value = page.headers ? header(page, "permissions-policy") : null;
  if (value) {
    return {
      ...base,
      status: "pass",
      points: 3,
      summary: "Browser features are restricted with Permissions-Policy.",
      details: [value],
    };
  }
  return {
    ...base,
    status: "fail",
    points: 0,
    summary: "Permissions-Policy is missing.",
    advice: "Disable unused browser features such as camera, microphone, and geolocation.",
  };
}

function crossOriginCheck(page: PageResult): SecurityCheck {
  const base = {
    id: "cross-origin",
    title: "Cross-origin isolation",
    category: "headers" as const,
    maxPoints: 2,
  };
  const coop = page.headers ? header(page, "cross-origin-opener-policy")?.toLowerCase() : null;
  const corp = page.headers ? header(page, "cross-origin-resource-policy")?.toLowerCase() : null;

  const strongCoop = coop === "same-origin" || coop === "same-origin-allow-popups";
  const strongCorp = corp === "same-origin" || corp === "same-site";

  if (strongCoop || strongCorp) {
    return {
      ...base,
      status: "pass",
      points: 2,
      summary: "Cross-Origin-Opener-Policy or Cross-Origin-Resource-Policy is set.",
      details: [
        coop ? `Cross-Origin-Opener-Policy: ${coop}` : null,
        corp ? `Cross-Origin-Resource-Policy: ${corp}` : null,
      ].filter((item): item is string => Boolean(item)),
    };
  }

  return {
    ...base,
    status: coop || corp ? "warn" : "fail",
    points: coop || corp ? 1 : 0,
    summary: "Cross-origin isolation headers are missing or weak.",
    advice: "Use Cross-Origin-Opener-Policy: same-origin and a suitable CORP value.",
  };
}

export function spfLookupCount(record: string): number {
  return record
    .split(/\s+/)
    .slice(1)
    .filter((term) =>
      /^(include:|a(?::|$)|mx(?::|$)|ptr(?::|$)|exists:|redirect=)/i.test(term),
    ).length;
}

export function spfChecks(txt: string[]): [SecurityCheck, SecurityCheck] {
  const records = txt.filter((record) => /^v=spf1(\s|$)/i.test(record));
  const record = records[0];
  const lookups = record ? spfLookupCount(record) : 0;
  const allowsAll = record ? /(?:^|\s)\+?all(?:\s|$)/i.test(record) : false;

  let base: SecurityCheck;
  if (records.length === 0) {
    base = {
      id: "spf",
      title: "SPF record",
      category: "email",
      maxPoints: 8,
      status: "fail",
      points: 0,
      summary: "No SPF record was found.",
      advice: "Publish a single v=spf1 TXT record listing only the senders you use.",
    };
  } else if (records.length > 1) {
    base = {
      id: "spf",
      title: "SPF record",
      category: "email",
      maxPoints: 8,
      status: "fail",
      points: 0,
      summary: `Multiple SPF records found (${records.length}); receivers may reject all of them.`,
      details: records,
      advice: "Merge the records into one v=spf1 record.",
    };
  } else if (allowsAll) {
    base = {
      id: "spf",
      title: "SPF record",
      category: "email",
      maxPoints: 8,
      status: "fail",
      points: 0,
      summary: "SPF uses +all, which authorizes every sender.",
      details: [record],
      advice: "Replace +all with -all after confirming all legitimate senders are listed.",
    };
  } else if (lookups > 10) {
    base = {
      id: "spf",
      title: "SPF record",
      category: "email",
      maxPoints: 8,
      status: "warn",
      points: 4,
      summary: `SPF record exceeds the 10-lookup limit (${lookups} lookups).`,
      details: [record],
      advice: "Flatten includes or use an SPF macro service to stay within the RFC limit.",
    };
  } else {
    base = {
      id: "spf",
      title: "SPF record",
      category: "email",
      maxPoints: 8,
      status: "pass",
      points: 8,
      summary: "A single valid SPF record is published.",
      details: [record, `DNS lookups: ${lookups}/10`],
    };
  }

  let strict: SecurityCheck;
  if (!record || records.length > 1) {
    strict = {
      id: "spf-all",
      title: "SPF enforcement",
      category: "email",
      maxPoints: 4,
      status: "fail",
      points: 0,
      summary: "SPF cannot be evaluated because the record is missing or duplicated.",
      advice: "Publish one SPF record that ends with -all.",
    };
  } else if (/(?:^|\s)-all(?:\s|$)/i.test(record)) {
    strict = {
      id: "spf-all",
      title: "SPF enforcement",
      category: "email",
      maxPoints: 4,
      status: "pass",
      points: 4,
      summary: "SPF ends with -all (hard fail).",
      details: [record],
    };
  } else if (/(?:^|\s)~all(?:\s|$)/i.test(record)) {
    strict = {
      id: "spf-all",
      title: "SPF enforcement",
      category: "email",
      maxPoints: 4,
      status: "warn",
      points: 2,
      summary: "SPF ends with ~all (soft fail).",
      details: [record],
      advice: "Move to -all once you have monitored legitimate mail sources.",
    };
  } else if (/(?:^|\s)\?all(?:\s|$)/i.test(record)) {
    strict = {
      id: "spf-all",
      title: "SPF enforcement",
      category: "email",
      maxPoints: 4,
      status: "warn",
      points: 1,
      summary: "SPF uses ?all (neutral), which provides almost no protection.",
      details: [record],
      advice: "Use -all to reject unauthorized senders.",
    };
  } else {
    strict = {
      id: "spf-all",
      title: "SPF enforcement",
      category: "email",
      maxPoints: 4,
      status: "fail",
      points: 0,
      summary: "SPF has no explicit all mechanism.",
      details: [record],
      advice: "End the record with -all.",
    };
  }

  return [base, strict];
}

export function dmarcChecks(dmarc: string[]): [SecurityCheck, SecurityCheck] {
  const record = dmarc.find((item) => /^v=DMARC1(\s|;|$)/i.test(item));
  const policy = record?.match(/(?:^|;)\s*p\s*=\s*(none|quarantine|reject)/i)?.[1]?.toLowerCase();

  let policyCheck: SecurityCheck;
  if (!record) {
    policyCheck = {
      id: "dmarc",
      title: "DMARC policy",
      category: "email",
      maxPoints: 8,
      status: "fail",
      points: 0,
      summary: "No DMARC record was found.",
      advice: "Publish _dmarc TXT with v=DMARC1; p=none first, then move to quarantine and reject.",
    };
  } else if (policy === "reject") {
    policyCheck = {
      id: "dmarc",
      title: "DMARC policy",
      category: "email",
      maxPoints: 8,
      status: "pass",
      points: 8,
      summary: "DMARC enforces p=reject.",
      details: [record],
    };
  } else if (policy === "quarantine") {
    policyCheck = {
      id: "dmarc",
      title: "DMARC policy",
      category: "email",
      maxPoints: 8,
      status: "warn",
      points: 6,
      summary: "DMARC uses p=quarantine.",
      details: [record],
      advice: "Move to p=reject once reports confirm legitimate mail is passing.",
    };
  } else if (policy === "none") {
    policyCheck = {
      id: "dmarc",
      title: "DMARC policy",
      category: "email",
      maxPoints: 8,
      status: "warn",
      points: 4,
      summary: "DMARC is in monitoring mode (p=none).",
      details: [record],
      advice: "Review aggregate reports, then move to p=quarantine and p=reject.",
    };
  } else {
    policyCheck = {
      id: "dmarc",
      title: "DMARC policy",
      category: "email",
      maxPoints: 8,
      status: "warn",
      points: 2,
      summary: "DMARC is present but has no valid p= policy.",
      details: [record],
      advice: "Add p=reject (or p=quarantine while rolling out).",
    };
  }

  const hasRua = Boolean(record && /(?:^|;)\s*rua\s*=/i.test(record));
  const reportingCheck: SecurityCheck = hasRua
    ? {
        id: "dmarc-rua",
        title: "DMARC reporting",
        category: "email",
        maxPoints: 3,
        status: "pass",
        points: 3,
        summary: "Aggregate report address (rua) is configured.",
      }
    : {
        id: "dmarc-rua",
        title: "DMARC reporting",
        category: "email",
        maxPoints: 3,
        status: "fail",
        points: 0,
        summary: record ? "DMARC has no rua= reporting address." : "DMARC is missing.",
        advice: "Add rua=mailto:dmarc@yourdomain.com to receive aggregate reports.",
      };

  return [policyCheck, reportingCheck];
}

function dkimCheck(dkim: ScanContext["dkim"]): SecurityCheck {
  const found = dkim.filter((item) =>
    item.records.some((record) => /v=DKIM1|(?:^|;)\s*p\s*=/i.test(record)),
  );

  if (found.length > 0) {
    return {
      id: "dkim",
      title: "DKIM signing",
      category: "email",
      maxPoints: 4,
      status: "pass",
      points: 4,
      summary: "DKIM keys were found for one or more common selectors.",
      details: found.map((item) => `selector: ${item.selector}`),
    };
  }

  return {
    id: "dkim",
    title: "DKIM signing",
    category: "email",
    maxPoints: 4,
    status: "warn",
    points: 0,
    summary: "No DKIM key found at common selectors.",
    advice:
      "Confirm DKIM is enabled in your mail provider and publish the public key at selector._domainkey. Custom selectors are common, so verify manually.",
  };
}

function mtaStsCheck(mtaSts: string[]): SecurityCheck {
  const record = mtaSts.find((item) => /^v=STSv1(\s|;|$)/i.test(item));
  if (record) {
    return {
      id: "mta-sts",
      title: "MTA-STS",
      category: "email",
      maxPoints: 3,
      status: "pass",
      points: 3,
      summary: "MTA-STS policy record is published.",
      details: [record],
    };
  }
  return {
    id: "mta-sts",
    title: "MTA-STS",
    category: "email",
    maxPoints: 3,
    status: "warn",
    points: 0,
    summary: "No MTA-STS record was found.",
    advice:
      "Publish _mta-sts TXT and host a policy at https://mta-sts.yourdomain/.well-known/mta-sts.txt to require TLS for inbound mail.",
  };
}

function caaCheck(caa: CaaRecordLike[]): SecurityCheck {
  const issues = caa.filter((record) => record.issue || record.issuewild);
  if (issues.length > 0) {
    return {
      id: "caa",
      title: "CAA records",
      category: "dns",
      maxPoints: 4,
      status: "pass",
      points: 4,
      summary: "Certificate Authority Authorization restricts who can issue certificates.",
      details: issues.map((record) =>
        record.issuewild
          ? `issuewild: ${record.issuewild}`
          : `issue: ${record.issue ?? ""}`,
      ),
    };
  }
  if (caa.length > 0) {
    return {
      id: "caa",
      title: "CAA records",
      category: "dns",
      maxPoints: 4,
      status: "warn",
      points: 2,
      summary: "CAA records exist but do not restrict issuance.",
      details: caa.map((record) => record.iodef ? `iodef: ${record.iodef}` : "CAA record"),
      advice: "Add issue and issuewild records for your certificate authority.",
    };
  }
  return {
    id: "caa",
    title: "CAA records",
    category: "dns",
    maxPoints: 4,
    status: "fail",
    points: 0,
    summary: "No CAA records — any certificate authority may issue for this domain.",
    advice: "Add CAA issue and issuewild records for the CA(s) you actually use.",
  };
}

function dnssecCheck(dnssec: DnssecResult): SecurityCheck {
  if (dnssec.error) {
    return {
      id: "dnssec",
      title: "DNSSEC",
      category: "dns",
      maxPoints: 6,
      status: "info",
      points: 6,
      summary: "DNSSEC status could not be verified, so this check was not penalized.",
      details: [dnssec.error],
    };
  }
  if (dnssec.signed) {
    return {
      id: "dnssec",
      title: "DNSSEC",
      category: "dns",
      maxPoints: 6,
      status: "pass",
      points: 6,
      summary: "DNSSEC is enabled and a DS record is published.",
      details: dnssec.records.slice(0, 3),
    };
  }
  return {
    id: "dnssec",
    title: "DNSSEC",
    category: "dns",
    maxPoints: 6,
    status: "fail",
    points: 0,
    summary: "DNSSEC is not enabled.",
    advice: "Enable DNSSEC at your DNS provider and publish the DS record at the registrar.",
  };
}

function nsCheck(ns: string[]): SecurityCheck {
  if (ns.length >= 2) {
    return {
      id: "nameservers",
      title: "Nameserver redundancy",
      category: "dns",
      maxPoints: 5,
      status: "pass",
      points: 5,
      summary: `${ns.length} nameservers are delegated.`,
      details: ns,
    };
  }
  if (ns.length === 1) {
    return {
      id: "nameservers",
      title: "Nameserver redundancy",
      category: "dns",
      maxPoints: 5,
      status: "warn",
      points: 2,
      summary: "Only one nameserver is delegated.",
      details: ns,
      advice: "Use at least two nameservers in different networks for resilience.",
    };
  }
  return {
    id: "nameservers",
    title: "Nameserver redundancy",
    category: "dns",
    maxPoints: 5,
    status: "fail",
    points: 0,
    summary: "No nameservers could be resolved.",
  };
}

export async function scoreDomain(domain: string): Promise<ScoreReport> {
  const started = Date.now();

  const addresses = await resolveAddresses(domain);
  if (addresses.length > 0 && !addresses.every(isPublicIp)) {
    throw new PrivateAddressError();
  }

  const [tls, https, http, txt, dmarc, mtaSts, caa, ns, dnssec, dkim] =
    await Promise.all([
      inspectTls(domain),
      fetchPage(`https://${domain}/`, "follow"),
      fetchPage(`http://${domain}/`, "manual"),
      resolveTxt(domain),
      resolveTxt(`_dmarc.${domain}`),
      resolveTxt(`_mta-sts.${domain}`),
      resolveCaa(domain),
      resolveNs(domain),
      checkDnssec(domain),
      Promise.all(
        DKIM_SELECTORS.map(async (selector) => ({
          selector,
          records: await resolveTxt(`${selector}._domainkey.${domain}`),
        })),
      ),
    ]);

  const context: ScanContext = {
    domain,
    tls,
    https,
    http,
    txt,
    dmarc,
    mtaSts,
    caa,
    ns,
    dnssec,
    dkim,
  };

  const [spf, spfEnforcement] = spfChecks(context.txt);
  const [dmarcPolicy, dmarcReporting] = dmarcChecks(context.dmarc);

  const checks: SecurityCheck[] = [
    certificateCheck(context.tls),
    httpsCheck(context.https),
    redirectCheck(context.http),
    hstsCheck(context.https),
    cspCheck(context.https),
    frameCheck(context.https),
    contentTypeCheck(context.https),
    referrerCheck(context.https),
    permissionsCheck(context.https),
    crossOriginCheck(context.https),
    spf,
    spfEnforcement,
    dmarcPolicy,
    dmarcReporting,
    dkimCheck(context.dkim),
    mtaStsCheck(context.mtaSts),
    caaCheck(context.caa),
    dnssecCheck(context.dnssec),
    nsCheck(context.ns),
  ];

  const { score, grade, categories } = computeScore(checks);
  const warnings: string[] = [];

  if (addresses.length === 0) {
    warnings.push(
      "No public A/AAAA records were found. Web and transport checks may be incomplete.",
    );
  }
  if (dnssec.error) {
    warnings.push(`DNSSEC lookup unavailable: ${dnssec.error}`);
  }
  if (!https.ok) {
    warnings.push(
      "The website could not be reached over HTTPS. Header and transport scores reflect that.",
    );
  }

  return {
    domain,
    scannedAt: new Date().toISOString(),
    durationMs: Date.now() - started,
    score,
    grade,
    checks,
    categories,
    warnings,
  };
}
