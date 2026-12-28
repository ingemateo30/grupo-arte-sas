"use client";
import { useEffect, useRef, useState } from "react";
import { avisar } from "./avisos";
import { dibujarMula, EJES_REMOLQUE, LIENZO, SENO, traerVistas } from "./mula";
import Senal, { MOTIVOS } from "./portal/Senales";
import Velocimetro, { LIMITE, marcar } from "./velocimetro";

const RITMO = 0.42; // la vía pasa más despacio que en la realidad, para alcanzar a mirarla
const VELOCIDAD = { normal: 62, acelera: 126, afuera: 46, para: 0 };
const AFUERA = -8; // metros a un lado de la vía
const RAZONES = MOTIVOS.filter(([m]) => ["tanqueo", "comida", "descanso", "falla"].includes(m));
const TERRENO = "#0a3f5e";

// El eje de la vía en metros: dos curvas suaves sumadas, que no se repiten a la vista.
const eje = (x) => 2.6 * Math.sin(x / 19) + 1.4 * Math.sin(x / 8.3 + 1);

export default function Maneje() {
  const seccion = useRef(null);
  const lienzo = useRef(null);
  const reloj = useRef(null);
  const camion = useRef({ x: 40, v: VELOCIDAD.normal, lado: 0, giro: 0, cabezote: 0, remolque: 0, modo: "normal", desde: 0, huella: [] });
  const [modo, setModo] = useState("normal");
  const [pregunta, setPregunta] = useState(false);

  const poner = (nuevo) => {
    Object.assign(camion.current, { modo: nuevo, desde: performance.now(), avisado: false });
    setModo(nuevo);
    setPregunta(false);
  };

  useEffect(() => {
    const ctx = lienzo.current.getContext("2d", { alpha: false });
    const suelo = document.createElement("canvas");
    const curvas = new window.Image();
    // La mula borra al fundir sus sombras: va en su propio lienzo y después se pega.
    const aparte = document.createElement("canvas");
    const mula = aparte.getContext("2d");
    const c = camion.current;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let hoja = null;
    let cuadro = 0;
    let antes = 0;
    let visible = false;
    let ancho, alto, metro, puntos, teja;

    const medir = () => {
      ancho = lienzo.current.clientWidth;
      alto = lienzo.current.clientHeight;
      metro = Math.max(15.5, Math.min(34, ancho / 46));
      puntos = Math.min(ancho > 900 ? 1.5 : 2, devicePixelRatio || 1);
      lienzo.current.width = Math.round(ancho * puntos);
      lienzo.current.height = Math.round(alto * puntos);
      aparte.width = Math.round(LIENZO.ancho * metro * puntos);
      aparte.height = Math.round(LIENZO.alto * metro * puntos);
      if (curvas.naturalWidth) allanar();
    };

    // Las curvas de nivel se dibujan una sola vez, en su propio lienzo: repetirlas en cada cuadro traba a los equipos lentos.
    const allanar = () => {
      const { width, height } = lienzo.current;
      const largo = (height * curvas.naturalWidth) / curvas.naturalHeight;
      const tope = 4e6 / height; // hasta 4 millones de puntos: 16 MB
      teja = Math.round(Math.min(largo, Math.max(tope, width * 1.5)));
      const k = Math.min(1, Math.sqrt(tope / teja));
      suelo.width = Math.round(teja * k);
      suelo.height = Math.round(height * k);
      const s = suelo.getContext("2d", { alpha: false });
      s.fillStyle = TERRENO;
      s.fillRect(0, 0, suelo.width, suelo.height);
      s.globalAlpha = 0.75;
      s.drawImage(curvas, 0, 0, largo * k, suelo.height);
    };

    const mover = (dt, ahora) => {
      const meta = VELOCIDAD[c.modo];
      c.v += (meta - c.v) * (1 - Math.exp(-dt / (meta < c.v ? 0.75 : 1.15)));
      if (meta === 0 && c.v < 0.8) c.v = 0;
      const paso = (c.v / 3.6) * RITMO * dt;
      const y0 = eje(c.x) + c.lado;
      // Se abre y vuelve a la vía manejando, no resbalando: solo cambia de lado si avanza.
      const destino = c.modo === "afuera" ? AFUERA : 0;
      const g = Math.max(-0.42, Math.min(0.42, (destino - c.lado) * 0.16));
      c.giro += (g - c.giro) * (1 - Math.exp(-paso / 3.2));
      c.x += paso;
      c.lado += c.giro * paso;
      if (paso > 0.0005) {
        const rumbo = Math.atan2(eje(c.x) + c.lado - y0, paso);
        c.cabezote += (rumbo - c.cabezote) * (1 - Math.exp(-paso / 1.4));
        c.remolque += (paso / EJES_REMOLQUE) * Math.sin(c.cabezote - c.remolque);
      }
      const h = c.huella;
      if (!h.length || c.x - h[h.length - 1][0] > 0.7) h.push([c.x, eje(c.x) + c.lado, Math.abs(c.lado) > 2.9]);
      while (h.length && c.x - h[0][0] > 90) h.shift();

      // Lo que dispara cada aviso, y cuándo vuelve a la normalidad.
      if (!c.avisado) {
        if (c.modo === "acelera" && c.v > LIMITE + 14) { c.avisado = ahora; avisar("velocidad", { velocidad: Math.round(c.v) }); }
        if (c.modo === "afuera" && c.lado < -5) { c.avisado = ahora; avisar("desvio"); }
        if (c.modo === "para" && c.v === 0 && ahora - c.desde > 1600) { c.avisado = ahora; setPregunta(true); }
      } else if (c.modo !== "para" && ahora - c.avisado > 2200) poner("normal");
    };

    const pintar = () => {
      const pinX = ancho * (ancho < 700 ? 0.68 : 0.54);
      const pinY = alto * (ancho < 700 ? 0.42 : 0.5);
      const X = (x) => pinX + (x - c.x) * metro;
      // La cámara acompaña un poco al camión: así la vía también se mueve.
      const fondo = eje(c.x) * 0.55;
      const Y = (y) => pinY - (y - fondo) * metro * SENO;
      if (teja) {
        // Una teja al derecho y la siguiente en espejo, para que las curvas empalmen.
        const corrida = Math.round(c.x * metro * puntos);
        for (let n = Math.floor(corrida / teja); n * teja < corrida + lienzo.current.width; n++) {
          if (n % 2) ctx.setTransform(-1, 0, 0, 1, (n + 1) * teja - corrida, 0);
          else ctx.setTransform(1, 0, 0, 1, n * teja - corrida, 0);
          ctx.drawImage(suelo, 0, 0, teja, lienzo.current.height);
        }
      }
      ctx.setTransform(puntos, 0, 0, puntos, 0, 0);
      if (!teja) {
        ctx.fillStyle = TERRENO;
        ctx.fillRect(0, 0, ancho, alto);
      }
      const desde = c.x - pinX / metro - 3;
      const hasta = c.x + (ancho - pinX) / metro + 3;
      const via = new Path2D();
      for (let x = desde; x <= hasta; x += 1) via.lineTo(X(x), Y(eje(x)));
      const trazar = (color, metros, dy = 0) => {
        ctx.save();
        ctx.translate(0, dy);
        ctx.strokeStyle = color;
        ctx.lineWidth = metros * metro;
        ctx.stroke(via);
        ctx.restore();
      };
      ctx.lineJoin = "round";
      trazar("rgba(255, 255, 255, .09)", 10.4);
      trazar("rgba(4, 22, 34, .45)", 4.5, metro * 0.55);
      trazar("#fff", 4.42);
      trazar("#b23b49", 4);
      ctx.beginPath();
      for (let k = Math.floor(desde / 3.6) * 3.6; k < hasta; k += 3.6) {
        ctx.moveTo(X(k), Y(eje(k)));
        ctx.lineTo(X(k + 0.9), Y(eje(k + 0.9)));
        ctx.lineTo(X(k + 1.8), Y(eje(k + 1.8)));
      }
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = Math.max(2, metro * 0.15);
      ctx.stroke();
      // Las huellas que deja por fuera de la vía.
      for (const lado of [-0.95, 0.95]) {
        ctx.beginPath();
        c.huella.forEach(([x, y, fuera], i) => (fuera && i && c.huella[i - 1][2] ? ctx.lineTo(X(x), Y(y + lado)) : ctx.moveTo(X(x), Y(y + lado))));
        ctx.strokeStyle = "rgba(255, 255, 255, .22)";
        ctx.lineWidth = metro * 0.42;
        ctx.stroke();
      }
      if (hoja) {
        mula.setTransform(puntos, 0, 0, puntos, 0, 0);
        mula.clearRect(0, 0, LIENZO.ancho * metro, LIENZO.alto * metro);
        mula.translate(LIENZO.x * metro, LIENZO.y * metro);
        dibujarMula(mula, hoja, c.cabezote, c.remolque, metro);
        ctx.drawImage(aparte, X(c.x) - LIENZO.x * metro, Y(eje(c.x) + c.lado) - LIENZO.y * metro, aparte.width / puntos, aparte.height / puntos);
      }
      marcar(reloj.current, c.v);
    };

    const vivir = (ahora) => {
      cuadro = visible ? requestAnimationFrame(vivir) : 0;
      // Con pocos cuadros por segundo el tiempo se avanza en varios pasos cortos: el camión no anda en cámara lenta.
      let falta = Math.min(0.4, antes ? (ahora - antes) / 1000 : 0.016);
      antes = ahora;
      for (; falta > 0; falta -= 0.03) mover(Math.min(0.03, falta), ahora);
      pintar();
    };
    // Sin movimiento: cada botón muestra de una vez cómo queda el camión.
    const saltar = () => {
      for (let i = 0; i < 260; i++) mover(0.03, performance.now() + (c.modo === "para" ? 2000 : 0));
      pintar();
    };
    c.saltar = quieto ? saltar : null;

    medir();
    if (quieto) saltar(); else pintar();
    const traer = () => traerVistas(metro * puntos).then((v) => { hoja = v; if (lienzo.current) pintar(); }, () => {});
    const alCambiar = () => {
      medir();
      if (hoja) traer();
      pintar();
    };
    // Todo se alista una pantalla antes de llegar, y solo se mueve mientras se ve.
    const alistar = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      alistar.disconnect();
      curvas.onload = () => { allanar(); if (lienzo.current) pintar(); };
      curvas.src = "/curvas.svg";
      traer();
    }, { rootMargin: "100% 0px" });
    const mirar = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !cuadro && !quieto) { antes = 0; cuadro = requestAnimationFrame(vivir); }
    });
    alistar.observe(seccion.current);
    mirar.observe(seccion.current);
    addEventListener("resize", alCambiar);
    return () => {
      alistar.disconnect();
      mirar.disconnect();
      curvas.onload = null;
      visible = false;
      cancelAnimationFrame(cuadro);
      removeEventListener("resize", alCambiar);
    };
  }, []);

  const hacer = (nuevo) => {
    poner(nuevo);
    camion.current.saltar?.();
  };
  const explicar = (motivo) => {
    setPregunta(false);
    avisar("parada", { motivo });
    setTimeout(() => camion.current.modo === "para" && hacer("normal"), 2600);
  };

  return (
    <section id="maneje" className="maneje" ref={seccion}>
      <canvas ref={lienzo} aria-hidden="true" />
      <div className="maneje-texto">
        <h2>Maneje usted el camión</h2>
        <p>Acelere, sáquelo de la ruta o párelo. Lo que le salga en la pantalla es lo que recibe quien nos confía su carga.</p>
      </div>
      <div aria-live="polite">
        {pregunta && (
          <div className="maneje-pregunta">
            <h3>Al conductor le preguntamos por qué paró</h3>
            <ul>{RAZONES.map((m) => <li key={m[0]}><button type="button" onClick={() => explicar(m)}><Senal motivo={m[0]} />{m[1].replace(" del camión", "")}</button></li>)}</ul>
          </div>
        )}
      </div>
      <div className={pregunta ? "maneje-mandos preguntando" : "maneje-mandos"}>
        <Velocimetro ref={reloj} />
        {[["acelera", "Acelerar a fondo"], ["afuera", "Sacarlo de la ruta"], ["para", "Pararlo"]].map(([m, t]) => (
          <button key={m} type="button" className="boton blanco" aria-pressed={modo === m} onClick={() => hacer(modo === m ? "normal" : m)}>{m === "para" && modo === "para" ? "Arrancar" : t}</button>
        ))}
      </div>
    </section>
  );
}
