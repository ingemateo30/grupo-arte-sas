"use client";
import { useEffect, useId, useState } from "react";
import { llano } from "./formato";

let lista = null;
const traerLista = async () => (lista ||= (await import("@/data/municipios.json")).default.map(([nombre, dpto, lat, lng, codigo]) => ({ nombre, dpto, lat, lng, codigo, llano: llano(nombre), todo: llano(`${nombre} ${dpto}`) })));

/** El municipio de un código del DANE. */
export const municipio = async (codigo) => (await traerLista()).find((m) => m.codigo === codigo);

function buscar(texto) {
  const t = llano(texto).replace(/,/g, " ").replace(/\s+/g, " ").trim();
  if (!lista || t.length < 2) return [];
  const palabras = t.split(" ");
  const nota = (m) => (m.llano === t ? 0 : m.llano.startsWith(t) ? 1 : 2);
  return lista.filter((m) => palabras.every((p) => m.todo.startsWith(p) || m.todo.includes(` ${p}`))).sort((a, b) => nota(a) - nota(b)).slice(0, 7);
}

/** Escoger un municipio de Colombia escribiendo unas letras, con o sin tildes. */
export default function Lugar({ etiqueta, valor, alCambiar, alQuitar }) {
  const id = useId();
  const [texto, setTexto] = useState(valor ? valor.nombre : "");
  const [abierta, setAbierta] = useState(false);
  const [marcada, setMarcada] = useState(0);
  useEffect(() => setTexto(valor ? valor.nombre : ""), [valor]);
  const opciones = abierta ? buscar(texto) : [];

  const escoger = (m) => {
    setAbierta(false);
    alCambiar({ nombre: `${m.nombre}, ${m.dpto}`, lat: m.lat, lng: m.lng });
  };
  const tecla = (e) => {
    if (e.key === "Escape") setAbierta(false);
    if (!opciones.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setMarcada((marcada + (e.key === "ArrowDown" ? 1 : opciones.length - 1)) % opciones.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      escoger(opciones[marcada] || opciones[0]);
    }
  };
  return (
    <div className="lugar-campo">
      <label htmlFor={id}>{etiqueta}</label>
      <input
        id={id} value={texto} autoComplete="off" role="combobox" aria-expanded={opciones.length > 0} aria-controls={`${id}l`} aria-autocomplete="list"
        aria-activedescendant={opciones.length ? `${id}-${marcada}` : undefined} placeholder="Escriba el municipio"
        onFocus={traerLista} onKeyDown={tecla} onBlur={() => { setAbierta(false); setTexto(valor ? valor.nombre : ""); }}
        onChange={(e) => { const t = e.target.value; setTexto(t); traerLista().then(() => { setAbierta(true); setMarcada(0); }); }}
      />
      {alQuitar && <button type="button" className="lugar-quitar" onClick={alQuitar}>Quitar</button>}
      <ul id={`${id}l`} role="listbox" hidden={!opciones.length}>
        {opciones.map((m, i) => (
          <li key={`${m.nombre}${m.dpto}`} id={`${id}-${i}`} role="option" aria-selected={i === marcada} onMouseEnter={() => setMarcada(i)} onMouseDown={(e) => { e.preventDefault(); escoger(m); }}>
            <strong>{m.nombre}</strong> {m.dpto}
          </li>
        ))}
      </ul>
    </div>
  );
}
