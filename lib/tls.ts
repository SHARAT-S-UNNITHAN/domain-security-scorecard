import tls from "node:tls";

export interface TlsInfo {
  connected: boolean;
  authorized: boolean;
  protocol?: string;
  issuer?: string;
  subject?: string;
  validFrom?: string;
  validTo?: string;
  daysRemaining?: number;
  error?: string;
}

export function inspectTls(hostname: string): Promise<TlsInfo> {
  return new Promise((resolve) => {
    let socket: tls.TLSSocket | undefined;
    let settled = false;

    const finish = (info: TlsInfo) => {
      if (settled) return;
      settled = true;
      try {
        socket?.destroy();
      } catch {
        // Ignore teardown errors.
      }
      resolve(info);
    };

    try {
      socket = tls.connect(
        {
          host: hostname,
          port: 443,
          servername: hostname,
          rejectUnauthorized: false,
          timeout: 8_000,
        },
        () => {
          try {
            const cert = socket?.getPeerCertificate() as
              | {
                  valid_to?: string;
                  valid_from?: string;
                  issuer?: Record<string, string>;
                  subject?: Record<string, string>;
                }
              | undefined;
            const validTo = cert?.valid_to;
            const expires = validTo ? Date.parse(validTo) : Number.NaN;
            const daysRemaining = Number.isFinite(expires)
              ? Math.ceil((expires - Date.now()) / 86_400_000)
              : undefined;

            finish({
              connected: true,
              authorized: Boolean(socket?.authorized),
              protocol: socket?.getProtocol() ?? undefined,
              issuer: cert?.issuer?.O ?? cert?.issuer?.CN ?? undefined,
              subject: cert?.subject?.CN ?? undefined,
              validFrom: cert?.valid_from,
              validTo,
              daysRemaining,
              error: socket?.authorized
                ? undefined
                : String(socket?.authorizationError ?? "Certificate is not trusted."),
            });
          } catch (error) {
            finish({
              connected: false,
              authorized: false,
              error: error instanceof Error ? error.message : "TLS inspection failed.",
            });
          }
        },
      );

      socket.on("timeout", () => {
        finish({ connected: false, authorized: false, error: "TLS connection timed out." });
      });
      socket.on("error", (error) => {
        finish({ connected: false, authorized: false, error: error.message });
      });
    } catch (error) {
      finish({
        connected: false,
        authorized: false,
        error: error instanceof Error ? error.message : "TLS connection failed.",
      });
    }
  });
}
