/** Accepts URLs, wildcards, trailing dots and mixed case. */
export function normalizeDomain(raw: string): string | null {
  if (typeof raw !== "string") return null;

  let value = raw.trim().toLowerCase();
  if (!value) return null;

  value = value.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");
  value = value.split("/")[0] ?? "";
  value = value.split("?")[0] ?? "";
  value = value.split("#")[0] ?? "";
  value = value.replace(/:\d+$/, "");
  value = value.replace(/^\*\./, "");
  value = value.replace(/\.$/, "");

  if (value.length === 0 || value.length > 253) return null;
  if (!/^(?!-)[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})+$/.test(value)) return null;

  return value;
}

const BLOCKED_SUFFIXES = [
  ".local",
  ".localhost",
  ".internal",
  ".test",
  ".invalid",
  ".example",
  ".home.arpa",
  ".onion",
];

export function blockedReason(domain: string): string | null {
  if (domain === "localhost" || domain.endsWith(".localhost")) {
    return "Localhost cannot be scanned.";
  }
  if (BLOCKED_SUFFIXES.some((suffix) => domain.endsWith(suffix))) {
    return "Reserved or internal domains cannot be scanned.";
  }
  if (domain.split(".").length < 2) {
    return "Enter a full domain, for example example.com.";
  }
  return null;
}
