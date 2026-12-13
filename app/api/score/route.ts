import { isIP } from "node:net";
import { NextResponse } from "next/server";
import { PrivateAddressError, scoreDomain } from "@/lib/checks";
import { blockedReason, normalizeDomain } from "@/lib/normalize";
import type { ScoreReport } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 8;
const CACHE_TTL_MS = 5 * 60_000;
const CACHE_LIMIT = 100;

const buckets = new Map<string, { count: number; resetAt: number }>();
const cache = new Map<string, { timestamp: number; report: ScoreReport }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }

  bucket.count += 1;
  return bucket.count > MAX_REQUESTS_PER_WINDOW;
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export async function POST(request: Request) {
  if (isRateLimited(clientKey(request))) {
    return NextResponse.json(
      { error: "Too many scans. Wait a minute and try again." },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof payload !== "object" || payload === null) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const body = payload as { domain?: unknown };
  const domain = normalizeDomain(typeof body.domain === "string" ? body.domain : "");

  if (!domain) {
    return NextResponse.json(
      { error: "Enter a valid domain, for example example.com." },
      { status: 400 },
    );
  }
  if (isIP(domain) !== 0) {
    return NextResponse.json(
      { error: "IP addresses are not supported. Enter a domain name." },
      { status: 400 },
    );
  }

  const blocked = blockedReason(domain);
  if (blocked) {
    return NextResponse.json({ error: blocked }, { status: 400 });
  }

  const cached = cache.get(domain);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return NextResponse.json({ report: cached.report, cached: true });
  }

  try {
    const report = await scoreDomain(domain);
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(domain, { timestamp: Date.now(), report });
    return NextResponse.json({ report });
  } catch (error) {
    if (error instanceof PrivateAddressError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "The scan failed unexpectedly. Try again in a moment." },
      { status: 500 },
    );
  }
}
