"use client";
import { useEffect, useRef, useState } from "react";
import { avisar } from "./avisos";
import { corrido, detallar, dibujarMula, EJES_REMOLQUE, hojaPara, RADIO, SENO, traerVistas, ver } from "./mula";
import Senal, { MOTIVOS } from "./portal/Senales";
import Velocimetro, { LIMITE, marcar } from "./velocimetro";
import { acotar, bocanada, CARRIL, eje, forrar, hacerSuelo, mancha, nublar, poste, remiendo, VIA } from "./via";

const RITMO = 0.42; // la vía pasa más despacio que en la realidad, para alcanzar a mirarla
const VELOCIDAD = { normal: 62, acelera: 126, afuera: 46, para: 0 };
const AFUERA = -6; // metros a un lado de su carril
const RAZONES = MOTIVOS.filter(([m]) => ["tanqueo", "comida", "descanso", "falla"].includes(m));
// Luces laterales del remolque, medidas desde el pin
const LATERALES = [-10.53, -7.95, -5.4, -2.85, -0.25];

// Por dónde lleva el pin quien maneja: en cada curva se abre un poco, para que el remolque no pise la raya de adentro.
const senda = (x) => 2.69 * Math.sin(x / 19) + 1.66 * Math.sin(x / 8.3 + 1) + CARRIL;

