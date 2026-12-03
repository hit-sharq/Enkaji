"use client"

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f8f6f2", color: "#222", fontFamily: "Arial, sans-serif" }}>
        <main
          style={{
            alignItems: "center",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            minHeight: "100vh",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <p style={{ color: "#8b2635", fontSize: "0.875rem", fontWeight: 700, letterSpacing: "0.12em" }}>
            ENKAJI TRADE KENYA
          </p>
          <p style={{ color: "#8b2635", fontSize: "4rem", fontWeight: 700, margin: "1rem 0" }}>500</p>
          <h1 style={{ fontSize: "2rem", margin: "0 0 1rem" }}>We hit a snag.</h1>
          <p style={{ lineHeight: 1.6, margin: "0 0 2rem", maxWidth: "32rem" }}>
            Something didn’t load correctly. Please try again, or return to the homepage.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", justifyContent: "center" }}>
            <button
              onClick={reset}
              style={{
                background: "#8b2635",
                border: 0,
                borderRadius: "0.5rem",
                color: "white",
                cursor: "pointer",
                fontSize: "1rem",
                padding: "0.75rem 1rem",
              }}
            >
              Try again
            </button>
            <a href="/" style={{ color: "#8b2635", padding: "0.75rem 1rem" }}>
              Go to homepage
            </a>
          </div>
        </main>
      </body>
    </html>
  )
}
