"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import Adjuntar, { formulario } from "./Adjuntar";
import Alertas from "./Alertas";
import { Carril, Placa } from "./Carril";
import Mapa from "./Mapa";
import { ahora, ciudad, comoVa, cuando, duracion, enKm, enlaceChat, enlaceTel, fecha, miles, vencida } from "./formato";
import { psi, useAccion, useSondeo } from "./psi";

const ALERTAS = ["peligro", "sin_respuesta", "desvio", "velocidad"];

const QUE_PASO = {
  inicio: () => "Empezó el viaje",
  velocidad: (n) => `Iba a ${Math.round(n.valor)} km/h`,
  desvio: (n) => `Se salió de la ruta, a ${enKm(n.valor)} de la vía`,
  regreso: () => "Volvió a la ruta",
  parada: (n) => `${n.motivo ? `Paró: ${n.motivo.toLowerCase()}` : "Se detuvo"}${n.hasta ? `, ${duracion((n.hasta - n.t) / 60)}` : ""}`,
  sin_respuesta: (n) => `${Math.round(n.valor)} minutos detenido sin decir por qué`,
  peligro: (n) => n.titulo,
  carga: (n) => (n.condicion === "bien" ? "La carga va bien" : "Novedad con la carga"),
  nota: (n) => (n.privada ? "Nota de la oficina" : "Nota"),
  entrega: () => "Carga entregada",
  cancelado: () => "Viaje cancelado",
  numero: (n) => n.texto,
};

