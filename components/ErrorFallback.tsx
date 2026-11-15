"use client";

interface ErrorFallbackProps {
  onRetry: () => void;
}

export default function ErrorFallback({ onRetry }: ErrorFallbackProps) {
  return (
    <main
      style={{
        alignItems: "center",
        background: "#fffaf3",
        color: "#3b261b",
        display: "flex",
        fontFamily: "Arial, sans-serif",
        justifyContent: "center",
        minHeight: "100vh",
        padding: "2rem",
      }}
    >
      <section style={{ maxWidth: "32rem", textAlign: "center" }}>
        <p style={{ fontSize: "3rem", margin: "0 0 1rem" }} aria-hidden="true">
          🍮
        </p>
        <h1 style={{ fontSize: "1.75rem", margin: "0 0 1rem" }}>
          Pedimos desculpas!
        </h1>
        <p style={{ lineHeight: 1.6, margin: "0 0 1.5rem" }}>
          Tivemos um imprevisto ao carregar esta página. Tente novamente ou
          volte ao início.
        </p>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            justifyContent: "center",
          }}
        >
          <button
            type="button"
            onClick={onRetry}
            style={{
              background: "#4b281b",
              border: 0,
              borderRadius: "0.5rem",
              color: "#fff",
              cursor: "pointer",
              fontSize: "1rem",
              padding: "0.75rem 1rem",
            }}
          >
            Tentar novamente
          </button>
          <button
            type="button"
            onClick={() => window.location.assign("/")}
            style={{
              background: "transparent",
              border: "1px solid #4b281b",
              borderRadius: "0.5rem",
              color: "#4b281b",
              cursor: "pointer",
              fontSize: "1rem",
              padding: "0.75rem 1rem",
            }}
          >
            Voltar ao início
          </button>
        </div>
      </section>
    </main>
  );
}
