"use client";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Image from "next/image";
import { paradas } from "@/data/empresa";
import { avisar } from "./avisos";
import { CENTRO, corrido, dibujarMula, EJE_DELANTERO, EJES_REMOLQUE, hojaPara, LARGO, LIENZO, RADIO, SENO, traerVistas } from "./mula";
import Velocimetro, { LIMITE, marcar } from "./velocimetro";

const ANCHO = 4300;
const ALTO = 900;
// Puntos de la vía: curvas de Bézier encadenadas.
const PUNTOS = [
  [-300, 700], [0, 700], [240, 800], [540, 800], [840, 800], [900, 800], [1060, 545], [1220, 290], [1310, 290],
  [1600, 290], [1890, 290], [1960, 290], [2120, 545], [2280, 800], [2370, 800], [2660, 800], [2950, 800], [3020, 800],
  [3180, 545], [3340, 290], [3430, 290], [3720, 290], [4010, 290], [4150, 290], [4600, 470],
];
const VIA = `M${PUNTOS[0]}C${PUNTOS.slice(1).join(" ")}`;
// Centro de cada parada: la primera va sobre la vía, la segunda debajo, y así.
const X = [560, 1600, 2660, 3720];
const SALIDA = 430;

// La vía como lista de puntos, con el largo recorrido hasta cada uno.
const via = [];
for (let s = 0; s + 3 < PUNTOS.length; s += 3) {
  const [a, b, c, d] = PUNTOS.slice(s, s + 4);
  for (let k = 0; k < 90; k++) {
    const t = k / 90;
    const u = 1 - t;
    const eje = (i) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
    const p = { x: eje(0), y: eje(1), l: 0 };
    const q = via[via.length - 1];
    if (q) p.l = q.l + Math.hypot(p.x - q.x, p.y - q.y);
    via.push(p);
  }
}

const mezcla = (a, b, t) => a + (b - a) * t;

// Punto de la vía en el que `campo` alcanza `valor` (tanto x como el largo siempre crecen).
function buscar(campo, valor) {
  let a = 0;
  let b = via.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (via[m][campo] < valor) a = m;
    else b = m;
  }
  return { a, b, t: Math.min(1, Math.max(0, (valor - via[a][campo]) / (via[b][campo] - via[a][campo]))) };
}

// Rumbo de cada parte de la mula en cada punto: sus ejes van siempre sobre la vía.
function calcularRumbos(metro) {
  const lejos = (i, paso, distancia) => {
    let j = i;
    while (via[j + paso] && Math.hypot(via[j].x - via[i].x, (via[j].y - via[i].y) / SENO) < distancia * metro) j += paso;
    return via[j];
  };
  const rumbo = (a, b) => Math.atan2((a.y - b.y) / SENO, b.x - a.x);
  return via.map((p, i) => [rumbo(p, lejos(i, 1, EJE_DELANTERO)), rumbo(lejos(i, -1, EJES_REMOLQUE), p)]);
}

const largoEn = (x) => {
  const { a, b, t } = buscar("x", x);
  return mezcla(via[a].l, via[b].l, t);
};

// La velocidad de la mula a escala. De 90 para arriba se comprime: una bajada muy brusca daría 300 km/h.
const enPantalla = (v) => Math.min(138, v < 90 ? v : 90 + (v - 90) * 0.3);

