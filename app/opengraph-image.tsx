import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#05080f",
          backgroundImage:
            "radial-gradient(circle at 15% 0%, rgba(184,255,61,0.15), transparent 40%), radial-gradient(circle at 90% 10%, rgba(63,224,255,0.12), transparent 35%)",
          padding: 72,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              background: "#b8ff3d",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#05080f",
              fontSize: 30,
              fontWeight: 900,
            }}
          >
            DS
          </div>
          <div
            style={{
              color: "#eaf2ff",
              fontSize: 26,
              fontWeight: 800,
              letterSpacing: 4,
            }}
          >
            DOMAINSCORE
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              color: "#b8ff3d",
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 5,
            }}
          >
            DOMAIN SECURITY SCORECARD
          </div>
          <div
            style={{
              color: "#eaf2ff",
              fontSize: 72,
              fontWeight: 900,
              lineHeight: 1.05,
              letterSpacing: -2,
              maxWidth: 900,
            }}
          >
            Your domain has a security grade.
          </div>
          <div style={{ color: "#93a7c2", fontSize: 26 }}>
            TLS / HTTP headers / SPF / DMARC / DKIM / DNSSEC / CAA
          </div>
        </div>

        <div style={{ display: "flex", gap: 14 }}>
          {[
            ["A+", "#b8ff3d"],
            ["B", "#3fe0ff"],
            ["C", "#ffbf47"],
            ["F", "#ff6b6b"],
          ].map(([grade, color]) => (
            <div
              key={grade}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 58,
                height: 58,
                borderRadius: 14,
                border: `2px solid ${color}`,
                color,
                fontSize: 24,
                fontWeight: 900,
              }}
            >
              {grade}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
