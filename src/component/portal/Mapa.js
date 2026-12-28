"use client";
import { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { placa } from "./formato";

/** De la hoja de rumbos (una vista cada 10°, de -70° a 70°), la que toca. Hacia la izquierda es la misma, reflejada. */
function vista(rumbo) {
  let g = ((90 - (rumbo === null ? 90 : rumbo) + 540) % 360) - 180;
  const reflejo = Math.abs(g) > 90;
  if (reflejo) g = (g > 0 ? 180 : -180) - g;
  const celda = Math.min(14, Math.max(0, Math.round((g + 70) / 10)));
  return `background-position:${((celda / 14) * 100).toFixed(2)}% 0${reflejo ? ";transform:scaleX(-1)" : ""}`;
}

/**
 * El mapa de los viajes, sobre OpenStreetMap.
 *   camiones  [{ id, placa, posicion, clase }]            rutas   [{ camino: [[lat, lng], …], elegida }]
 *   rastro    [[lat, lng], …], por donde ha ido           lugares [{ nombre, lat, lng }], con alMover(i, punto) se pueden arrastrar
 *   marcas    [{ id, lat, lng, clase, texto }]            encuadre: cuando cambia, el mapa vuelve a mostrar todo
 */
export default function Mapa({ camiones = [], rutas = [], rastro, lugares = [], marcas = [], encuadre, alMover, alElegir, alTocar }) {
  const caja = useRef(null);
  const mapa = useRef(null);
  const capas = useRef({});
  const mulas = useRef(new Map());
  const acciones = useRef({});
  acciones.current = { alMover, alElegir, alTocar };
  const [L, setL] = useState(null);

  useEffect(() => {
    let vivo = true;
    import("leaflet").then((m) => vivo && setL(() => m.default));
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    if (!L) return undefined;
    // En el celular el mapa se mueve con dos dedos: con uno se sigue bajando por la página.
    const m = L.map(caja.current, { dragging: !matchMedia("(pointer: coarse) and (max-width: 800px)").matches, zoomSnap: 0.5 }).setView([6.2, -74], 6);
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
    m.on("click", (e) => acciones.current.alTocar?.(e.latlng));
    for (const c of ["rutas", "rastro", "marcas", "lugares"]) capas.current[c] = L.layerGroup().addTo(m);
    mapa.current = m;
    const mirar = window.ResizeObserver && new ResizeObserver(() => m.invalidateSize());
    if (mirar) mirar.observe(caja.current);
    const lista = mulas.current;
    return () => {
      if (mirar) mirar.disconnect();
      lista.clear();
      m.remove();
      mapa.current = null;
    };
  }, [L]);

  useEffect(() => {
    if (!mapa.current) return;
    const g = capas.current.rutas.clearLayers();
    // La acordada, como la vía del logo: roja con borde blanco. Las otras opciones, en gris y se pueden tocar.
    [...rutas.keys()].sort((a, b) => rutas[a].elegida - rutas[b].elegida).forEach((i) => {
      const { camino, elegida } = rutas[i];
      const linea = (o) => L.polyline(camino, { interactive: !elegida, ...o }).on("click", () => acciones.current.alElegir?.(i)).addTo(g);
      linea({ color: "#fff", weight: elegida ? 10 : 8 });
      linea({ color: elegida ? "#b23b49" : "#7d919d", weight: elegida ? 6 : 5 });
    });
  }, [L, rutas]);

  useEffect(() => {
    if (!mapa.current) return;
    const g = capas.current.rastro.clearLayers();
    if (rastro?.length > 1) L.polyline(rastro, { color: "#082b40", weight: 3, interactive: false }).addTo(g);
  }, [L, rastro]);

  useEffect(() => {
    if (!mapa.current) return;
    const g = capas.current.marcas.clearLayers();
    marcas.forEach((n) => {
      const texto = document.createElement("span");
      texto.textContent = n.texto;
      L.marker([n.lat, n.lng], { icon: L.divIcon({ className: `marca marca-${n.clase}`, iconSize: [20, 20] }), title: n.texto }).bindPopup(texto).addTo(g);
    });
  }, [L, marcas]);

  useEffect(() => {
    if (!mapa.current) return;
    const g = capas.current.lugares.clearLayers();
    lugares.forEach((p, i) => {
      const nombre = document.createElement("span");
      nombre.textContent = p.nombre.split(",")[0];
      const m = L.marker([p.lat, p.lng], { icon: L.divIcon({ className: `lugar${i && i < lugares.length - 1 ? " lugar-paso" : ""}`, html: nombre, iconSize: [18, 18] }), draggable: !!acciones.current.alMover, keyboard: false, zIndexOffset: 200 }).addTo(g);
      m.on("dragend", () => { const { lat, lng } = m.getLatLng(); acciones.current.alMover(i, { lat, lng }); });
    });
  }, [L, lugares]);

  // Los camiones se mueven hasta su nueva posición en vez de saltar.
  useEffect(() => {
    if (!mapa.current) return;
    const vistos = new Set();
    camiones.forEach((c) => {
      if (!c.posicion) return;
      vistos.add(c.id);
      const { lat, lng, rumbo } = c.posicion;
      const html = `<i style="${vista(rumbo)}"></i><b>${placa(c.placa)}</b>`;
      const icon = L.divIcon({ className: `mula-mapa va-${c.clase}`, html, iconSize: [86, 82] });
      let m = mulas.current.get(c.id);
      if (!m) {
        m = L.marker([lat, lng], { icon, zIndexOffset: 1000, title: placa(c.placa) }).on("click", () => acciones.current.alElegir?.(c.id)).addTo(mapa.current);
        mulas.current.set(c.id, m);
        return;
      }
      m.setIcon(icon);
      const desde = m.getLatLng();
      const inicio = performance.now();
      cancelAnimationFrame(m.cuadro);
      const mover = (t) => {
        const u = Math.min(1, (t - inicio) / 1500);
        const s = u * u * (3 - 2 * u);
        m.setLatLng([desde.lat + (lat - desde.lat) * s, desde.lng + (lng - desde.lng) * s]);
        if (u < 1 && mapa.current) m.cuadro = requestAnimationFrame(mover);
      };
      if (desde.lat !== lat || desde.lng !== lng) m.cuadro = requestAnimationFrame(mover);
    });
    mulas.current.forEach((m, id) => {
      if (vistos.has(id)) return;
      m.remove();
      mulas.current.delete(id);
    });
  }, [L, camiones]);

  const encuadrar = (animate) => {
    const puntos = [...rutas.flatMap((r) => r.camino), ...lugares.map((p) => [p.lat, p.lng]), ...camiones.filter((c) => c.posicion).map((c) => [c.posicion.lat, c.posicion.lng])];
    if (mapa.current && puntos.length) mapa.current.fitBounds(puntos, { paddingTopLeft: [56, 60], paddingBottomRight: [56, 74], maxZoom: 13, animate });
  };
  const hayAlgo = rutas.length + lugares.length + camiones.length > 0;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => encuadrar(false), [L, encuadre, hayAlgo]);

  return (
    <div className="mapa">
      <div ref={caja} className="mapa-caja" />
      <button type="button" className="mapa-todo" onClick={() => encuadrar(true)}>Ver todo</button>
    </div>
  );
}
