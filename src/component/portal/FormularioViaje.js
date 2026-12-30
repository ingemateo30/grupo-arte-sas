"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Lugar from "./Lugar";
import Manifiesto from "./Manifiesto";
import Mapa from "./Mapa";
import { ahora, diaISO, duracion, miles, placa } from "./formato";
import { psi, useAccion, useSondeo } from "./psi";

const NUNCA = 3600000;
const SIN_MANIFIESTO = { puntos: [null, null] };
/** De la polilínea codificada (6 decimales) que manda el servicio de rutas a [[lat, lng], …]. */
function decodificar(texto) {
  const camino = [];
  const acumulado = [0, 0];
  let i = 0;
  while (i < texto.length) {
    for (let eje = 0; eje < 2; eje++) {
      let valor = 0;
      let corrido = 0;
      let c;
      do {
        c = texto.charCodeAt(i++) - 63;
        valor += (c & 31) * 2 ** corrido;
        corrido += 5;
      } while (c >= 32);
      acumulado[eje] += valor % 2 ? -(valor + 1) / 2 : valor / 2;
    }
    camino.push([acumulado[0] / 1e6, acumulado[1] / 1e6]);
  }
  return camino;
}
// Colombia no cambia de hora: siempre va cinco horas detrás.
const aCampo = (t) => (t ? new Date((t - 5 * 3600) * 1000).toISOString().slice(0, 16) : "");
const aSegundos = (campo) => (campo ? Date.parse(`${campo}:00-05:00`) / 1000 : null);