export default function Maneje() {
  const seccion = useRef(null);
  const lienzo = useRef(null);
  const texto = useRef(null);
  const mandos = useRef(null);
  const reloj = useRef(null);
  const camion = useRef({ x: 40, v: VELOCIDAD.normal, lado: 0, giro: 0, cabezote: 0, remolque: 0, rueda: 0, borroso: 0, cabeceo: 0, vaiven: 0, ladeo: 0, mece: 0, camara: 0, alza: 0, adelanto: 0, modo: "normal", desde: 0, huella: [], polvo: [] });
  const [modo, setModo] = useState("normal");
  const [pregunta, setPregunta] = useState(false);

  const poner = (nuevo) => {
    Object.assign(camion.current, { modo: nuevo, desde: performance.now(), avisado: false });
    setModo(nuevo);
    setPregunta(false);
  };

  useEffect(() => {
    const ctx = lienzo.current.getContext("2d", { alpha: false });
    const suelo = hacerSuelo();
    const c = camion.current;
    // En equipos lentos se dibuja con menos puntos: importa más que ande que verse nítido.
    const ritmo = { calidad: 1, tiempos: [], desde: 0, racha: 0, previo: null, subio: false, fijo: false, holgado: null };
    let completa = false; // ya llegó la hoja completa del camión
    let vacios = 0; // cuadros que se han visto sin camión
    let nublado = 0; // qué tanto se ven las sombras de las nubes
    let hito, nubes, polvo, rojo, ambar; // los que no siempre salen se hacen cuando toca
    let cuadro = 0;
    let antes = 0;
    let visible = false;
    let ancho, alto, nitidez, metro, puntos, letrero, piso, pisoParado, pinX, pinY;

    const medir = () => {
      ancho = lienzo.current.clientWidth;
      alto = lienzo.current.clientHeight;
      nitidez = devicePixelRatio;
      const t = texto.current;
      letrero = [t.offsetLeft + t.offsetWidth, t.offsetTop + t.offsetHeight + 8];
      // En el celular el camión ocupa casi todo el ancho, y en las demás pantallas paradas, buena parte.
      const celular = ancho < 700 && alto > ancho;
      metro = acotar(ancho / (celular ? 19.5 : ancho < alto * 1.3 ? 26 : 34), 15.5, 64);
      // Hasta dónde baja el camión: andando no se mete en los botones, y parado deja ver la pregunta.
      piso = mandos.current.offsetTop;
      pisoParado = ancho > 800 ? Math.max(letrero[1] + 3.3 * metro, alto - (alto < 722 ? 284 : 340) - 1.6 * metro) : Infinity;
      pinX = ancho * (celular ? 0.72 : 0.6);
      pinY = alto * (celular ? 0.42 : 0.51);
      puntos = Math.min(ancho > 900 ? 1.5 : 2, nitidez || 1) * ritmo.calidad;
      lienzo.current.width = Math.round(ancho * puntos);
      lienzo.current.height = Math.round(alto * puntos);
      hito = poste(metro * puntos);
      suelo.medir(metro * puntos, lienzo.current.height);
    };

    const mover = (dt, ahora) => {
      const meta = VELOCIDAD[c.modo];
      const venia = c.v;
      c.v += (meta - c.v) * (1 - Math.exp(-dt / (meta < c.v ? 0.75 : 1.15)));
      if (meta === 0) c.v = Math.max(0, c.v - 6 * dt); // termina de parar, no se queda rodando
      const paso = (c.v / 3.6) * RITMO * dt;
      const y0 = senda(c.x) + c.lado;
      // Se abre y vuelve a la vía manejando, no resbalando: solo cambia de lado si avanza.
      const destino = c.modo === "afuera" ? AFUERA : 0;
      const g = acotar((destino - c.lado) * 0.16, -0.42, 0.42);
      c.giro += (g - c.giro) * (1 - Math.exp(-paso / 3.2));
      c.x += paso;
      c.lado += c.giro * paso;
      if (paso > 0.0005) {
        const rumbo = Math.atan2(senda(c.x) + c.lado - y0, paso);
        c.cabezote += (rumbo - c.cabezote) * (1 - Math.exp(-paso / 1.4));
        c.remolque += (paso / EJES_REMOLQUE) * Math.sin(c.cabezote - c.remolque);
      }
      c.rueda = (c.rueda + paso / RADIO) % (2 * Math.PI);
      // La cabina se clava al frenar y se levanta al arrancar; después de cada golpe se queda meciendo un momento.
      const clava = acotar((venia - c.v) / dt / 3000, -0.016, 0.03);
      c.vaiven += ((clava - c.cabeceo) * 75 - c.vaiven * 8) * dt;
      c.cabeceo += c.vaiven * dt;
      const afuera = Math.abs(c.lado + CARRIL) > VIA / 2 - 0.6;
      // Los remiendos de la vía se sienten: primero en la dirección y después en la tracción.
      for (const [eje, golpe] of [[3, 0.17], [-0.35, -0.1]]) {
        const r = !afuera && remiendo(Math.floor((c.x + eje) / 17));
        if (r && r[1] === CARRIL) for (const borde of [r[0], r[0] + r[2]]) if (c.x + eje >= borde && c.x + eje - paso < borde) c.vaiven += golpe * Math.min(1.4, c.v / 62);
      }
      // En las curvas la carga se recuesta hacia afuera, y por fuera de la vía el terreno la zarandea.
      const recuesta = acotar(((c.v / 3.6) * RITMO) ** 2 * Math.sin(c.cabezote - c.remolque) * 0.0014, -0.026, 0.026);
      c.mece += ((recuesta - c.ladeo) * 14 - c.mece * 2.6) * dt + (afuera && c.v > 6 ? (Math.random() - 0.5) * 0.3 * Math.sqrt(dt) : 0);
      c.ladeo += c.mece * dt;

      const h = c.huella;
      if (!h.length || c.x - h[h.length - 1][0] > 0.7) h.push([c.x, senda(c.x) + c.lado, afuera]);
      while (h.length && c.x - h[0][0] > 90) h.shift();
      // Por fuera de la vía las llantas levantan polvo.
      if (afuera && c.v > 8 && Math.random() < dt * 46) {
        const atras = Math.random() < 0.6 ? 7.8 + Math.random() * 3 : 0.4 + Math.random() * 1.6;
        const r = atras > 3 ? c.remolque : c.cabezote;
        const cerca = Math.random() < 0.55;
        const lado = cerca ? -1.35 : 1.2;
        c.polvo.push({ cerca, forma: Math.floor(Math.random() * 3), giro: Math.random() * 6, x: c.x - atras * Math.cos(r) - lado * Math.sin(r), y: senda(c.x) + c.lado - atras * Math.sin(r) + lado * Math.cos(r), t: 0, dura: 1 + Math.random() * 1.1, sube: 0.2 + Math.random() * 0.6 });
      }
      for (const p of c.polvo) { p.t += dt / p.dura; p.x -= dt * 0.6; }
      c.polvo = c.polvo.filter((p) => p.t < 1).slice(-70);

      // Lo que dispara cada aviso, y cuándo vuelve a la normalidad.
      if (!c.avisado) {
        if (c.modo === "acelera" && c.v > LIMITE + 14) { c.avisado = ahora; avisar("velocidad", { velocidad: Math.round(c.v) }); }
        if (c.modo === "afuera" && c.lado < -5) { c.avisado = ahora; avisar("desvio"); }
        if (c.modo === "para" && c.v === 0 && ahora - c.desde > 1600) { c.avisado = ahora; setPregunta(true); }
      } else if (c.modo !== "para" && ahora - c.avisado > 2200) poner("normal");
    };

    // Si las vistas llegan cuando ya se está viendo la vía, el camión entra manejando por la izquierda.
    const entrar = () => {
      if (vacios < 0) return;
      if (!hojaPara(1)) { vacios++; return; }
      if (vacios > 4) {
        c.adelanto = pinX / metro + 5;
        c.x -= c.adelanto;
        c.cabezote = Math.atan(senda(c.x + 2) - senda(c.x + 1));
        c.remolque = Math.atan(senda(c.x - 4) - senda(c.x - 5));
        c.huella = [];
      }
      vacios = -1;
    };

    // La cámara acompaña un poco al camión, así la vía también se mueve. Si la vía va a pasar por encima del título,
    // se corre para dejarlo libre.
    const encuadrar = (dt) => {
      const largo = metro * SENO;
      // La cámara lo espera quieta y arranca a seguirlo cuando ya casi está en su sitio.
      c.adelanto = Math.max(0, c.adelanto - Math.min(Math.max(3, (c.v / 3.6) * RITMO), 0.5 + c.adelanto * 1.2) * Math.min(1, dt));
      const mira = c.x + c.adelanto;
      let techo = -9;
      for (let x = mira - pinX / metro; x < mira + (letrero[0] - pinX) / metro + 5; x += 1.5) techo = Math.max(techo, eje(x));
      const suelta = eje(mira) * 0.62 + c.lado * 0.3 + CARRIL;
      const libre = techo + VIA / 2 + 0.3 - (pinY - letrero[1]) / largo;
      // Lo más bajo del camión es la punta de adelante o la de atrás, según para dónde vaya.
      const bajo = Math.max(1.3 * Math.cos(c.cabezote) - 4.5 * Math.sin(c.cabezote), 1.3 * Math.cos(c.remolque) + 11.3 * Math.sin(c.remolque)) * SENO + 0.35;
      // Al parar, la vista sube de a poco para dejar ver la pregunta.
      c.alza += (Number(c.modo === "para") - c.alza) * (1 - Math.exp(-dt / 0.4));
      const abajo = piso - bajo * metro + Math.min(0, pisoParado - piso + bajo * metro) * c.alza;
      // La cámara se demora en llegar: apunta a donde va a estar el camión, no a donde está.
      const demora = 0.6;
      const tope = senda(c.x) + c.lado + (c.v / 3.6) * RITMO * Math.sin(c.cabezote) * demora + (abajo - pinY) / largo;
      c.camara += (Math.min(Math.max(suelta, libre), tope) - c.camara) * (1 - Math.exp(-dt / demora));
    };

    const pintar = (ahora = performance.now()) => {
      const fondo = c.camara;
      const mira = c.x + c.adelanto;
      const X = (x) => pinX + (x - mira) * metro;
      const Y = (y) => pinY - (y - fondo) * metro * SENO;
      // El suelo se pega en puntos enteros, para que las losas empalmen.
      const sx = Math.round((pinX - mira * metro) * puntos);
      const sy = Math.round((pinY + fondo * metro * SENO) * puntos);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const pendientes = suelo.pegar(ctx, sx, sy, c.v < 12 ? 0 : c.v < 88 ? 1 : 2, visible);
      // Postes al borde, sin cruzarse con el texto.
      for (let k = Math.floor((mira - pinX / metro) / 9) * 9; X(k) < ancho + metro; k += 9) {
        const lado = eje(k) + VIA / 2 + 0.95;
        if (X(k) < letrero[0] && Y(lado) - metro * 0.75 < letrero[1]) continue;
        ctx.drawImage(hito.dibujo, sx + Math.round(k * metro * puntos) - hito.pie[0], sy - Math.round(lado * metro * SENO * puntos) - hito.pie[1]);
      }
      ctx.setTransform(puntos, 0, 0, puntos, 0, 0);
      // Las huellas que deja por fuera de la vía: empiezan y terminan suaves, y son más oscuras en el centro, como la tierra pisada.
      const salidas = [];
      c.huella.forEach((h, i) => { if (h[2]) { if (i && c.huella[i - 1][2]) salidas[salidas.length - 1].push(h); else salidas.push([h]); } });
      for (const tramo of salidas) {
        const [x0, x1] = [tramo[0][0], tramo[tramo.length - 1][0]];
        if (x1 - x0 < 1) continue;
        const borde = Math.min(0.5, 4 / (x1 - x0));
        const sigue = c.x - x1 < 1.5; // todavía va por fuera: la punta queda debajo del camión
        for (const [grueso, alfa] of [[0.66, 0.17], [0.44, 0.26]]) {
          const tinta = ctx.createLinearGradient(X(x0), 0, X(x1), 0);
          for (const [t, a] of [[0, 0], [borde, alfa], [1 - borde, alfa], [1, sigue ? alfa : 0]]) tinta.addColorStop(t, `rgba(4, 22, 34, ${a})`);
          ctx.strokeStyle = tinta;
          ctx.lineWidth = metro * grueso;
          for (const lado of [-0.95, 0.95]) {
            ctx.beginPath();
            for (const [x, y] of tramo) ctx.lineTo(X(x), Y(y + lado));
            ctx.stroke();
          }
        }
      }

      if (c.polvo.length) polvo ||= [bocanada(), bocanada(), bocanada()];
      const levantar = (cerca) => {
        for (const p of c.polvo) {
          if (p.cerca !== cerca) continue;
          const r = (0.4 + 1.9 * Math.sqrt(p.t)) * metro;
          ctx.save();
          ctx.globalAlpha = 0.42 * (1 - p.t) * Math.min(1, p.t * 7);
          ctx.translate(X(p.x), Y(p.y) - p.t * p.sube * metro);
          ctx.scale(1, 0.72);
          ctx.rotate(p.giro + p.t * 0.7);
          ctx.drawImage(polvo[p.forma], -r, -r, 2 * r, 2 * r);
          ctx.restore();
        }
      };
      levantar(false);
      const vistas = hojaPara(metro * puntos);
      if (vistas) {
        const px = X(c.x);
        const py = Y(senda(c.x) + c.lado);
        ctx.save();
        ctx.translate(px, py);
        dibujarMula(ctx, vistas, c.cabezote, c.remolque, metro, { ...c, fundido: ritmo.holgado === false ? 0.12 : 0.4 });
        ctx.restore();
        // Al frenar prende los stops, y parado deja las estacionarias.
        const brilla = (luz, rumbo, x, y, z, r, alfa) => {
          const [u, v] = ver(rumbo, x, y, z);
          ctx.globalAlpha = alfa;
          ctx.drawImage(luz, px + (u - r) * metro, py + (v - r) * metro, 2 * r * metro, 2 * r * metro);
        };
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        if (c.modo === "para") [rojo, ambar] = [rojo || mancha([255, 40, 30], 1), ambar || mancha([255, 150, 20], 1)];
        if (c.modo === "para" && c.remolque > 0.04) for (const y of [-0.96, 0.96]) brilla(rojo, c.remolque, -11.2, y, 1.08, 0.7, 0.75);
        if (c.modo === "para" && c.v < 12 && ahora % 760 < 420) {
          for (const x of LATERALES) brilla(ambar, c.remolque, x, -1.34, 1.2, 0.36, 0.95);
          brilla(ambar, c.cabezote, 4.4, -1.14, 0.89, 0.55, 1);
          for (const y of [-0.74, 0.74]) brilla(ambar, c.cabezote, 3.3, y, 3.68, 0.4, 0.8);
        }
        ctx.restore();
      }
      levantar(true);
      // Las sombras de las nubes pasan sobre todo, también sobre el camión. En equipos lentos no salen.
      if (nublado > 0.01) {
        nubes ||= nublar();
        const lado = Math.round(70 * metro * puntos);
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = nublado;
        forrar(ctx, nubes, sx + Math.round(ahora * 0.0016 * metro * puntos), sy, lado, Math.round(lado * SENO));
        ctx.restore();
      }
      marcar(reloj.current, c.v);
      return pendientes;
    };

    // Mira si el equipo da abasto, sin contar el primer segundo, que se va en cargar cosas. Una lentitud corta es que
    // está ocupado en algo más: baja la calidad solo si sigue, y si después le sobra tiempo la vuelve a subir, una vez.
    const cuidar = (ms, ahora) => {
      if (ritmo.fijo) return;
      ritmo.desde ||= ahora;
      if (ahora - ritmo.desde < 1200) return;
      const n = ritmo.tiempos.push(ms);
      if (n < 45 && (n < 8 || ahora - ritmo.desde < 1900)) return;
      const medio = ritmo.tiempos.sort((a, b) => a - b)[n >> 1];
      const { calidad, previo } = ritmo;
      Object.assign(ritmo, { tiempos: [], desde: ahora - 1200 });
      if (medio > 29) ritmo.racha = Math.max(0, ritmo.racha) + (medio > 60 ? 3 : medio > 38 ? 2 : 1);
      else ritmo.racha = medio < 20 ? Math.min(0, ritmo.racha) - 1 : 0;
      // Si con las sombras de las nubes ya no alcanza, se quitan.
      if (ritmo.racha > 1 || (ritmo.holgado && medio > 20.5)) ritmo.holgado = false;
      else if (medio < 20 && ritmo.holgado === null) {
        ritmo.holgado = true;
        detallar(metro * puntos);
      }
      // Si bajarla no sirvió, el límite es otro: queda como estaba.
      if (ritmo.racha > 2 && previo && medio > previo[0] * 0.86) Object.assign(ritmo, { calidad: previo[1], fijo: true });
      else if (ritmo.racha > 2 && calidad > 0.4) Object.assign(ritmo, { calidad: Math.max(0.36, calidad * acotar(Math.sqrt(20 / medio), 0.4, 0.75)), previo: [medio, calidad] });
      else if (ritmo.racha < -7 && previo && !ritmo.subio) Object.assign(ritmo, { calidad: previo[1], previo: null, subio: true });
      else return;
      Object.assign(ritmo, { racha: 0, desde: 0 });
      medir();
      pintar(ahora); // al cambiar de tamaño el lienzo queda vacío
    };

    const vivir = (ahora) => {
      cuadro = visible ? requestAnimationFrame(vivir) : 0;
      if (!lienzo.current) return; // acaban de pasar a otra página
      const ms = antes ? ahora - antes : 16;
      antes = ahora;
      entrar();
      // Con pocos cuadros por segundo el tiempo se avanza en varios pasos cortos: el camión no anda en cámara lenta.
      for (let falta = Math.min(0.4, ms / 1000); falta > 0; falta -= 0.03) mover(Math.min(0.03, falta), ahora);
      encuadrar(Math.min(0.4, ms / 1000));
      c.borroso = corrido((c.v / 3.6) * RITMO * (ms / 1000));
      nublado += (Number(ritmo.holgado) - nublado) * Math.min(1, ms / 900);
      pintar(ahora);
      if (completa) cuidar(ms, ahora);
    };

    const traer = () => traerVistas("via").then(() => { completa = true; if (lienzo.current) pintar(); }, () => setTimeout(() => lienzo.current && traer(), 5000));
    const alCambiar = () => {
      // En el celular también avisa cuando se esconde la barra de direcciones, y ahí la sección mide lo mismo.
      if (!metro || (lienzo.current.clientWidth === ancho && lienzo.current.clientHeight === alto && devicePixelRatio === nitidez)) return;
      medir();
      encuadrar(Infinity);
      pintar();
    };
    // Antes de que se vea, el suelo se va adelantando de a una losa por cuadro.
    const ensayar = () => { if (!visible && lienzo.current && pintar()) requestAnimationFrame(ensayar); };
    // Todo se alista desde varias pantallas antes, para que al llegar ya ande, y solo se mueve mientras se ve.
    // En un equipo lento llegan varios avisos juntos: el que vale es el último.
    const seVe = (avisos) => avisos[avisos.length - 1].isIntersecting;
    const alistar = new IntersectionObserver((avisos) => {
      if (!seVe(avisos)) return;
      alistar.disconnect();
      medir();
      encuadrar(Infinity);
      suelo.traer().then(ensayar);
      traer();
    }, { rootMargin: "250% 0px" });
    // Se mueve también en equipos con las animaciones apagadas: aquí manejar es el contenido, y «Pararlo» lo detiene.
    const mirar = new IntersectionObserver((avisos) => {
      visible = seVe(avisos);
      if (visible && !cuadro) { antes = 0; cuadro = requestAnimationFrame(vivir); }
    });
    alistar.observe(seccion.current);
    mirar.observe(seccion.current);
    addEventListener("resize", alCambiar);
    return () => {
      alistar.disconnect();
      mirar.disconnect();
      visible = false;
      cancelAnimationFrame(cuadro);
      removeEventListener("resize", alCambiar);
    };
  }, []);

  const explicar = (motivo) => {
    setPregunta(false);
    avisar("parada", { motivo });
    setTimeout(() => camion.current.modo === "para" && poner("normal"), 2600);
  };

  return (
    <section id="maneje" className={modo === "para" ? "maneje quieto" : "maneje"} ref={seccion}>
      <canvas ref={lienzo} aria-hidden="true" />
      <div className="maneje-texto" ref={texto}>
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
      <div className={pregunta ? "maneje-mandos preguntando" : "maneje-mandos"} ref={mandos}>
        <Velocimetro ref={reloj} />
        {[["acelera", "Acelerar a fondo"], ["afuera", "Sacarlo de la ruta"], ["para", "Pararlo"]].map(([m, t]) => (
          <button key={m} type="button" className="boton blanco" aria-pressed={modo === m} onClick={() => poner(modo === m ? "normal" : m)}>{m === "para" && modo === "para" ? "Arrancar" : t}</button>
        ))}
      </div>
    </section>
  );
}
