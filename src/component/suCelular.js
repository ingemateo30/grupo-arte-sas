"use client";
import { useState } from "react";
import { ponerCelular } from "./avisos";

/** Antes del recorrido: quien deja su celular recibe de verdad los avisos del camión de la página. */
export default function SuCelular() {
  const [puesto, setPuesto] = useState(null);
  const [error, setError] = useState(null);
  if (!process.env.PORTAL) return null;

  const guardar = (e) => {
    e.preventDefault();
    const numero = new FormData(e.currentTarget).get("celular").replace(/\D/g, "").replace(/^57(?=3\d{9}$)/, "");
    if (!/^3\d{9}$/.test(numero)) return setError("Escriba los 10 números de un celular de Colombia.");
    ponerCelular(numero);
    setError(null);
    return setPuesto(numero);
  };
  return (
    <section id="su-celular" className="su-celular">
      <div>
        <h2>Haga la prueba con su celular</h2>
        <p>{puesto ? "Ahora baje rápido por el recorrido. Si el camión pasa de 100 km/h, le llega el aviso." : "Deje su número antes de seguir. Si baja tan rápido que el camión pasa de 100 km/h, le llega el mismo aviso que recibiría con su carga a bordo."}</p>
      </div>
      {puesto ? (
        <div className="su-celular-listo">
          <strong>{puesto.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3")}</strong>
          <button type="button" onClick={() => { ponerCelular(null); setPuesto(null); }}>Cambiar</button>
        </div>
      ) : (
        <form onSubmit={guardar}>
          <div className="su-celular-campo">
            <input name="celular" type="tel" inputMode="tel" autoComplete="tel-national" required aria-label="Su celular" placeholder="300 123 4567" maxLength={17} />
            <button className="boton blanco">Listo</button>
          </div>
          <label><input type="checkbox" required /> Autorizo a Grupo Arte a usar mi celular solo para enviarme estos mensajes de prueba, tres como máximo.</label>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </section>
  );
}
