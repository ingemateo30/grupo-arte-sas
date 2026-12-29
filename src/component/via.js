import { abrir, COSENO, SENO } from "./mula";

// La vía de «Maneje»: por dónde va, de qué está hecha y cómo se pinta.
export const VIA = 8.2; // metros de ancho
export const CARRIL = -1.75; // va por la derecha, como toca
const TERRENO = "#0a3f5e";
const LADO = 256; // lado de las tejas de textura
const LOSA = 512; // lado de las losas en que se parte el suelo: múltiplo del de las tejas, para que empalmen

// El eje de la vía en metros: dos curvas suaves sumadas, que no se repiten a la vista.
export const eje = (x) => 2.6 * Math.sin(x / 19) + 1.4 * Math.sin(x / 8.3 + 1);
export const acotar = (v, a, b) => Math.max(a, Math.min(b, v));
const azarDe = (k) => Math.abs(Math.sin(k * 127.1) * 43758.5) % 1; // siempre el mismo para el mismo lugar
const lienzoDe = (ancho, alto = ancho) => Object.assign(document.createElement("canvas"), { width: ancho, height: alto });
// Los dibujos que se hacen una sola vez van sin la tarjeta gráfica: para cada mezcla nueva tendría que alistarse, y se traba.
const pincel = (lienzo) => lienzo.getContext("2d", { willReadFrequently: true });

// Remiendos en el asfalto, siempre en el mismo sitio de la vía: desde qué metro, en qué carril, y su largo y medio ancho.
export function remiendo(k) {
  const azar = azarDe(k);
  if (azar < 0.35) return null;
  return [k * 17 + azar * 9, (azar * 7) % 1 > 0.5 ? CARRIL : -CARRIL, 1.4 + azar * 2.6, 0.7 + ((azar * 13) % 1)];
}

// Manchas al azar, de -0.5 a 0.5, con `n` por lado: devuelve la función que da el valor en cada punto de una teja que
// empalma por los cuatro lados.
function manchas(lado, n, curva = (s) => s) {
  const azar = Array.from({ length: n * n }, () => Math.random() - 0.5);
  const en = (p, q) => azar[(q % n) * n + (p % n)];
  return (i) => {
    const u = ((i % lado) / lado) * n;
    const v = (Math.floor(i / lado) / lado) * n;
    const a = Math.floor(u);
    const b = Math.floor(v);
    const s = curva(u - a);
    const t = curva(v - b);
    return (en(a, b) * (1 - s) + en(a + 1, b) * s) * (1 - t) + (en(a, b + 1) * (1 - s) + en(a + 1, b + 1) * s) * t;
  };
}

// Una teja es una lista con el rojo, verde, azul y opacidad de cada punto, los colores ya rebajados por la opacidad para poder
// promediarlos. `opacidad(i)` y `luz(i)` dan los del punto `i`.
function punteada(lado, [r, g, b], opacidad, luz = () => 1) {
  const teja = new Float32Array(4 * lado * lado);
  for (let i = 0, q = 0; q < teja.length; i++, q += 4) {
    const a = opacidad(i);
    const k = luz(i) * a;
    teja[q] = r * k;
    teja[q + 1] = g * k;
    teja[q + 2] = b * k;
    teja[q + 3] = 255 * a;
  }
  return teja;
}

function enLienzo(teja) {
  const lado = Math.sqrt(teja.length / 4);
  const x = pincel(lienzoDe(lado));
  const d = x.createImageData(lado, lado);
  for (let q = 0; q < teja.length; q += 4) {
    const k = 255 / (teja[q + 3] || 1);
    d.data[q] = teja[q] * k;
    d.data[q + 1] = teja[q + 1] * k;
    d.data[q + 2] = teja[q + 2] * k;
    d.data[q + 3] = teja[q + 3];
  }
  x.putImageData(d, 0, 0);
  return x.canvas;
}

// El asfalto: grano fino, manchas y, de vez en cuando, una piedrita clara o un hueco oscuro.
function asfalto() {
  const mancha = manchas(LADO, 3);
  return punteada(LADO, [168, 55, 69], () => 1, (i) => {
    const piedra = Math.random() < 0.035 ? (Math.random() < 0.55 ? 0.3 : -0.28) : 0;
    return 1 + (Math.random() - 0.5) * 0.1 + mancha(i) * 0.13 + piedra;
  });
}

// El grano del terreno: puntos claros y oscuros, casi transparentes.
function grano() {
  let n;
  return punteada(LADO, [28, 144, 214], () => Math.abs((n = (Math.random() - 0.5) * 0.16)), () => Number(n > 0));
}

