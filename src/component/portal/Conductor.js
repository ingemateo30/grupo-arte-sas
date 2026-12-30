"use client";
import { useState } from "react";
import { empresa } from "@/data/empresa";
import { LETRA } from "../letraA";
import Adjuntar, { formulario } from "./Adjuntar";
import { CamionQuieto, Carril, Placa } from "./Carril";
import Senal, { MOTIVOS } from "./Senales";
import { ahora, ciudad, cuando, duracion, miles, punto } from "./formato";
import { psi, useAccion, useSondeo } from "./psi";

const OFICINA = `tel:${empresa.telefono.replace(/\s/g, "")}`;
const llegada = (v) => ciudad(v.puntos[v.puntos.length - 1].nombre);

/** El número del viaje, dentro de la «a» del logo. Se ve una sola vez. */
function SuNumero({ viaje, numero, aviso, alSeguir }) {
  const { ocupado, error, hacer } = useAccion();
  return (
    <main className="c-numero">
      <h1>Este es su número en este viaje</h1>
      <svg viewBox="50 55 640 1245" role="img" aria-label={`Su número es ${numero}`}>
        <path d={LETRA} fillRule="evenodd" fill="#fff" />
        <text x="377" y="880" textAnchor="middle" fill="#fff">{numero}</text>
      </svg>
      <p><strong>Memorícelo.</strong> Cada vez que pare se lo vamos a pedir. No lo escriba ni se lo diga a nadie.</p>
      <p>{aviso.split("**").map((t, i) => (i % 2 ? <strong key={i}>{t}</strong> : t))}</p>
      <button type="button" className="boton blanco" disabled={ocupado} onClick={() => hacer(async () => { await psi(`viajes/${viaje.id}/memorizado`, { metodo: "POST" }); await alSeguir(); })}>Ya lo memoricé</button>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

/** ¿Por qué paró? Primero el motivo y después su número. */
function PorQueParo({ viaje, parada, alSeguir, alVolver }) {
  const [motivo, setMotivo] = useState(null);
  const [numero, setNumero] = useState(null);
  const [detalle, setDetalle] = useState("");
  const { ocupado, error, hacer } = useAccion();
  const enviar = () => hacer(async () => {
    await psi(`viajes/${viaje.id}/parada`, { cuerpo: { motivo, numero, detalle } });
    await alSeguir();
  });
  if (!motivo) {
    return (
      <main className="c-parada">
        <h1>¿Por qué paró?</h1>
        {parada && <p>Su camión está quieto hace {duracion((ahora() - parada.t) / 60)}{parada.lugar ? `, ${parada.lugar}` : ""}.</p>}
        <ul className="motivos">
          {MOTIVOS.map(([clave, nombre]) => (
            <li key={clave}><button type="button" onClick={() => setMotivo(clave)}><Senal motivo={clave} />{nombre}</button></li>
          ))}
        </ul>
        {alVolver && <button type="button" className="boton linea" onClick={alVolver}>Volver</button>}
      </main>
    );
  }
  return (
    <main className="c-parada">
      <h1>Marque su número</h1>
      <p className="motivo-elegido"><Senal motivo={motivo} /> {MOTIVOS.find(([c]) => c === motivo)[1]} <button type="button" onClick={() => setMotivo(null)}>Cambiar</button></p>
      {["falla", "via", "otro"].includes(motivo) && (
        <label>¿Qué pasó? <input value={detalle} maxLength={200} onChange={(e) => setDetalle(e.target.value)} placeholder="Si quiere, cuéntenos" /></label>
      )}
      <div className="teclado" role="group" aria-label="Su número">
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => (
          <button key={n} type="button" aria-pressed={numero === n} onClick={() => setNumero(n)}>{n}</button>
        ))}
      </div>
      <button type="button" className="boton rojo" disabled={numero === null || ocupado} onClick={enviar}>{ocupado ? "Enviando…" : "Enviar"}</button>
      {error && <p role="alert">{error}</p>}
    </main>
  );
}

function LaCarga({ viaje, entrega, alSeguir, alVolver }) {
  const [condicion, setCondicion] = useState(null);
  const [archivos, setArchivos] = useState([]);
  const { ocupado, error, hacer } = useAccion();
  const guardar = (e) => {
    e.preventDefault();
    const texto = new FormData(e.currentTarget).get("texto");
    const ruta = `viajes/${viaje.id}/${entrega ? "entregar" : "reporte"}`;
    hacer(async () => {
      await psi(ruta, { cuerpo: formulario(entrega ? { texto } : { tipo: "carga", condicion, texto }, archivos) });
      await alSeguir();
    });
  };
  return (
    <main className="c-parada">
      <h1>{entrega ? "Entregar la carga" : "¿Cómo va la carga?"}</h1>
      <form onSubmit={guardar}>
        {!entrega && (
          <fieldset className="opciones grandes">
            <legend className="sr">Estado de la carga</legend>
            {[["bien", "Va bien"], ["novedad", "Tiene una novedad"]].map(([v, t]) => (
              <label key={v}><input type="radio" name="condicion" checked={condicion === v} onChange={() => setCondicion(v)} /><span>{t}</span></label>
            ))}
          </fieldset>
        )}
        <Adjuntar archivos={archivos} setArchivos={setArchivos} texto={entrega ? "Foto de la remesa firmada" : "Tomar fotos"} />
        <label>{entrega ? "¿Quién recibió?" : "¿Algo para contar?"}<input name="texto" maxLength={300} /></label>
        <button className="boton rojo" disabled={ocupado || (!entrega && !condicion)}>{ocupado ? "Enviando…" : entrega ? "Terminar el viaje" : "Enviar"}</button>
        {error && <p role="alert">{error}</p>}
      </form>
      <button type="button" className="boton linea" onClick={alVolver}>Volver</button>
    </main>
  );
}

