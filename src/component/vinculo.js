"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { empresa, enlaceCorreo, enlaceWhatsapp } from "@/data/empresa";
import { carrocerias, OTRO, tipos } from "@/data/vehiculos";
import Caravana from "./caravana";
import Ciudad from "./ciudad";

const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Un vehículo de lado, a escala, con la placa pintada atrás y en la puerta. */
function Camion({ id, clase, placa, alSalir }) {
  const [lista, setLista] = useState(false);
  const { ancho, llantas, giran = 1, radio, rin, caja, atras: [desde, hasta, alto, letra], puerta } = tipos.find((t) => t.id === id);
  return (
    <div
      className={`camion-lado ${clase === "llega" && !lista ? "espera" : clase}`}
      style={{ "--a": ancho, "--r": radio, "--rin": rin }}
      onAnimationEnd={clase === "sale" ? alSalir : undefined}
    >
      <Image
        src={`/vehiculos/${id}.webp`} alt="" width={Math.round(ancho * 120)} height={600}
        sizes={`(max-width: 860px) ${Math.round(ancho * 8.3)}vw, ${Math.round(ancho * 4.7)}vw`} loading="eager" onLoad={() => setLista(true)}
      />
      <b className={placa ? `en-${caja}` : `en-${caja} vacia`} style={{ "--l0": desde, "--l1": hasta, "--lz": alto, "--lh": letra }}>{placa || "Su placa"}</b>
      {placa && <em style={{ "--x": puerta[0], "--lz": puerta[1] }}>{placa}</em>}
      {llantas.map((x, i) => <i key={x} className={i < llantas.length - giran ? undefined : "delantera"} style={{ "--x": x }} />)}
    </div>
  );
}

export default function Vinculo() {
  const [tipo, setTipo] = useState("");
  const [visto, setVisto] = useState({ id: "tractomula", clase: "" }); // el que está en la escena
  const [anterior, setAnterior] = useState(""); // el que va de salida
  const [placa, setPlaca] = useState("");
  const [solicitud, setSolicitud] = useState("");
  const olvidar = () => setSolicitud(""); // si cambia algo, la que ya envió no es la misma

  const escoger = (id) => {
    setTipo(id);
    if (id === OTRO || id === visto.id) return;
    setAnterior(quieto() ? "" : visto.id);
    setVisto({ id, clase: "llega" });
  };

  // Desde la portada se llega con el vehículo ya escogido: /vincule-su-vehiculo#turbo
  useEffect(() => {
    const id = location.hash.slice(1);
    if (tipos.some((t) => t.id === id)) escoger(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const alEscribirPlaca = (e) => {
    const p = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    setPlaca(p.length > 3 ? `${p.slice(0, 3)} ${p.slice(3)}` : p);
  };

  const enviar = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const nombre = tipos.find((t) => t.id === d.tipo)?.nombre;
    const mensaje = [
      `Hola, soy ${d.nombre}. Quiero vincular mi vehículo a Grupo Arte.`,
      `Vehículo: ${nombre || d.cual}`,
      `Carrocería: ${d.carroceria}`,
      placa && `Placa: ${placa.replace(" ", "")}`,
      `Está en: ${d.donde}`,
      `Soy: ${d.papel}`,
      d.rutas && `Rutas: ${d.rutas}`,
    ].filter(Boolean).join("\n");
    setSolicitud(mensaje);
    const pestana = window.open(enlaceWhatsapp(mensaje), "_blank");
    if (pestana) pestana.opener = null;
    else location.href = enlaceWhatsapp(mensaje); // hay navegadores que no dejan abrir otra pestaña
  };

  const radio = (id) => (
    <input type="radio" name="tipo" value={id} required checked={tipo === id} onChange={() => escoger(id)} />
  );

  return (
    <form className="vinculo" onSubmit={enviar} onChange={olvidar}>
      <section className="vinculo-tipo">
        <Image className="vinculo-fondo" src="/chicamocha.webp" alt="" fill priority sizes="100vw" />
        <h1>¿Tiene camión? Ruede con Grupo Arte</h1>
        <p>Cuéntenos qué vehículo tiene y dónde está. Con eso la oficina le responde.</p>
        <div role="radiogroup" aria-labelledby="cual">
          <h2 id="cual">¿Cuál es el suyo?</h2>
          <Caravana escogido={tipo} cada={(t, camion) => <label>{radio(t.id)}{camion}</label>}>
            <li className={tipo === OTRO ? "otro suyo" : "otro"}><label>{radio(OTRO)}<span>Otro</span></label></li>
          </Caravana>
        </div>
      </section>

      <div className="patio" aria-hidden="true">
        {[{ id: anterior, clase: "sale" }, visto].map(({ id, clase }) => id && (
          <Camion key={id} id={id} clase={clase} placa={placa} alSalir={() => setAnterior("")} />
        ))}
      </div>

      <div className="remesa">
        <div className="remesa-cabeza">
          <strong>Hoja de vida del vehículo</strong>
          <span>{empresa.nombre}<br />NIT {empresa.nit}</span>
        </div>
        {tipo === OTRO && <label className="ancho">Escriba qué vehículo es<input name="cual" required placeholder="Ejemplo: camioneta de estacas" /></label>}
        <label>Placa (opcional)
          <input className="placa" value={placa} onChange={alEscribirPlaca} placeholder="ABC 123" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
        </label>
        <label>Carrocería
          <select name="carroceria" required defaultValue="">
            <option value="">Elija una</option>
            {carrocerias.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <Ciudad name="donde" titulo="¿Dónde está el vehículo?" ejemplo="Ciudad" alElegir={olvidar} />
        <label>Rutas que prefiere (opcional)<input name="rutas" placeholder="Ejemplo: Bogotá y la Costa" /></label>
        <label>Su nombre<input name="nombre" required autoComplete="name" /></label>
        <label>Usted es
          <select name="papel" required defaultValue="">
            <option value="">Elija una</option>
            {["Propietario", "Conductor", "Propietario y conductor"].map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <button className="boton rojo ancho">Enviar por WhatsApp</button>
        {solicitud && (
          <p className="ancho" role="status">
            Sus datos ya están escritos en WhatsApp: solo falta que los envíe. Si no se abrió, <a href={enlaceWhatsapp(solicitud)} target="_blank" rel="noopener noreferrer">ábralo aquí</a> o <a href={enlaceCorreo("Vincular mi vehículo", solicitud)}>mándelos por correo</a>.
          </p>
        )}
      </div>
    </form>
  );
}
