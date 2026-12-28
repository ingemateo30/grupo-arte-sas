"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Alertas from "./Alertas";
import FichaViaje, { CamionQuieto } from "./Carril";
import Mapa from "./Mapa";
import { comoVa } from "./formato";
import { useSondeo } from "./psi";

/** Primero lo que necesita a alguien: un posible peligro, una parada sin explicar, un desvío. */
const urgencia = (v) => ((v.alertas || []).some((n) => n.tipo === "peligro") ? 4 : 0) + (v.parada && !v.parada.motivo ? 2 : 0) + (v.desviado ? 1 : 0);

/** Los viajes de la oficina o de una empresa: la lista a un lado y los camiones en el mapa. */
export default function Tablero({ yo }) {
  const oficina = yo.rol === "oficina";
  const [terminados, setTerminados] = useState(false);
  const { datos, error, refrescar } = useSondeo(terminados ? "viajes?terminados=1" : "viajes", 20000, oficina);
  const viajes = useMemo(() => datos && (terminados ? datos : [...datos].sort((a, b) => urgencia(b) - urgencia(a))), [datos, terminados]);
  const camiones = useMemo(() => (viajes || []).filter((v) => v.posicion).map((v) => ({ id: v.id, placa: v.vehiculo.placa, posicion: v.posicion, clase: comoVa(v).clase })), [viajes]);
  const enMarcha = (viajes || []).filter((v) => v.estado === "en_ruta").length;
  const vacio = viajes && !viajes.length;
  const titulo = terminados ? "Viajes terminados" : !viajes ? "Viajes" : enMarcha ? `${enMarcha} ${enMarcha === 1 ? "viaje" : "viajes"} en la vía` : "Nada en la vía ahora";

  return (
    <div className={vacio ? "sin-viajes" : undefined}>
      {oficina && !terminados && <Alertas viajes={viajes} enLista alAtender={refrescar} />}
      <main className="tablero">
        <div className="tablero-lista">
          <header>
            <h1>{titulo}</h1>
            <div className="acciones">
              {oficina && <Link className="boton rojo" href="/viajes/nuevo">Nuevo viaje</Link>}
              <button type="button" className="boton linea" onClick={() => setTerminados(!terminados)}>{terminados ? "Volver a los de ahora" : "Ver los terminados"}</button>
            </div>
          </header>
          {error && <p className="aviso" role="alert">{error}</p>}
          {!viajes && !error && <p className="cargando">Buscando los viajes…</p>}
          {vacio && (
            <p className="vacio">{terminados ? "Todavía no hay viajes terminados." : oficina ? "Cuando arme un viaje, aparece aquí con el camión avanzando por su ruta." : "Cuando Grupo Arte le asigne un camión, aparece aquí con su conductor y por dónde va."}</p>
          )}
          {(viajes || []).map((v) => <FichaViaje key={v.id} viaje={v} />)}
        </div>
        {!terminados && camiones.length > 0 && <Mapa camiones={camiones} encuadre={camiones.length} alElegir={(id) => { location.href = `/viajes/${id}`; }} />}
      </main>
      {vacio && <CamionQuieto />}
    </div>
  );
}
