"use client";

export default function Error({ error, reset }: any) {
  console.error("APP ERROR:", error);

  return (
    <div style={{ padding: 40 }}>
      <h1 style={{ color: "red" }}>Bir hata oluştu</h1>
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
        Yeniden Dene
      </button>
    </div>
  );
}
