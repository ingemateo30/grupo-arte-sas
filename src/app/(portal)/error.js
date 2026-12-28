"use client";

export default function Falla({ reset }) {
  return (
    <main className="espera">
      <h1>El sistema no responde</h1>
      <p>Los viajes siguen su curso: esto es solo la conexión. Intente de nuevo en un momento.</p>
      <button type="button" className="boton rojo" onClick={() => { reset(); location.reload(); }}>Intentar de nuevo</button>
    </main>
  );
}
