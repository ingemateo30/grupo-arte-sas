"use client";
import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import municipios, { PRINCIPALES } from "@/data/municipios";

const TANDA = 60; // la lista completa se va dibujando a medida que se baja

// Sin tildes, mayúsculas ni signos: «cucuta» encuentra «Cúcuta».
const plano = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const junto = (s) => s.replace(/ /g, "");

// Se arma una sola vez, cuando alguien toca uno de los campos.
let ciudades;
const armar = () => {
  if (ciudades) return ciudades;
  const todas = [];
  for (const [depto, nombres] of Object.entries(municipios)) {
    for (const m of nombres.split(", ")) {
      const nombre = m.split("/")[0];
      todas.push({ nombre, depto, texto: `${nombre}, ${depto}`, claves: m.split("/").map(plano), donde: plano(depto) });
    }
  }
  const { compare } = new Intl.Collator("es");
  todas.sort((a, b) => compare(a.texto, b.texto));
  const principales = PRINCIPALES.map((texto) => todas.find((c) => c.texto === texto));
  ciudades = { todas, principales, orden: [...principales, ...todas.filter((c) => !principales.includes(c))] };
  return ciudades;
};

// De mejor a peor: las que empiezan así (también si se escribe «sangil» o «Dos Quebradas»), las que empiezan así sin el artículo
// («El Socorro»), las que tienen todas las palabras y las que las completan con el departamento.
const buscar = (escrito) => {
  const q = plano(escrito);
  const sinArticulo = q.replace(/^(el|la|los|las) /, "");
  const palabras = q.split(" ").filter((p, i, t) => t.length === 1 || !/^(el|la|los|las|de|del)$/.test(p));
  const grupos = [[], [], [], []];
  for (const c of armar().orden) {
    const empieza = (s) => c.claves.some((k) => junto(k).startsWith(junto(s)));
    const tiene = (donde) => palabras.every((p) => donde.includes(` ${p}`));
    const nombres = ` ${c.claves.join(" ")}`;
    const cual = [empieza(q), empieza(sinArticulo), tiene(nombres), tiene(`${nombres} ${c.donde}`)].indexOf(true);
    if (cual >= 0) grupos[cual].push(c);
  }
  return [].concat(...grupos);
};

