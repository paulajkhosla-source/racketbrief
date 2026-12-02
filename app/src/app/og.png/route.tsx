import { ImageResponse } from "next/og";

// Default social-share image (1200x630), rendered once at build time. No racket photos: image rights stay with the retailers.
export const dynamic = "force-static";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0A1628",
          color: "#F4F7FB",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: "#CCFF33" }} />
          <div style={{ fontSize: 40, fontWeight: 700 }}>RacketBrief</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05 }}>
            Plain-English UK padel racket advice
          </div>
          <div style={{ fontSize: 34, color: "#A9B6CC" }}>
            Dated UK prices. Open ranking rules. Unknown specs marked, never guessed.
          </div>
        </div>
        <div style={{ fontSize: 28, color: "#CCFF33" }}>racketbrief.vercel.app</div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
