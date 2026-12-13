import { describe, expect, it } from "vitest";
import { dmarcChecks, spfChecks, spfLookupCount } from "./checks";
import { DEMO_REPORT } from "./demo";
import { isPublicIp } from "./ip";
import { blockedReason, normalizeDomain } from "./normalize";
import { computeScore, gradeFor } from "./scoring";

describe("normalizeDomain", () => {
  it("normalizes URLs, ports, wildcards and trailing dots", () => {
    expect(normalizeDomain("https://Example.COM:443/path?q=1")).toBe("example.com");
    expect(normalizeDomain("*.example.com.")).toBe("example.com");
    expect(normalizeDomain("  EXAMPLE.com  ")).toBe("example.com");
  });

  it("rejects empty, malformed, and single-label input", () => {
    expect(normalizeDomain("")).toBeNull();
    expect(normalizeDomain("not a domain")).toBeNull();
    expect(normalizeDomain("localhost")).toBeNull();
    expect(normalizeDomain("-bad.example.com")).toBeNull();
  });
});

describe("blockedReason", () => {
  it("blocks local and reserved destinations", () => {
    expect(blockedReason("localhost")).toMatch(/localhost/i);
    expect(blockedReason("printer.local")).toMatch(/reserved/i);
    expect(blockedReason("site.internal")).toMatch(/reserved/i);
  });

  it("allows public domains", () => {
    expect(blockedReason("example.com")).toBeNull();
  });
});

describe("isPublicIp", () => {
  it("accepts public addresses", () => {
    expect(isPublicIp("1.1.1.1")).toBe(true);
    expect(isPublicIp("2606:4700:4700::1111")).toBe(true);
  });

  it("rejects private, loopback, link-local and reserved addresses", () => {
    expect(isPublicIp("127.0.0.1")).toBe(false);
    expect(isPublicIp("10.0.0.1")).toBe(false);
    expect(isPublicIp("172.16.0.1")).toBe(false);
    expect(isPublicIp("192.168.1.1")).toBe(false);
    expect(isPublicIp("169.254.1.1")).toBe(false);
    expect(isPublicIp("::1")).toBe(false);
    expect(isPublicIp("fe80::1")).toBe(false);
    expect(isPublicIp("fc00::1")).toBe(false);
  });
});

describe("scoring", () => {
  it("maps scores to grades", () => {
    expect(gradeFor(98)).toBe("A+");
    expect(gradeFor(92)).toBe("A");
    expect(gradeFor(85)).toBe("B");
    expect(gradeFor(75)).toBe("C");
    expect(gradeFor(62)).toBe("D");
    expect(gradeFor(20)).toBe("F");
  });

  it("computes category totals and a 0-100 score", () => {
    const result = computeScore(DEMO_REPORT.checks);
    expect(result.score).toBe(DEMO_REPORT.score);
    expect(result.grade).toBe(DEMO_REPORT.grade);
    expect(result.categories.map((category) => category.max)).toEqual([30, 25, 30, 15]);
    expect(result.categories.reduce((sum, category) => sum + category.earned, 0)).toBe(72);
  });

  it("keeps every demo check within its point budget", () => {
    for (const check of DEMO_REPORT.checks) {
      expect(check.points).toBeGreaterThanOrEqual(0);
      expect(check.points).toBeLessThanOrEqual(check.maxPoints);
    }
  });
});

describe("SPF", () => {
  it("counts DNS lookups", () => {
    expect(
      spfLookupCount(
        "v=spf1 include:_spf.example.com a mx ptr exists:example.net redirect=_spf.example.org -all",
      ),
    ).toBe(6);
  });

  it("fails when no SPF record exists", () => {
    const [base, enforcement] = spfChecks([]);
    expect(base.status).toBe("fail");
    expect(base.points).toBe(0);
    expect(enforcement.status).toBe("fail");
  });

  it("passes a single valid record with -all", () => {
    const [base, enforcement] = spfChecks(["v=spf1 include:_spf.example.com -all"]);
    expect(base.status).toBe("pass");
    expect(base.points).toBe(8);
    expect(enforcement.status).toBe("pass");
    expect(enforcement.points).toBe(4);
  });

  it("fails duplicate SPF records", () => {
    const [base] = spfChecks([
      "v=spf1 include:_spf.example.com -all",
      "v=spf1 include:_spf.other.com -all",
    ]);
    expect(base.status).toBe("fail");
    expect(base.summary).toMatch(/multiple/i);
  });

  it("fails +all", () => {
    const [base] = spfChecks(["v=spf1 +all"]);
    expect(base.status).toBe("fail");
    expect(base.summary).toMatch(/\+all/i);
  });

  it("warns on soft fail", () => {
    const [base, enforcement] = spfChecks(["v=spf1 include:_spf.example.com ~all"]);
    expect(base.status).toBe("pass");
    expect(enforcement.status).toBe("warn");
    expect(enforcement.points).toBe(2);
  });

  it("warns when the lookup limit is exceeded", () => {
    const includes = Array.from({ length: 11 }, (_, index) => `include:_spf${index}.example.com`);
    const [base] = spfChecks([`v=spf1 ${includes.join(" ")} -all`]);
    expect(base.status).toBe("warn");
    expect(base.summary).toMatch(/10-lookup/i);
  });
});

describe("DMARC", () => {
  it("fails when missing", () => {
    const [policy, reporting] = dmarcChecks([]);
    expect(policy.status).toBe("fail");
    expect(reporting.status).toBe("fail");
  });

  it("warns for p=none and passes reporting with rua", () => {
    const [policy, reporting] = dmarcChecks([
      "v=DMARC1; p=none; rua=mailto:dmarc@example.com",
    ]);
    expect(policy.status).toBe("warn");
    expect(policy.points).toBe(4);
    expect(reporting.status).toBe("pass");
    expect(reporting.points).toBe(3);
  });

  it("passes p=reject", () => {
    const [policy] = dmarcChecks(["v=DMARC1; p=reject; rua=mailto:dmarc@example.com"]);
    expect(policy.status).toBe("pass");
    expect(policy.points).toBe(8);
  });

  it("warns for p=quarantine", () => {
    const [policy] = dmarcChecks(["v=DMARC1; p=quarantine"]);
    expect(policy.status).toBe("warn");
    expect(policy.points).toBe(6);
  });
});