// Pintura de las rayas: gastada a parches y descascarada.
function pintura() {
  const parches = manchas(LADO, 5);
  const cascaras = manchas(LADO, 64);
  return punteada(LADO, [246, 243, 240], (i) => 0.93 - 0.6 * acotar((parches(i) * 1.3 + cascaras(i) * 0.9 + (Math.random() - 0.5) * 0.3 - 0.27) / 0.3, 0, 1));
}

// La tierra del talud, que le da el sol: tan tenue que los bordes de la franja se pierden en el grano.
function tierra() {
  const mancha = manchas(LADO, 11);
  return punteada(LADO, [158, 200, 220], (i) => acotar(0.03 + mancha(i) * 0.08 + (Math.random() - 0.5) * 0.08, 0, 1));
}

// Gravilla suelta del borde de la vía. El sol le da por la derecha, y cada piedra deja su sombra al otro lado.
function gravilla(piedras) {
  const teja = new Float32Array(4 * LADO * LADO);
  const tapar = (x, y, ancho, alto, color, opacidad) => {
    for (let j = Math.floor(y); j < y + alto; j++) {
      for (let i = Math.floor(x); i < x + ancho; i++) {
        // Lo que tapa de cada punto; lo que se sale por un lado entra por el otro.
        const a = opacidad * (Math.min(i + 1, x + ancho) - Math.max(i, x)) * (Math.min(j + 1, y + alto) - Math.max(j, y));
        const q = 4 * (((j + LADO) % LADO) * LADO + ((i + LADO) % LADO));
        for (let n = 0; n < 4; n++) teja[q + n] += (color[n] - teja[q + n]) * a;
      }
    }
  };
  const sombra = [4, 22, 34, 255];
  for (let k = 0; k < piedras; k++) {
    const [u, v, r] = [Math.random() * LADO, Math.random() * LADO, 0.5 + Math.random() ** 3 * 1.5];
    const luz = 74 + Math.random() * 100;
    tapar(u - r, v - r * 0.7, 2 * r, 1.6 * r, sombra, 0.5);
    tapar(u - r * 0.5, v - r * 0.4, 1.8 * r, 1.4 * r, [luz * 0.84, luz * 0.94, luz, 255], 1);
  }
  return teja;
}

// La misma teja corrida de lado, como sale la vía en una foto en movimiento: cada punto es el promedio de los `cuanto` que le siguen.
function correr(teja, cuanto) {
  const corrida = new Float32Array(teja.length);
  for (let fila = 0; fila < teja.length; fila += 4 * LADO) {
    for (let n = fila; n < fila + 4; n++) {
      let suma = 0;
      for (let k = 0; k < cuanto; k++) suma += teja[n + 4 * k];
      for (let k = 0; k < LADO; k++) {
        corrida[n + 4 * k] = suma / cuanto;
        suma += teja[n + 4 * ((k + cuanto) % LADO)] - teja[n + 4 * k];
      }
    }
  }
  return corrida;
}

/**
 * Cubre el lienzo con copias de una teja, empezando en ese punto. No se rellena con un patrón: si la teja no está en la tarjeta
 * gráfica, Chrome pasa el lienzo entero al procesador, y cada cuadro sale cuatro veces más lento.
 */
export function forrar(ctx, teja, x, y, ancho, alto) {
  const { width, height } = ctx.canvas;
  for (let j = y - Math.ceil(y / alto) * alto; j < height; j += alto) {
    for (let i = x - Math.ceil(x / ancho) * ancho; i < width; i += ancho) ctx.drawImage(teja, i, j, ancho, alto);
  }
}

/** La sombra que dejan las nubes en el suelo: manchas grandes y suaves. */
export function nublar() {
  const curva = (s) => s * s * (3 - 2 * s);
  const grandes = manchas(128, 3, curva);
  const medianas = manchas(128, 7, curva);
  return enLienzo(punteada(128, [3, 14, 24], (i) => 0.157 * curva(acotar((grandes(i) + medianas(i) * 0.4 + 0.02) / 0.26, 0, 1))));
}

/** Una mancha redonda que se desvanece: sirve de resplandor y para armar el polvo. */
export const mancha = (color, centro) => enLienzo(punteada(64, color, (i) => {
  const lejos = Math.hypot((i % 64) - 31.5, Math.floor(i / 64) - 31.5) / 32;
  return centro * Math.max(0, lejos < 0.35 ? 1 - 1.571 * lejos : 0.692 * (1 - lejos));
}));