function Datos({ viaje: v }) {
  return (
    <dl className="c-datos">
      <div><dt>Carga</dt><dd>{v.carga}{v.peso_t ? `, ${miles(v.peso_t)} toneladas` : ""}</dd></div>
      <div><dt>Camión</dt><dd><Placa>{v.vehiculo.placa}</Placa>{v.vehiculo.remolque ? ` con remolque ${v.vehiculo.remolque}` : ""}</dd></div>
      <div><dt>Para</dt><dd>{v.empresa.nombre}{v.documento ? `, remesa o manifiesto ${v.documento}` : ""}</dd></div>
      <div><dt>Ruta</dt><dd>{v.puntos.map((p) => ciudad(p.nombre)).join(", ")}{v.ruta_km ? `. ${miles(v.ruta_km)} km` : ""}</dd></div>
      <div><dt>Límite</dt><dd>{v.limite_kmh} km/h</dd></div>
      {v.notas && <div><dt>Notas</dt><dd>{v.notas}</dd></div>}
    </dl>
  );
}

export default function Conductor({ yo }) {
  const { datos, error, refrescar } = useSondeo("conductor", 15000);
  const [paso, setPaso] = useState(null);
  const accion = useAccion();
  // Primero trae cómo quedó el viaje y después cambia de pantalla: con mala señal no alcanza a verse lo de antes.
  const seguir = async () => { await refrescar(); setPaso(null); scrollTo(0, 0); };
  const volver = () => setPaso(null);

  if (!datos) return <main className="espera">{error ? <p className="aviso" role="alert">{error}</p> : <p className="cargando">Buscando su viaje…</p>}</main>;
  const { viaje: v, otros, parada, numero, aviso } = datos;
  const hacer = (que) => accion.hacer(async () => { await psi(`viajes/${v.id}/${que}`, { metodo: "POST" }); await seguir(); });

  if (!v) {
    return (
      <div className="sin-viajes">
        <main className="c-inicio">
          <h1>Hola, {yo.nombre.split(" ")[0]}</h1>
          <p>No tiene viajes por ahora. Cuando la oficina le asigne uno, aparece aquí.</p>
          <a className="boton linea" href={OFICINA}>Llamar a la oficina</a>
        </main>
        <CamionQuieto />
      </div>
    );
  }
  if (numero !== null) return <SuNumero viaje={v} numero={numero} aviso={aviso} alSeguir={seguir} />;
  if (paso === "parada" || (parada && !parada.motivo && !paso)) return <PorQueParo viaje={v} parada={parada} alSeguir={seguir} alVolver={paso && volver} />;
  if (paso === "carga" || paso === "entrega") return <LaCarga viaje={v} entrega={paso === "entrega"} alSeguir={seguir} alVolver={volver} />;

  const andando = v.posicion && v.posicion.vel >= 5;
  return (
    <main className="c-inicio">
      <p className="detalle-numero">Viaje GA-{v.id}</p>
      <h1>{v.estado === "en_ruta" ? `Rumbo a ${llegada(v)}` : `De ${ciudad(v.puntos[0].nombre)} a ${llegada(v)}`}</h1>
      <Carril viaje={v} />
      {error && <p className="aviso" role="alert">{error}</p>}
      {v.estado === "programado" ? (
        <>
          <p>{v.salida ? `Sale ${punto(cuando(v.salida))} ` : ""}Al empezar le mostramos un número: es solo para usted.</p>
          <button type="button" className="boton rojo" disabled={accion.ocupado} onClick={() => hacer("iniciar")}>Empezar el viaje</button>
        </>
      ) : (
        <>
          {parada ? (
            <p className="c-ahora"><strong>Parado: {parada.motivo.toLowerCase()}</strong> Hace {duracion((ahora() - parada.t) / 60)}. {v.vehiculo.con_gps ? "Cuando arranque, esto se quita solo." : ""}</p>
          ) : (
            <p className="c-ahora">{andando ? <><strong>{v.posicion.vel} km/h</strong> {v.posicion.vel > v.limite_kmh ? `Baje la velocidad: el límite es ${v.limite_kmh}.` : "Deje el celular quieto mientras maneja. Cuando pare, aquí le preguntamos por qué."}</> : <>{v.avance ? `Faltan ${miles(v.avance.faltan_km)} km.` : "Buen viaje."}</>}</p>
          )}
          <div className="c-botones">
            {parada && !v.vehiculo.con_gps && <button type="button" className="boton rojo" disabled={accion.ocupado} onClick={() => hacer("arrancar")}>Ya arranqué</button>}
            {!parada && <button type="button" className="boton rojo" onClick={() => setPaso("parada")}>Estoy parado</button>}
            <button type="button" className="boton azul" onClick={() => setPaso("carga")}>Reportar la carga</button>
            <button type="button" className="boton azul" onClick={() => setPaso("entrega")}>Entregar</button>
          </div>
        </>
      )}
      {accion.error && <p className="aviso" role="alert">{accion.error}</p>}
      <a className="boton linea" href={OFICINA}>Llamar a la oficina</a>
      <Datos viaje={v} />
      {otros.length > 0 && (
        <section className="c-otros">
          <h2>Después</h2>
          <ul>{otros.map((o) => <li key={o.id}>{ciudad(o.puntos[0].nombre)} a {llegada(o)}{o.salida ? `, ${cuando(o.salida)}` : ""}</li>)}</ul>
        </section>
      )}
    </main>
  );
}
