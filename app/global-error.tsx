"use client";

export default function GlobalError({ error, reset }: any) {
  console.error("GLOBAL ERROR:", error);

  return (
    <html>
      <body>
        <h1 style={{ color: "red" }}>Global Hata</h1>
        <p>{String(error)}</p>
        <button
          onClick={() => reset()}
          style={{
            marginTop: 20,
            padding: "10px 20px",
            background: "#444",
            color: "white",
            borderRadius: 6,
          }}
        >
          Restart
        </button>
      </body>
    </html>
  );
}