/** Una bocanada de polvo: varias manchas juntas, para que no se vea como una bola. */
export function bocanada() {
  const x = pincel(lienzoDe(96));
  const una = mancha([176, 194, 203], 0.7);
  x.globalAlpha = 0.4;
  for (let k = 0; k < 18; k++) {
    const a = Math.random() * 2 * Math.PI;
    const lejos = Math.random() * 27;
    const r = 9 + Math.random() * 12;
    x.drawImage(una, 48 + lejos * Math.cos(a) - r, 48 + lejos * Math.sin(a) - r, 2 * r, 2 * r);
  }
  return x.canvas;
}

/** Un poste del borde con su sombra, a `e` puntos por metro. `pie` es dónde queda clavado. */
export function poste(e) {
  const [alto, medio] = [0.95 * COSENO * e, Math.max(1, 0.066 * e)];
  const pie = [Math.ceil(0.83 * e + medio) + 2, Math.ceil(alto + medio) + 2];
  const x = pincel(lienzoDe(pie[0] + Math.ceil(medio) + 2, pie[1] + Math.ceil(medio) + 2));
  const tinta = (colores, hasta = [medio, 0], inicio = [-medio, 0]) => {
    const g = x.createLinearGradient(...inicio, ...hasta);
    colores.forEach((color, i) => g.addColorStop(i / (colores.length - 1), color));
    return g;
  };
  // Un tramo del tubo: por abajo y por arriba se ve curvo.
  const tubo = (abajo, arriba, colores) => {
    x.beginPath();
    x.ellipse(0, -abajo, medio, medio * SENO, 0, 0, Math.PI);
    x.ellipse(0, -arriba, medio, medio * SENO, 0, Math.PI, 0, true);
    x.fillStyle = tinta(colores);
    x.fill();
  };
  x.translate(...pie);
  x.lineCap = "round";
  x.lineWidth = 2 * medio;
  x.strokeStyle = tinta(["rgba(4, 22, 34, .62)", "rgba(4, 22, 34, .2)"], [-0.83 * e, -0.37 * e], [0, 0]);
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(-0.83 * e, -0.37 * e);
  x.stroke();
  tubo(0, alto, ["#66777f", "#c3cdd2", "#f7f9fa", "#dfe5e8"]);
  tubo(0, alto * 0.1, ["#4b5a62", "#8a979d", "#a9b4b9", "#949fa5"]);
  tubo(alto * 0.6, alto * 0.86, ["#5c1a24", "#a3323f", "#cf5562", "#b23b49"]);
  x.beginPath();
  x.ellipse(0, -alto, medio, medio * SENO, 0, 0, 7);
  x.fillStyle = "#eef2f4";
  x.fill();
  return { dibujo: x.canvas, pie };
}

/**
 * El suelo: el terreno y, encima, la vía. No cambia mientras el camión anda, así que se pinta una sola vez, por losas, y en
 * cada cuadro solo se pegan las que se ven: volver a trazarlo todo cada vez es lo que frena a los equipos sin tarjeta gráfica.
 */