function Armado({ viaje, empresas, conductores, camiones, rndc, alRegistrar }) {
  const enRuta = viaje?.estado === "en_ruta";
  const [puntos, setPuntos] = useState(viaje ? viaje.puntos : [null, null]);
  const [rutas, setRutas] = useState({ opciones: [], error: null, buscando: false });
  const [elegida, setElegida] = useState(0);
  const [traido, setTraido] = useState(SIN_MANIFIESTO); // lo que dijo el RNDC
  const forma = useRef(null);
  const puesto = useRef({}); // lo que se llenó con él, para no borrar lo escrito a mano
  const { ocupado, error, hacer } = useAccion();
  const completos = puntos.every(Boolean);
  const llave = completos ? puntos.map((p) => `${p.lat},${p.lng}`).join(" ") : "";

  useEffect(() => {
    if (!llave) {
      setRutas({ opciones: [], error: null, buscando: false });
      return undefined;
    }
    let vivo = true;
    setRutas((r) => ({ ...r, error: null, buscando: true }));
    const reloj = setTimeout(() => {
      psi("ruta", { cuerpo: { puntos } }).then(
        ({ opciones }) => {
          if (!vivo) return;
          setRutas({ opciones: opciones.map((o) => ({ ...o, camino: decodificar(o.ruta) })), error: null, buscando: false });
          setElegida(Math.max(0, viaje?.ruta_km ? opciones.findIndex((o) => o.km === viaje.ruta_km) : 0));
        },
        (e) => vivo && setRutas({ opciones: [], error: e.message, buscando: false }),
      );
    }, 500);
    return () => { vivo = false; clearTimeout(reloj); };
  }, [llave, traido.manifiesto]); // eslint-disable-line react-hooks/exhaustive-deps

  const traer = (x) => {
    // Otro manifiesto, otra ruta: la que estaba dibujada se borra de una vez
    if (x?.manifiesto !== traido.manifiesto) setRutas({ opciones: [], error: null, buscando: false });
    setTraido(x || SIN_MANIFIESTO);
  };
  // Con lo del manifiesto se llena el formulario. Al buscar otro no queda nada del anterior, lo encuentre o no
  useEffect(() => {
    const { empresa, conductor, vehiculo } = traido;
    const antes = puesto.current;
    if (!antes.documento && !traido.manifiesto) return;
    const otro = antes.documento !== traido.manifiesto;
    const valores = {
      documento: traido.manifiesto, carga: traido.carga, peso_t: traido.peso_t && String(traido.peso_t).replace(".", ","), salida: traido.salida > ahora() && aCampo(traido.salida),
      empresa_id: empresa?.activo && empresa.id, conductor_id: conductor?.activo && conductor.id, placa: vehiculo?.activo && vehiculo.registrado && vehiculo.placa,
    };
    for (const [campo, dato] of Object.entries(valores)) {
      const casilla = forma.current.elements[campo];
      const valor = String(dato || "");
      if (casilla.value === (antes[campo] || "") || (otro && valor)) casilla.value = valor;
      valores[campo] = valor;
    }
    if (puntos === antes.puntos || (otro && traido.manifiesto)) setPuntos(traido.puntos);
    puesto.current = { ...valores, puntos: traido.puntos };
  }, [traido]); // eslint-disable-line react-hooks/exhaustive-deps

  const cambiar = (i, p) => setPuntos(puntos.map((x, k) => (k === i ? p : x)));
  const lugares = useMemo(() => puntos.filter(Boolean), [puntos]);
  const lineas = useMemo(() => rutas.opciones.map((o, i) => ({ camino: o.camino, elegida: i === elegida })), [rutas.opciones, elegida]);

  const guardar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const cuerpo = {
      ...d, puntos, salida: aSegundos(d.salida), tolerancia_m: Math.round(Number(d.tolerancia_km.replace(",", ".")) * 1000),
      peso_t: d.peso_t.replace(",", "."), ruta_km: rutas.opciones[elegida]?.km, conductor_id: d.conductor_id || viaje?.conductor.id, placa: d.placa || viaje?.vehiculo.placa,
    };
    const r = await hacer(() => {
      if (!completos) throw new Error("Escoja de la lista de dónde sale y a dónde llega.");
      return psi(viaje ? `viajes/${viaje.id}` : "viajes", { metodo: viaje ? "PUT" : "POST", cuerpo });
    });
    if (r) location.href = `/viajes/${r.id}`;
  };

  return (
    <main className="tablero armado">
      <div className="tablero-lista">
        <h1>{viaje ? `Cambiar el viaje GA-${viaje.id}` : "Nuevo viaje"}</h1>
        {!viaje && <Manifiesto cuenta={rndc} alTraer={traer} alRegistrar={alRegistrar} />}
        <form ref={forma} onSubmit={guardar}>
          <fieldset>
            <legend>La ruta</legend>
            {puntos.map((p, i) => (
              <Lugar
                key={`${i}-${puntos.length}`} valor={p} alCambiar={(x) => cambiar(i, x)}
                etiqueta={i === 0 ? "Sale de" : i === puntos.length - 1 ? "Llega a" : "Pasa por"}
                alQuitar={i > 0 && i < puntos.length - 1 ? () => setPuntos(puntos.filter((_, k) => k !== i)) : undefined}
              />
            ))}
            {puntos.length < 8 && <button type="button" className="boton linea" onClick={() => setPuntos([...puntos.slice(0, -1), null, puntos[puntos.length - 1]])}>Agregar un lugar por donde pasa</button>}
            <div className="rutas" aria-live="polite">
              {rutas.buscando && <p className="cargando">Trazando la ruta…</p>}
              {rutas.error && <p role="alert">{rutas.error} El viaje se puede guardar sin ruta, pero no habrá avisos de desvío.</p>}
              {!rutas.buscando && rutas.opciones.map((o, i) => (
                <label key={o.ruta}><input type="radio" name="opcion" checked={i === elegida} onChange={() => setElegida(i)} /><span><strong>{miles(o.km)} km</strong> unas {duracion(o.min)}</span></label>
              ))}
              {!rutas.buscando && rutas.opciones.length > 0 && <p>{rutas.opciones.length > 1 ? "Escoja la ruta acordada: de esa no se puede salir el camión. " : "Esta es la ruta acordada. "}Si va por otro lado, arrastre los puntos en el mapa o agregue un lugar.</p>}
            </div>
          </fieldset>
          <fieldset className="dos">
            <legend>La carga</legend>
            <label className="ancho">Empresa que contrata
              <select name="empresa_id" required defaultValue={viaje?.empresa.id || ""}>
                <option value="" disabled>Escoja la empresa</option>
                {empresas.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              </select>
            </label>
            <label className="ancho">Qué lleva<input name="carga" required maxLength={200} defaultValue={viaje?.carga} placeholder="Cerámica en estibas" /></label>
            <label>Peso en toneladas<input name="peso_t" inputMode="decimal" defaultValue={viaje?.peso_t ? String(viaje.peso_t).replace(".", ",") : ""} placeholder="32,5" /></label>
            <label>Remesa o manifiesto<input name="documento" maxLength={40} defaultValue={viaje?.documento || ""} /></label>
            <label className="ancho">Indicaciones para el conductor<textarea name="notas" rows={2} maxLength={500} defaultValue={viaje?.notas || ""} /></label>
          </fieldset>
          <fieldset className="dos">
            <legend>Quién la lleva</legend>
            <label>Conductor
              <select name="conductor_id" required disabled={enRuta} defaultValue={viaje?.conductor.id || ""}>
                <option value="" disabled>Escoja el conductor</option>
                {conductores.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
              </select>
            </label>
            <label>Camión
              <select name="placa" required disabled={enRuta} defaultValue={viaje?.vehiculo.placa || ""}>
                <option value="" disabled>Escoja el camión</option>
                {camiones.map((x) => <option key={x.placa} value={x.placa}>{placa(x.placa)}{x.con_gps ? "" : " (sin GPS)"}</option>)}
              </select>
            </label>
            <label>Sale<input name="salida" type="datetime-local" min={`${diaISO(0)}T00:00`} defaultValue={aCampo(viaje?.salida)} /></label>
          </fieldset>
          <fieldset className="tres">
            <legend>Avisar cuando</legend>
            <label>Pase de (km/h)<input name="limite_kmh" type="number" min={20} max={120} defaultValue={viaje?.limite_kmh || 80} /></label>
            <label>Se aleje de la ruta (km)<input name="tolerancia_km" inputMode="decimal" defaultValue={String((viaje?.tolerancia_m || 1000) / 1000).replace(".", ",")} /></label>
            <label>Se detenga (minutos)<input name="parada_min" type="number" min={3} max={120} defaultValue={viaje?.parada_min || 5} /></label>
          </fieldset>
          {error && <p className="aviso" role="alert">{error}</p>}
          <div className="acciones">
            <button className="boton rojo" disabled={ocupado || rutas.buscando}>{ocupado ? "Guardando…" : viaje ? "Guardar los cambios" : "Armar el viaje"}</button>
            <Link className="boton linea" href={viaje ? `/viajes/${viaje.id}` : "/oficina"}>Volver</Link>
          </div>
        </form>
      </div>
      <Mapa rutas={lineas} lugares={lugares} encuadre={`${llave} ${rutas.opciones.length}`} alElegir={setElegida} alMover={(i, p) => { const reales = puntos.map((x, k) => (x ? k : -1)).filter((k) => k >= 0); cambiar(reales[i], { ...puntos[reales[i]], ...p }); }} />
    </main>
  );
}

export default function FormularioViaje({ id }) {
  const empresas = useSondeo("empresas", NUNCA);
  const usuarios = useSondeo("usuarios", NUNCA);
  const vehiculos = useSondeo("vehiculos", NUNCA);
  const viaje = useSondeo(id ? `viajes/${id}` : "yo", NUNCA);
  const rndc = useSondeo("rndc", NUNCA);
  const error = empresas.error || usuarios.error || vehiculos.error || viaje.error;
  if (error) return <main className="espera"><p className="aviso" role="alert">{error}</p></main>;
  if (!empresas.datos || !usuarios.datos || !vehiculos.datos || !viaje.datos || !(rndc.datos || rndc.error)) return <main className="espera"><p className="cargando">Preparando el formulario…</p></main>;
  const datos = { empresas: empresas.datos.filter((x) => x.activa), conductores: usuarios.datos.filter((x) => x.activo && x.rol === "conductor"), camiones: vehiculos.datos.filter((x) => x.activo) };
  const falta = [["empresas", "una empresa"], ["conductores", "un conductor"], ["camiones", "un camión"]].filter(([k]) => !datos[k].length).map(([, t]) => t);
  if (falta.length && !rndc.datos?.usuario) {
    return (
      <main className="espera">
        <h1>Antes de armar un viaje</h1>
        <p>Falta registrar {falta.join(" y ")}.</p>
        <Link className="boton rojo" href="/oficina/registro">Ir al registro</Link>
      </main>
    );
  }
  const alRegistrar = () => Promise.all([empresas.refrescar(), usuarios.refrescar(), vehiculos.refrescar()]);
  return <Armado viaje={id ? viaje.datos : null} {...datos} rndc={rndc.datos} alRegistrar={alRegistrar} />;
}
