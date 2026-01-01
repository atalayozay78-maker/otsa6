"use client";

export default function Error({ error }: { error: Error }) {
  return (
    <div style={{ padding: 24 }}>
      <h2>Page Error</h2>
      <pre>{error.message}</pre>
    </div>
  );
}
