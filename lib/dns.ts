import { promises as dns } from "node:dns";

const DNS_TIMEOUT_MS = 4_000;
const DOH_TIMEOUT_MS = 5_000;
const DOH_URL = "https://dns.google/resolve";
const CACHE_TTL_MS = 2 * 60_000;
const CACHE_LIMIT = 500;

type DohType = "TXT" | "CAA" | "NS" | "A" | "AAAA" | "DS";

interface DohAnswer {
  type?: number;
  data?: string;
}

interface CacheEntry {
  expires: number;
  answers: DohAnswer[] | null;
}

const cache = new Map<string, CacheEntry>();

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("DNS timeout")), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * DNS-over-HTTPS is the primary resolver because some local resolvers block or
 * refuse direct DNS queries. Native DNS is used as a fallback.
 */
async function dohQuery(name: string, type: DohType): Promise<DohAnswer[] | null> {
  const key = `${type}|${name}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.answers;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DOH_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${DOH_URL}?name=${encodeURIComponent(name)}&type=${type}`,
      {
        signal: controller.signal,
        headers: { accept: "application/dns-json", "user-agent": "DomainScore/1.0" },
        cache: "no-store",
      },
    );

    if (!response.ok) return null;

    const payload = (await response.json()) as {
      Status?: number;
      Answer?: DohAnswer[];
    };

    const answers = payload.Status === 0 ? (payload.Answer ?? []) : [];
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, { expires: Date.now() + CACHE_TTL_MS, answers });
    return answers;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function parseTxtData(data: string): string {
  const parts = [...data.matchAll(/"((?:\\.|[^"])*)"/g)].map((match) =>
    match[1]!.replace(/\\"/g, '"').replace(/\\\\/g, "\\"),
  );
  return parts.length > 0 ? parts.join("") : data.replace(/^"|"$/g, "");
}

export async function resolveTxt(name: string): Promise<string[]> {
  const answers = await dohQuery(name, "TXT");
  if (answers !== null) {
    return answers
      .filter((answer) => answer.type === 16 && answer.data)
      .map((answer) => parseTxtData(answer.data!));
  }

  try {
    const records = await withTimeout(dns.resolveTxt(name), DNS_TIMEOUT_MS);
    return records.map((chunks) => chunks.join(""));
  } catch {
    return [];
  }
}

export interface DnsCaaRecord {
  issue?: string;
  issuewild?: string;
  iodef?: string;
}

export async function resolveCaa(name: string): Promise<DnsCaaRecord[]> {
  const answers = await dohQuery(name, "CAA");
  if (answers !== null) {
    return answers
      .filter((answer) => answer.type === 257 && answer.data)
      .map((answer) => {
        const match = answer.data!.match(
          /^\s*\d+\s+(issue|issuewild|iodef)\s+"([^"]*)"/i,
        );
        if (!match) return {};
        return { [match[1]!.toLowerCase()]: match[2]! };
      });
  }

  try {
    const records = await withTimeout(dns.resolveCaa(name), DNS_TIMEOUT_MS);
    return records.map((record) => ({
      issue: record.issue,
      issuewild: record.issuewild,
      iodef: record.iodef,
    }));
  } catch {
    return [];
  }
}

export async function resolveNs(name: string): Promise<string[]> {
  const answers = await dohQuery(name, "NS");
  if (answers !== null) {
    return answers
      .filter((answer) => answer.type === 2 && answer.data)
      .map((answer) => answer.data!);
  }

  try {
    return await withTimeout(dns.resolveNs(name), DNS_TIMEOUT_MS);
  } catch {
    return [];
  }
}

async function dohAddresses(name: string, type: "A" | "AAAA", code: number) {
  const answers = await dohQuery(name, type);
  if (answers === null) return null;
  return answers
    .filter((answer) => answer.type === code && answer.data)
    .map((answer) => answer.data!);
}

export async function resolveAddresses(name: string): Promise<string[]> {
  const [ipv4, ipv6] = await Promise.all([
    dohAddresses(name, "A", 1),
    dohAddresses(name, "AAAA", 28),
  ]);

  if (ipv4 !== null || ipv6 !== null) {
    return [...(ipv4 ?? []), ...(ipv6 ?? [])];
  }

  const [nativeV4, nativeV6] = await Promise.allSettled([
    withTimeout(dns.resolve4(name), DNS_TIMEOUT_MS),
    withTimeout(dns.resolve6(name), DNS_TIMEOUT_MS),
  ]);

  return [
    ...(nativeV4.status === "fulfilled" ? nativeV4.value : []),
    ...(nativeV6.status === "fulfilled" ? nativeV6.value : []),
  ];
}

export interface DnssecResult {
  signed: boolean;
  error?: string;
  records: string[];
}

export async function checkDnssec(domain: string): Promise<DnssecResult> {
  const answers = await dohQuery(domain, "DS");
  if (answers === null) {
    return { signed: false, error: "DNSSEC status could not be verified.", records: [] };
  }

  const ds = answers.filter((answer) => answer.type === 43 && answer.data);
  return {
    signed: ds.length > 0,
    records: ds.map((answer) => answer.data!),
  };
}