/** Campo para escoger un municipio de Colombia. También acepta uno que no esté en la lista. */
export default function Ciudad({ name, titulo, ejemplo, alElegir }) {
  const [texto, setTexto] = useState("");
  const [elegida, setElegida] = useState("");
  const [abierta, setAbierta] = useState(false);
  const [activa, setActiva] = useState(-1);
  const [cuantas, setCuantas] = useState(TANDA);
  const campo = useRef(null);
  const lista = useRef(null);
  const recien = useRef(false); // acaba de entrar al campo
  const id = `ciudad-${name}`;
  // Con la ciudad ya escogida se vuelve a mostrar la lista entera, por si la quieren cambiar.
  const busca = plano(texto) !== "" && texto !== elegida;

  const opciones = useMemo(() => {
    if (!abierta) return [];
    return busca ? buscar(texto) : [...armar().principales, ...armar().todas];
  }, [abierta, busca, texto]);

  // Con las flechas, la lista acompaña a la opción marcada.
  useEffect(() => {
    const caja = lista.current;
    const li = caja?.querySelector("[aria-selected=true]");
    if (!li) return;
    const abajo = li.offsetTop + li.offsetHeight;
    if (li.offsetTop < caja.scrollTop) caja.scrollTop = activa ? li.offsetTop : 0;
    else if (abajo > caja.scrollTop + caja.clientHeight) caja.scrollTop = abajo - caja.clientHeight;
  }, [activa]);

  const abrir = () => {
    setAbierta(true);
    setActiva(-1);
    setCuantas(TANDA);
  };

  const elegir = (c) => {
    setAbierta(false);
    setElegida(c.texto);
    if (c.texto === texto) return;
    setTexto(c.texto);
    alElegir();
  };

  const conDedo = () => matchMedia("(pointer: coarse)").matches;

  const alEntrar = () => {
    abrir();
    recien.current = true;
    // Si la lista no cabe debajo, el campo sube. En el celular siempre, porque el teclado tapa media pantalla.
    setTimeout(() => {
      const c = campo.current;
      if (!c?.contains(document.activeElement)) return;
      if (conDedo() || c.getBoundingClientRect().bottom + 280 > innerHeight) c.scrollIntoView();
    }, 250);
  };

  // El toque que abre la lista deja marcada la ciudad que ya había, para escribir otra encima.
  const alTocar = (e) => {
    const abre = !abierta || recien.current;
    recien.current = false;
    if (!abre) return;
    abrir();
    if (texto === elegida) e.currentTarget.select();
  };

  const alEscribir = (e) => {
    abrir();
    setTexto(e.target.value);
    setActiva(plano(e.target.value) ? 0 : -1);
    if (lista.current) lista.current.scrollTop = 0;
  };

  const alTeclear = (e) => {
    const paso = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (paso) {
      e.preventDefault();
      if (!abierta) return abrir();
      const n = Math.max(0, Math.min(opciones.length - 1, activa + paso));
      setActiva(n);
      if (n > cuantas - 5) setCuantas(n + TANDA);
    } else if (e.key === "Enter" && opciones[activa]) {
      e.preventDefault();
      elegir(opciones[activa]);
    } else if (e.key === "Escape" && abierta) {
      e.preventDefault();
      setAbierta(false);
    }
  };

  // Si alcanzó a escribir el nombre completo y solo hay una así, queda con su tilde y su departamento.
  const alSalir = () => {
    setAbierta(false);
    const q = plano(texto);
    const iguales = busca ? armar().todas.filter((c) => c.claves.includes(q) || plano(c.texto) === q) : [];
    if (iguales.length === 1) elegir(iguales[0]);
  };

  const alBajar = ({ currentTarget: c }) => {
    if (c.scrollTop + c.clientHeight * 2 > c.scrollHeight && cuantas < opciones.length) setCuantas(cuantas + TANDA * 2);
  };

  return (
    <div className="ciudad" ref={campo}>
      <label htmlFor={id}>{titulo}</label>
      <input
        id={id} name={name} required placeholder={ejemplo} value={texto} autoComplete="off" spellCheck={false}
        role="combobox" aria-autocomplete="list" aria-expanded={opciones.length > 0} aria-controls={`${id}-lista`}
        aria-activedescendant={opciones[activa] ? `${id}-${activa}` : undefined}
        onChange={alEscribir} onFocus={alEntrar} onClick={alTocar} onBlur={alSalir} onKeyDown={alTeclear}
      />
      {opciones.length > 0 && (
        // Tocar la lista no le quita el cursor al campo, y con el tabulador se pasa de largo.
        <ul id={`${id}-lista`} role="listbox" aria-label="Municipios de Colombia" tabIndex={-1} ref={lista} onMouseDown={(e) => e.preventDefault()} onScroll={alBajar}>
          {opciones.slice(0, cuantas).map((c, i) => (
            <Fragment key={i}>
              {!busca && i === 0 && <li role="presentation">Principales</li>}
              {!busca && i === PRINCIPALES.length && <li role="presentation">Todos los municipios</li>}
              <li
                id={`${id}-${i}`} role="option" aria-selected={i === activa}
                onClick={() => {
                  if (conDedo()) document.activeElement.blur(); // esconde el teclado, y al salir del campo puede quedar otra: va antes
                  elegir(c);
                }}
              >
                <b>{c.nombre}</b> {c.depto}
              </li>
            </Fragment>
          ))}
        </ul>
      )}
      {abierta && busca && !opciones.length && <p role="status">No está en la lista. Puede dejarla escrita así.</p>}
    </div>
  );
}
