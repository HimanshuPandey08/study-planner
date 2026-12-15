"use client";

import { useEffect } from "react";

export default function GlobalError({ error, retry, reset }) {
  useEffect(() => {
    console.error("[StudyPlanner GlobalError]", error?.digest || "global-error");
  }, [error]);

  const handleRetry = () => {
    if (typeof retry === "function") retry();
    else if (typeof reset === "function") reset();
    else if (typeof window !== "undefined") window.location.reload();
  };

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
          backgroundColor: "#f7f8fc",
          color: "#202538",
        }}
      >
        <div
          style={{
            maxWidth: "420px",
            width: "100%",
            backgroundColor: "#ffffff",
            border: "1px solid #e9ecf3",
            borderRadius: "16px",
            padding: "28px",
            textAlign: "center",
            boxShadow: "0 1px 4px rgba(32, 37, 56, 0.06)",
          }}
        >
          <p
            style={{
              margin: "0 0 8px",
              fontSize: "12px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#4f7df3",
            }}
          >
            Study Planner
          </p>
          <h1 style={{ margin: "0 0 10px", fontSize: "20px", fontWeight: 700 }}>
            Something went wrong
          </h1>
          <p
            style={{
              margin: "0 0 20px",
              fontSize: "14px",
              lineHeight: 1.5,
              color: "#788197",
            }}
          >
            The application hit an unexpected interruption. Retry loading or return to the home page.
          </p>
          <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={handleRetry}
              style={{
                border: "none",
                borderRadius: "10px",
                padding: "10px 18px",
                fontSize: "14px",
                fontWeight: 600,
                backgroundColor: "#4f7df3",
                color: "#ffffff",
                cursor: "pointer",
              }}
            >
              Try Again
            </button>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                display: "inline-flex",
                alignItems: "center",
                textDecoration: "none",
                border: "1px solid #e9ecf3",
                borderRadius: "10px",
                padding: "10px 18px",
                fontSize: "14px",
                fontWeight: 600,
                backgroundColor: "#f7f8fc",
                color: "#202538",
                cursor: "pointer",
              }}
            >
              Go to Home
            </a>
          </div>
        </div>
      </body>
    </html>
  );
}
