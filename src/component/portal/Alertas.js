"use client";
import { useEffect, useRef, useState } from "react";
import { cuando, enKm, enlaceTel, placa } from "./formato";
import { psi, useAccion } from "./psi";

const DICE = {
  peligro: (n, v) => `${v.conductor.nombre} puede estar en peligro`,
  sin_respuesta: (n, v) => `${v.conductor.nombre} no ha dicho por qué paró`,
  desvio: (n, v) => `${placa(v.vehiculo.placa)} se salió de la ruta`,
  velocidad: (n, v) => `${placa(v.vehiculo.placa)} iba a ${Math.round(n.valor)} km/h`,
};
const EXPLICA = {
  peligro: (n) => n.explica,
  sin_respuesta: (n) => `Llevaba ${Math.round(n.valor)} minutos detenido.`,
  desvio: (n) => `Iba a ${enKm(n.valor)} de la vía acordada.`,
  velocidad: (n, v) => `Su límite en este viaje es ${v.limite_kmh}.`,
};

/** Sonido hecho en el navegador: sirena mientras haya un posible peligro, y un toque corto cuando llega otra alerta. */
function useSonido(alertas) {
  const audio = useRef(null);
  const oidas = useRef(null);
  const [mudo, setMudo] = useState(false);
  const [callado, setCallado] = useState(null);
  const peligro = alertas.find(({ n }) => n.tipo === "peligro")?.n.id || null;
  const sirena = peligro && peligro !== callado;

  const nota = (hz, desde, dura, fuerza) => {
    const c = audio.current;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "square";
    o.frequency.value = hz;
    g.gain.setValueAtTime(fuerza, c.currentTime + desde);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + desde + dura);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + desde);
    o.stop(c.currentTime + desde + dura);
  };
  const preparar = () => {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!audio.current && Audio) audio.current = new Audio();
    audio.current?.resume?.().then(() => setMudo(false), () => {});
    setTimeout(() => setMudo(audio.current?.state === "suspended"), 300);
  };

  // Los navegadores no dejan sonar nada hasta que la persona toque la página.
  useEffect(() => {
    preparar();
    addEventListener("pointerdown", preparar);
    addEventListener("keydown", preparar);
    return () => {
      removeEventListener("pointerdown", preparar);
      removeEventListener("keydown", preparar);
      audio.current?.close?.();
      audio.current = null;
    };
  }, []);

  useEffect(() => {
    const ids = alertas.map(({ n }) => n.id);
    const nueva = oidas.current && ids.some((id) => !oidas.current.has(id));
    oidas.current = new Set(ids);
    if (nueva && !sirena && audio.current?.state === "running") [0, 0.18].forEach((d) => nota(740, d, 0.16, 0.08));
  }, [alertas, sirena]);

  useEffect(() => {
    if (!sirena) return undefined;
    const sonar = () => audio.current?.state === "running" && [[880, 0], [620, 0.35], [880, 0.7], [620, 1.05]].forEach(([hz, d]) => nota(hz, d, 0.33, 0.16));
    sonar();
    const reloj = setInterval(sonar, 1800);
    return () => clearInterval(reloj);
  }, [sirena]);

  return { mudo, sirena, callar: () => setCallado(peligro), preparar };
}

function Alerta({ n, viaje: v, enLista, alAtender }) {
  const [abierta, setAbierta] = useState(false);
  const { ocupado, error, hacer } = useAccion();
  const atender = async (e) => {
    e.preventDefault();
    const respuesta = new FormData(e.currentTarget).get("respuesta");
    if (await hacer(() => psi(`novedades/${n.id}/atender`, { cuerpo: { respuesta } }))) alAtender();
  };
  return (
    <li className={`alerta a-${n.tipo}`}>
      <div>
        <h3>{DICE[n.tipo](n, v)}</h3>
        <p>{EXPLICA[n.tipo](n, v)} Fue {cuando(n.t)}{n.lugar ? `, ${n.lugar}.` : ""}</p>
        {n.tipo === "peligro" && v.conductor.contacto && <p>Avisar a: {v.conductor.contacto}</p>}
      </div>
      <div className="alerta-acciones">
        {n.tipo === "peligro" && <a href="tel:%23767">Policía de Carreteras, #767</a>}
        {v.conductor.telefono && <a href={enlaceTel(v.conductor.telefono)}>Llamar a {v.conductor.nombre.split(" ")[0]}</a>}
        {enLista && <a href={`/viajes/${v.id}`}>Ver el viaje</a>}
        {!abierta && <button type="button" onClick={() => setAbierta(true)}>Atender</button>}
      </div>
      {abierta && (
        <form onSubmit={atender}>
          <label>¿Qué se hizo?<input name="respuesta" maxLength={300} autoFocus placeholder="Queda escrito en el viaje" /></label>
          <button className="boton blanco" disabled={ocupado}>Dejar atendida</button>
          {error && <p role="alert">{error}</p>}
        </form>
      )}
    </li>
  );
}

/** La franja de alertas de la oficina. `viajes`: los de la lista, cada uno con sus alertas sin atender. */
export default function Alertas({ viajes, enLista = false, alAtender }) {
  const orden = ["peligro", "sin_respuesta", "desvio", "velocidad"];
  const alertas = (viajes || []).flatMap((v) => (v.alertas || []).map((n) => ({ n, v }))).sort((a, b) => orden.indexOf(a.n.tipo) - orden.indexOf(b.n.tipo) || b.n.t - a.n.t);
  const { mudo, sirena, callar, preparar } = useSonido(alertas);
  const [todas, setTodas] = useState(false);
  const cuantas = alertas.length;

  useEffect(() => {
    const titulo = document.title.replace(/^\(\d+\) /, "");
    document.title = cuantas ? `(${cuantas}) ${titulo}` : titulo;
  }, [cuantas]);

  if (!cuantas) return null;
  // Las de peligro se ven siempre; de las demás, dos, para no tapar el tablero.
  const graves = alertas.filter(({ n }) => n.tipo === "peligro").length;
  const visibles = todas ? alertas : alertas.slice(0, graves + 2);
  return (
    <section className="alertas" aria-label="Alertas por atender" aria-live="assertive">
      {sirena && !mudo && <button type="button" className="boton blanco alertas-callar" onClick={callar}>Callar la sirena</button>}
      {mudo && <button type="button" className="boton blanco alertas-callar" onClick={preparar}>Activar el sonido de las alarmas</button>}
      <ul>{visibles.map(({ n, v }) => <Alerta key={n.id} n={n} viaje={v} enLista={enLista} alAtender={alAtender} />)}</ul>
      {cuantas > graves + 2 && <button type="button" className="alertas-mas" onClick={() => setTodas(!todas)}>{todas ? "Ver menos" : cuantas - graves - 2 === 1 ? "Ver una más" : `Ver otras ${cuantas - graves - 2}`}</button>}
    </section>
  );
}