export function hacerSuelo() {
  const relleno = document.createElement("canvas");
  let losas = new Map(); // las que se ven
  let otras = new Map(); // las mismas con otro acabado: cuando están todas, toman su lugar juntas y sin que se note
  let [puesto, nuevo] = [0, 0]; // el acabado de las unas y el de las otras
  let fundido = 0;
  const libres = [];
  let telas = null; // cada textura quieta, andando y a toda
  let grava; // el grano del terreno
  let relieve = null;
  let e = 1; // puntos por metro
  let alto = 1;
  let teja = 0;
  let nivel = 0; // 0: la vía lisa, 1: con texturas, 2: también con relieve

  // El terreno, con su relieve, sus curvas de nivel y su grano, se arma una vez en su propio lienzo. Empalma por los cuatro lados.
  const allanar = () => {
    teja = Math.round((alto * relieve.width) / relieve.height);
    const k = Math.min(1, Math.sqrt(5e6 / (teja * alto))); // hasta 5 millones de puntos: 20 MB
    relleno.width = Math.round(teja * k);
    relleno.height = Math.round(alto * k);
    const s = relleno.getContext("2d", { alpha: false });
    s.fillStyle = TERRENO;
    s.fillRect(0, 0, relleno.width, relleno.height);
    s.drawImage(relieve, 0, 0, relleno.width, relleno.height);
    forrar(s, grava, 0, 0, LADO, LADO);
  };

  // El acabado es el nivel por tres, más qué tan corrido se ve el grano.
  const pintar = ({ s, i, j }, acabado) => {
    const X = (x) => x * e - i * LOSA;
    const Y = (y) => -y * e * SENO - j * LOSA;
    const desde = Math.floor((i * LOSA) / e) - 3;
    const hasta = Math.ceil(((i + 1) * LOSA) / e) + 3;
    if (acabado > 5) {
      const [x0, y0] = [[i, teja], [j, alto]].map(([k, n]) => -((((k * LOSA) % n) + n) % n));
      for (let y = y0; y < LOSA; y += alto) for (let x = x0; x < LOSA; x += teja) s.drawImage(relleno, x, y, teja, alto);
    } else {
      s.fillStyle = TERRENO;
      s.fillRect(0, 0, LOSA, LOSA);
    }
    s.lineJoin = "round";
    const pasar = (color, grueso) => {
      s.strokeStyle = color;
      s.lineWidth = grueso;
      s.stroke();
    };
    // `lados` en metros a la izquierda del eje.
    const trazar = (color, metros, lados) => {
      s.beginPath();
      for (const lado of lados) for (let x = desde; x <= hasta; x++) s[x === desde ? "moveTo" : "lineTo"](X(x), Y(eje(x) + lado));
      pasar(color, metros * e * SENO);
    };
    const tela = (nombre) => telas[nombre][acabado % 3];

    if (!acabado) {
      trazar("#a63644", VIA, [0]);
      trazar("rgba(246, 243, 240, .92)", 0.2, [VIA / 2 - 0.32, 0.32 - VIA / 2]);
      return;
    }
    // La vía va sobre un terraplén: el sol le da al talud de este lado y el otro borde deja sombra, igual que el camión.
    for (const metros of [1.8, 1.45, 1.1, 0.75, 0.4]) trazar("rgba(4, 22, 34, .125)", metros, [VIA / 2 + metros / 2]);
    for (const metros of [3, 2.6, 2.2, 1.8, 1.4, 1]) trazar(tela("talud"), metros, [-VIA / 2 - metros / 2]);
    trazar(tela("berma"), 0.75, [VIA / 2 + 0.2, -VIA / 2 - 0.2]);
    trazar(tela("asfalto"), VIA, [0]);
    trazar(tela("suelta"), 1.6, [VIA / 2 + 0.5, -VIA / 2 - 0.5]);
    // Por donde pisan las llantas el asfalto está más oscuro.
    for (const metros of [1.1, 0.8, 0.5]) trazar("rgba(46, 8, 16, .042)", metros, [CARRIL - 0.95, CARRIL + 0.95, -CARRIL - 0.95, -CARRIL + 0.95]);
    for (let k = Math.floor(desde / 17); k * 17 < hasta; k++) {
      const r = remiendo(k);
      if (!r) continue;
      const [x, y, largo, medio] = r;
      s.beginPath();
      for (const [a, b, q] of [[0, -medio, 1], [largo, -medio, 2], [largo, medio, 3], [0, medio, 4]]) {
        const chueco = (azarDe(k * 5 + q) - 0.5) * 0.3; // ninguno queda bien cuadrado
        s.lineTo(X(x + a + chueco), Y(eje(x + a) + y + b + chueco * 0.4));
      }
      s.closePath();
      s.fillStyle = "rgba(46, 8, 16, .15)";
      s.fill();
      pasar("rgba(46, 8, 16, .13)", e * 0.11);
    }
    // Grietas selladas con brea.
    s.beginPath();
    for (let k = Math.floor(desde / 11); k * 11 < hasta; k++) {
      const azar = azarDe(k + 0.5);
      if (azar < 0.3) continue;
      const y = (azarDe(k + 0.7) - 0.5) * (VIA - 2);
      let previo;
      for (let q = 0; q < 16; q++) {
        const x = k * 11 + q * (0.14 + azar * 0.22);
        const punto = [X(x), Y(eje(x) + y + (azarDe(k * 17 + q) - 0.5) * 0.34 + q * (azar - 0.65) * 0.22)];
        if (previo) s.quadraticCurveTo(...previo, (previo[0] + punto[0]) / 2, (previo[1] + punto[1]) / 2);
        else s.moveTo(...punto);
        previo = punto;
      }
    }
    pasar("rgba(46, 8, 16, .34)", Math.max(1, e * 0.055));
    trazar(tela("rayas"), 0.2, [VIA / 2 - 0.32, 0.32 - VIA / 2]);
    s.beginPath();
    for (let k = Math.floor(desde / 5.4) * 5.4; k < hasta; k += 5.4) {
      s.moveTo(X(k), Y(eje(k)));
      for (let q = 0.65; q <= 2.6; q += 0.65) s.lineTo(X(k + q), Y(eje(k + q)));
    }
    pasar(tela("rayas"), Math.max(1.5, e * 0.2 * SENO));
  };

  const soltar = (grupo, sobra = () => true) => {
    for (const [clave, l] of grupo) if (sobra(l)) { grupo.delete(clave); libres.push(l.s); }
    // Se guardan pocas; a las demás se les quita la memoria de una vez, que el celular se demora en recogerla.
    for (const s of libres.splice(6)) s.canvas.width = 0;
  };

  return {
    /** Nuevos puntos por metro y nuevo alto del lienzo. */
    medir(puntosPorMetro, puntosDeAlto) {
      [e, alto] = [puntosPorMetro, puntosDeAlto];
      soltar(losas);
      soltar(otras);
      fundido = 0;
      if (nivel > 1) allanar();
    },
    /** Hace las texturas, de a un paso para no trabar la página, y trae el relieve. Donde no abra WebP, quedan solo las curvas de nivel. */
    async traer() {
      const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
      const llega = abrir("/relieve.webp").catch(() => abrir("/curvas.svg")).catch(() => null);
      const s = relleno.getContext("2d", { alpha: false });
      const nuevas = {};
      for (const [nombre, hacer] of Object.entries({ asfalto, rayas: pintura, talud: tierra, berma: () => gravilla(16000), suelta: () => gravilla(2600) })) {
        await pausa(0);
        const t = hacer();
        nuevas[nombre] = [];
        for (const cuanto of [0, 9, 24]) {
          await pausa(0);
          nuevas[nombre].push(s.createPattern(enLienzo(cuanto ? correr(t, cuanto) : t), "repeat"));
        }
      }
      grava = enLienzo(grano());
      // Si el relieve ya casi llega, las losas se pintan una vez y no dos.
      await Promise.race([llega, pausa(400)]);
      telas = nuevas;
      nivel = 1;
      relieve = await llega;
      if (!relieve) return;
      allanar();
      nivel = 2;
    },
    /**
     * Pega las losas que se ven. `sx` y `sy` son el punto de la pantalla donde cae el origen de la vía, y `rapido` qué tan corrido
     * se ve el grano: 0, 1 o 2. En cada cuadro alista una sola y, si alguien está mirando, también las que falten a la vista.
     * Devuelve cuántas quedan pendientes.
     */
    pegar(ctx, sx, sy, rapido, miran) {
      const { width, height } = ctx.canvas;
      const losaEn = (punto) => Math.floor(punto / LOSA);
      const orilla = 128; // las que ya casi entran se van alistando
      const [i0, i1, j0, j1] = [losaEn(-orilla - sx), losaEn(width + orilla - sx), losaEn(-orilla - sy), losaEn(height + orilla - sy)];
      const celdas = [];
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const [x, y] = [i * LOSA + sx, j * LOSA + sy];
          celdas.push({ i, j, x, y, clave: `${i} ${j}`, seVe: x > -LOSA && x < width && y > -LOSA && y < height });
        }
      }
      for (const grupo of [losas, otras]) soltar(grupo, (l) => l.i < i0 || l.i > i1 || l.j < j0 || l.j > j1);
      const meta = nivel && nivel * 3 + rapido;
      if (meta !== nuevo && !fundido) {
        soltar(otras);
        nuevo = meta;
      }
      if (!losas.size) puesto = nuevo;

      let cupo = 1;
      const alistar = (grupo, acabado, urge) => celdas.filter(({ i, j, clave, seVe }) => {
        if (grupo.has(clave)) return false;
        if (cupo-- <= 0 && !(urge && seVe)) return true;
        const l = { i, j, s: libres.pop() || lienzoDe(LOSA).getContext("2d", { alpha: false }) };
        pintar(l, acabado);
        grupo.set(clave, l);
        return false;
      }).length;
      const pegarlas = (grupo) => {
        for (const { x, y, clave, seVe } of celdas) if (seVe && grupo.has(clave)) ctx.drawImage(grupo.get(clave).s.canvas, x, y);
      };

      let pendientes = alistar(losas, puesto, miran);
      // Tapar todo de una vez le ahorra al navegador guardar el cuadro anterior.
      ctx.fillStyle = TERRENO;
      ctx.fillRect(0, 0, width, height);
      pegarlas(losas);
      if (nuevo !== puesto) {
        const faltan = alistar(otras, nuevo, false);
        if (!faltan) fundido += miran ? 0.12 : 1;
        if (fundido) {
          ctx.globalAlpha = Math.min(1, fundido);
          pegarlas(otras);
          ctx.globalAlpha = 1;
        }
        if (fundido >= 1) {
          soltar(losas);
          [losas, otras, puesto, fundido] = [otras, losas, nuevo, 0];
        }
        pendientes += faltan;
      }
      return pendientes;
    },
  };
}