export default function Ruta() {
  const seccion = useRef(null);
  const tira = useRef(null);
  const lienzo = useRef(null);
  const reloj = useRef(null);
  const [quieta, setQuieta] = useState(false);

  useEffect(() => {
    const ctx = lienzo.current.getContext("2d");
    const items = [...tira.current.querySelectorAll("li")];
    let vivo = true;
    let cuadro = 0;
    let antes = 0;
    let puesta = false;
    let velocidad = 0;
    let largoAntes = null;
    let excedida = 0;
    let salto = 0; // hasta cuándo no se avisa
    let dibujada = []; // con qué hoja y en qué punto de la vía se dibujó la mula
    let p, ancho, escala, metro, puntos, rumbos, tramos;

    const medir = () => {
      ancho = (tira.current.clientHeight * ANCHO) / ALTO;
      escala = ancho / ANCHO;
      tira.current.style.width = `${ancho}px`;
      // En pantallas angostas la mula se achica para que quepa completa.
      const nuevo = Math.min(33, (innerWidth * 0.92) / escala / LARGO);
      if (nuevo !== metro) rumbos = calcularRumbos(nuevo);
      metro = nuevo;
      // Cada parada queda centrada cuando la mula llega; la primera se ve completa desde la salida.
      const salida = X[0] - ((innerWidth - items[0].offsetWidth) / 2 - 12) / escala;
      tramos = [Math.max(SALIDA, salida + CENTRO * metro), ...X.slice(1).map((x) => x + CENTRO * metro)].map(largoEn);
      puntos = Math.min(2, devicePixelRatio || 1);
      const c = lienzo.current;
      c.width = Math.round(LIENZO.ancho * metro * escala * puntos);
      c.height = Math.round(LIENZO.alto * metro * escala * puntos);
      dibujada = [];
      c.style.width = `${c.width / puntos}px`;
      c.style.height = `${c.height / puntos}px`;
    };

    const pintar = (ahora) => {
      cuadro = 0;
      if (!seccion.current) return; // acaban de pasar a otra página
      const r = seccion.current.getBoundingClientRect();
      const fuera = r.bottom < -200 || r.top > innerHeight + 200;
      const meta = quieta ? 0 : Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
      // La mula tiene peso: alcanza al desplazamiento con una inercia corta, sin dar saltos.
      if (fuera || p === undefined) p = meta;
      const dt = antes ? Math.min(50, ahora - antes) : 16;
      p += (meta - p) * (1 - Math.exp(-dt / 90));
      const sigue = Math.abs(meta - p) > 0.0002;
      if (!sigue) p = meta;
      if (sigue || velocidad > 1) {
        antes = ahora;
        pedir();
      } else antes = 0;
      if (fuera) {
        velocidad = 0;
        largoAntes = null;
        return;
      }
      // Entre parada y parada acelera; al llegar a cada una baja la velocidad.
      const s = Math.min(tramos.length - 2, Math.floor(p * (tramos.length - 1)));
      const u = p * (tramos.length - 1) - s;
      const recorrido = mezcla(tramos[s], tramos[s + 1], u - (0.6 / (2 * Math.PI)) * Math.sin(2 * Math.PI * u));
      const { a, b, t } = buscar("l", recorrido);
      // Metros por segundo a kilómetros por hora, promediados: un golpe de rueda no es ir rápido.
      const avance = largoAntes === null ? 0 : Math.abs(recorrido - largoAntes) / metro;
      const actual = (avance / dt) * 3600;
      largoAntes = recorrido;
      velocidad += (actual - velocidad) * (1 - Math.exp(-dt / 330));
      const kmh = enPantalla(velocidad);
      marcar(reloj.current, kmh);
      excedida = kmh > LIMITE && ahora > salto ? excedida + dt : 0;
      if (excedida > 350) {
        salto = ahora + 12000;
        avisar("velocidad", { velocidad: Math.round(kmh) });
      }
      const x = mezcla(via[a].x, via[b].x, t);
      const y = mezcla(via[a].y, via[b].y, t);
      const centro = x - CENTRO * metro;
      const lado = metro * escala;
      const vistas = hojaPara(lado * puntos);
      // No se vuelve a dibujar si está quieta (el velocímetro tarda en bajar) ni si ya pasó por debajo del menú.
      if (vistas && r.bottom > 90 && (vistas !== dibujada[0] || recorrido !== dibujada[1])) {
        dibujada = [vistas, recorrido];
        ctx.setTransform(puntos, 0, 0, puntos, 0, 0);
        ctx.clearRect(0, 0, LIENZO.ancho * lado, LIENZO.alto * lado);
        ctx.translate(LIENZO.x * lado, LIENZO.y * lado);
        dibujarMula(ctx, vistas, mezcla(rumbos[a][0], rumbos[b][0], t), mezcla(rumbos[a][1], rumbos[b][1], t), lado, { rueda: recorrido / metro / RADIO, borroso: corrido(avance) });
      }
      lienzo.current.style.transform = `translate3d(${x * escala - LIENZO.x * lado}px, ${y * escala - LIENZO.y * lado}px, 0)`;
      const corrida = Math.max(0, Math.min(ancho - innerWidth, centro * escala - innerWidth / 2));
      tira.current.style.transform = quieta ? "none" : `translate3d(${-corrida}px, 0, 0)`;
      // Quieta se recorre a mano, de lado: arranca con la primera parada a la vista.
      if (!puesta) tira.current.parentElement.scrollLeft = quieta ? corrida : 0;
      puesta = true;
      items.forEach((li, i) => li.classList.toggle("activa", Math.abs(X[i] - centro) < 430));
    };
    const pedir = () => { cuadro ||= requestAnimationFrame(pintar); };
    // Saltar a otra parte de la página con un enlace también la hace pasar volando: eso no cuenta.
    const alSaltar = (e) => { if (e.target.closest?.("a[href*='#']")) salto = performance.now() + 2500; };

    medir();
    pintar();
    // La mula se descarga con el primer desplazamiento, para que esté lista al llegar al recorrido.
    const mostrar = () => {
      if (!vivo || !hojaPara(1)) return;
      lienzo.current.classList.add("lista");
      pedir();
    };
    const traer = () => {
      traerVistas("ligera").then(mostrar, () => {});
      traerVistas("via").then(mostrar, () => setTimeout(() => vivo && traer(), 5000));
    };
    const alCambiar = () => {
      medir();
      largoAntes = null;
      pedir();
    };
    if (scrollY > 0 || seccion.current.getBoundingClientRect().top < innerHeight) traer();
    else addEventListener("scroll", traer, { passive: true, once: true });
    // La hoja ligera se adelanta cuando la página termina de cargar: con internet lento, el camión ya está ahí al bajar.
    const adelantar = () => setTimeout(() => vivo && traerVistas("ligera").catch(() => {}), 600);
    if (document.readyState === "complete") adelantar();
    else addEventListener("load", adelantar, { once: true });
    addEventListener("scroll", pedir, { passive: true });
    document.addEventListener("click", alSaltar);
    addEventListener("resize", alCambiar);
    return () => {
      vivo = false;
      cancelAnimationFrame(cuadro);
      removeEventListener("scroll", traer);
      removeEventListener("load", adelantar);
      removeEventListener("scroll", pedir);
      document.removeEventListener("click", alSaltar);
      removeEventListener("resize", alCambiar);
    };
  }, [quieta]);

  // Quieta, la sección mide mucho menos: hay que volver a su comienzo para no perderla de vista.
  const cambiarModo = () => {
    flushSync(() => setQuieta(!quieta));
    seccion.current.scrollIntoView();
  };

  return (
    <section id="ruta" className={quieta ? "ruta quieta" : "ruta"} ref={seccion} aria-labelledby="ruta-titulo">
      <div className="ruta-fija">
        <div className="ruta-cabeza">
          <h2 id="ruta-titulo">Así viaja su carga</h2>
          {!quieta && <Velocimetro ref={reloj} />}
        </div>
        <div className="ruta-carril" tabIndex={quieta ? 0 : undefined}>
          <div className="ruta-tira" ref={tira}>
            <svg className="ruta-via" viewBox={`0 0 ${ANCHO} ${ALTO}`} aria-hidden="true">
              <path d={VIA} className="via-sombra" />
              <path d={VIA} className="via-borde" />
              <path d={VIA} className="via" />
              <path d={VIA} className="via-eje" />
            </svg>
            <canvas className="ruta-mula" ref={lienzo} aria-hidden="true" />
            <ol>
              {paradas.map((p, i) => (
                <li key={p.titulo} className={i % 2 ? "abajo" : "arriba"} style={{ left: `${(X[i] / ANCHO) * 100}%` }}>
                  <div className="pildora">
                    <Image src={p.foto} alt={p.alt} fill sizes="640px" style={{ objectPosition: p.foco }} />
                  </div>
                  <div><h3>{p.titulo}</h3><p>{p.texto}</p></div>
                </li>
              ))}
            </ol>
          </div>
        </div>
        {/* Solo se muestra a quien pidió menos movimiento en su equipo. */}
        <button className="ruta-modo boton borde" type="button" onClick={cambiarModo}>
          {quieta ? "Ver en movimiento" : "Ver sin movimiento"}
        </button>
      </div>
    </section>
  );
}