function Archivos({ lista }) {
  if (!lista.length) return null;
  return (
    <ul className="fotos">
      {lista.map((a) => (
        <li key={a.id}>
          <a href={`/api/psi/archivos/${a.id}`} target="_blank" rel="noopener">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {a.mime.startsWith("image/") ? <img src={`/api/psi/archivos/${a.id}`} alt={a.nombre} loading="lazy" /> : <span>{a.nombre}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}

function Bitacora({ novedades, archivos }) {
  return (
    <ol className="bitacora">
      {novedades.map((n) => (
        <li key={n.id} className={`b-${n.tipo}${n.condicion === "novedad" ? " b-mal" : ""}`}>
          <time>{cuando(n.t)}</time>
          <h3>{QUE_PASO[n.tipo](n)}</h3>
          {n.texto && n.tipo !== "numero" && <p>{n.texto}</p>}
          <p className="bitacora-pie">{[n.lugar && `${n.lugar[0].toUpperCase()}${n.lugar.slice(1)}`, n.autor && n.tipo !== "peligro" && n.autor].filter(Boolean).join(". ")}</p>
          {n.atendida_por && <p className="bitacora-pie">Atendida por {n.atendida_por}, {cuando(n.atendida)}{n.respuesta ? `: ${n.respuesta}` : ""}</p>}
          <Archivos lista={archivos.filter((a) => a.novedad_id === n.id)} />
        </li>
      ))}
    </ol>
  );
}

function Escribir({ viaje, oficina, alGuardar }) {
  const [tipo, setTipo] = useState("nota");
  const [archivos, setArchivos] = useState([]);
  const { ocupado, error, hacer } = useAccion();
  const guardar = async (e) => {
    e.preventDefault();
    const forma = e.currentTarget;
    const d = new FormData(forma);
    const campos = { tipo: tipo === "nota" ? "nota" : "carga", condicion: tipo === "nota" ? null : tipo, texto: d.get("texto"), privada: d.get("privada") ? "1" : null };
    if (!(await hacer(() => psi(`viajes/${viaje.id}/reporte`, { cuerpo: formulario(campos, archivos) })))) return;
    forma.reset();
    setArchivos([]);
    setTipo("nota");
    alGuardar();
  };
  return (
    <form className="escribir" onSubmit={guardar}>
      {oficina && (
        <fieldset className="opciones">
          <legend className="sr">Qué va a escribir</legend>
          {[["nota", "Una nota"], ["bien", "La carga va bien"], ["novedad", "Novedad con la carga"]].map(([v, t]) => (
            <label key={v}><input type="radio" name="que" checked={tipo === v} onChange={() => setTipo(v)} /><span>{t}</span></label>
          ))}
        </fieldset>
      )}
      <label>{oficina ? "Mensaje" : "Escríbale a Grupo Arte"}
        <textarea name="texto" rows={2} maxLength={500} placeholder={oficina ? "Lo ve la empresa que contrató" : "Un cambio en la entrega, una indicación, un documento"} />
      </label>
      <Adjuntar archivos={archivos} setArchivos={setArchivos} texto="Fotos o PDF" pdf />
      {oficina && tipo === "nota" && <label className="casilla"><input type="checkbox" name="privada" /> Solo para la oficina</label>}
      <button className="boton rojo" disabled={ocupado}>{ocupado ? "Guardando…" : "Dejar en la bitácora"}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

/** Un botón que pregunta antes: el primer toque lo arma y el segundo lo hace. */
export function BotonSeguro({ children, pregunta, clase = "boton linea", alHacer, disabled }) {
  const [armado, setArmado] = useState(false);
  if (!armado) return <button type="button" className={clase} disabled={disabled} onClick={() => setArmado(true)}>{children}</button>;
  return (
    <span className="seguro">
      <button type="button" className="boton rojo" disabled={disabled} onClick={() => { setArmado(false); alHacer(); }}>{pregunta}</button>
      <button type="button" className="boton linea" onClick={() => setArmado(false)}>No</button>
    </span>
  );
}

function NumeroConductor({ viaje, alMirar }) {
  const [numero, setNumero] = useState(null);
  const { ocupado, error, hacer } = useAccion();
  const pedir = async (cambiar) => {
    const r = await hacer(() => psi(`viajes/${viaje.id}/numero`, { metodo: cambiar ? "POST" : "GET" }));
    if (!r) return;
    setNumero(r.numero);
    setTimeout(() => setNumero(null), 15000);
    alMirar();
  };
  return (
    <section>
      <h2>El número del conductor</h2>
      <p>{viaje.numero_explica} {viaje.numero_visto ? "" : "Todavía no ha dicho que lo memorizó."}</p>
      <div className="acciones">
        {numero === null ? <button type="button" className="boton linea" disabled={ocupado} onClick={() => pedir(false)}>Ver el número</button> : <strong className="numero-visto">{numero}</strong>}
        <BotonSeguro pregunta="Sí, darle otro" disabled={ocupado} alHacer={() => pedir(true)}>Cambiarlo</BotonSeguro>
      </div>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

const Vence = ({ que, dia }) => dia && <span className={vencida(dia) ? "vencido" : undefined}>{que} {vencida(dia) ? "venció el" : "hasta el"} {fecha(dia)}</span>;

export default function Viaje({ yo, id }) {
  const oficina = yo.rol === "oficina";
  const { datos: v, error, refrescar } = useSondeo(`viajes/${id}`, 20000, oficina);
  const accion = useAccion();
  const rutas = useMemo(() => (v?.ruta ? [{ camino: v.ruta, elegida: true }] : []), [v?.ruta && v.ruta.length, v?.ruta_km]); // eslint-disable-line react-hooks/exhaustive-deps
  const camiones = useMemo(() => (v?.posicion ? [{ id: v.id, placa: v.vehiculo.placa, posicion: v.posicion, clase: comoVa(v).clase }] : []), [v]);
  const marcas = useMemo(() => (v?.novedades || []).filter((n) => n.lat !== null && ["parada", "velocidad", "desvio", "peligro"].includes(n.tipo)).map((n) => ({ id: n.id, lat: n.lat, lng: n.lng, clase: n.tipo, texto: `${QUE_PASO[n.tipo](n)}, ${cuando(n.t)}` })), [v]);

  if (!v) return <main className="espera">{error ? <p className="aviso" role="alert">{error}</p> : <p className="cargando">Buscando el viaje…</p>}</main>;

  const { titulo, detalle } = comoVa(v);
  const alertas = v.novedades.filter((n) => ALERTAS.includes(n.tipo) && !n.atendida && (n.tipo !== "velocidad" || n.t > ahora() - 3600));
  const documentos = v.archivos.filter((a) => a.usuario_id || a.placa);
  const abierto = v.estado === "en_ruta" || v.estado === "programado";
  const cambiar = async (que, cuerpo) => (await accion.hacer(() => psi(`viajes/${v.id}/${que}`, { metodo: "POST", cuerpo }))) && refrescar();
  const primer = v.conductor.nombre.split(" ")[0];

  return (
    <>
      {oficina && <Alertas viajes={[{ ...v, alertas }]} alAtender={refrescar} />}
      <main className="tablero detalle">
        <div className="tablero-lista">
          <header>
            <p className="detalle-numero">Viaje GA-{v.id}{oficina ? `, para ${v.empresa.nombre}` : ""}</p>
            <h1 className="de-a"><span>{ciudad(v.puntos[0].nombre)}</span><span className="sr">a</span><span>{ciudad(v.puntos[v.puntos.length - 1].nombre)}</span></h1>
            <Carril viaje={v} />
            <p className="ficha-estado"><strong>{titulo}</strong> {detalle}</p>
            {v.puntos.length > 2 && <p>Pasa por {v.puntos.slice(1, -1).map((p) => ciudad(p.nombre)).join(", ")}.</p>}
          </header>
          {error && <p className="aviso" role="alert">{error}</p>}

          {oficina && abierto && (
            <div className="acciones">
              {v.estado === "programado" && <button type="button" className="boton rojo" disabled={accion.ocupado} onClick={() => cambiar("iniciar")}>Empezar el viaje</button>}
              {v.estado === "en_ruta" && <BotonSeguro clase="boton rojo" pregunta="Sí, ya entregó" disabled={accion.ocupado} alHacer={() => cambiar("entregar")}>Marcar entregado</BotonSeguro>}
              <Link className="boton linea" href={`/viajes/${v.id}/editar`}>Cambiar datos</Link>
              <BotonSeguro pregunta="Sí, cancelarlo" disabled={accion.ocupado} alHacer={() => cambiar("cancelar", {})}>Cancelar el viaje</BotonSeguro>
            </div>
          )}
          {accion.error && <p className="aviso" role="alert">{accion.error}</p>}

          <section className="quien">
            <div>
              <h2>{v.conductor.nombre}</h2>
              <p>Cédula {miles(Number(v.conductor.cedula)) || v.conductor.cedula}<br /><Vence que={`Licencia ${v.conductor.licencia || ""}`.trim()} dia={v.conductor.licencia_vence} /></p>
              {v.conductor.telefono ? (
                <div className="acciones">
                  <a className="boton linea" href={enlaceTel(v.conductor.telefono)}>Llamar a {primer}</a>
                  {oficina && <a className="boton linea" href={enlaceChat(v.conductor.telefono)} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                </div>
              ) : <p>Sin celular en el registro</p>}
              {oficina && v.conductor.contacto && <p>En una emergencia: {v.conductor.contacto}</p>}
            </div>
            <div>
              <Placa>{v.vehiculo.placa}</Placa>
              <p>{[v.vehiculo.marca, v.vehiculo.anio].filter(Boolean).join(" ") || v.vehiculo.descripcion}{v.vehiculo.remolque ? <><br />Remolque {v.vehiculo.remolque}</> : ""}</p>
              <p><Vence que="SOAT" dia={v.vehiculo.soat_vence} /><br /><Vence que="Tecnomecánica" dia={v.vehiculo.tecnomecanica_vence} /></p>
            </div>
            {documentos.length > 0 && (
              <ul className="papeles">
                {documentos.map((a) => <li key={a.id}><a href={`/api/psi/archivos/${a.id}`} target="_blank" rel="noopener">{a.nombre}</a>{a.vence && <> <Vence que="" dia={a.vence} /></>}</li>)}
              </ul>
            )}
          </section>

          <section className="carga">
            <h2>{v.carga}</h2>
            <p>{[v.peso_t && `${miles(v.peso_t)} toneladas`, v.documento && `Remesa o manifiesto ${v.documento}`].filter(Boolean).join(". ")}</p>
            {v.notas && <p>{v.notas}</p>}
          </section>

          {oficina && v.estado === "en_ruta" && <NumeroConductor viaje={v} alMirar={refrescar} />}

          <section>
            <h2>Bitácora</h2>
            {v.estado !== "cancelado" && <Escribir viaje={v} oficina={oficina} alGuardar={refrescar} />}
            <Bitacora novedades={v.novedades} archivos={v.archivos} />
          </section>
        </div>
        <Mapa rutas={rutas} rastro={v.rastro} camiones={camiones} lugares={v.puntos} marcas={marcas} encuadre={`${v.id} ${v.ruta_km}`} />
      </main>
    </>
  );
}
