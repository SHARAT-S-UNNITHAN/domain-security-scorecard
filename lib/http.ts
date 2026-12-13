export interface PageResult {
  ok: boolean;
  status: number;
  headers: Headers | null;
  location: string | null;
  error?: string;
}

const USER_AGENT =
  "DomainScore/1.0 (+https://github.com/SHARAT-S-UNNITHAN/domain-security-scorecard)";

export async function fetchPage(
  url: string,
  redirect: "follow" | "manual" = "follow",
): Promise<PageResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect,
      headers: {
        "user-agent": USER_AGENT,
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
      },
    });

    response.body?.cancel().catch(() => undefined);

    return {
      ok: true,
      status: response.status,
      headers: response.headers,
      location: response.headers.get("location"),
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      headers: null,
      location: null,
      error: error instanceof Error ? error.message : "Request failed.",
    };
  } finally {
    clearTimeout(timer);
  }
}
