import hojaVia from "@/data/mula-via.webp";
import vistasVia from "@/data/vistas-mula.json";
import hojaCerca from "@/data/mula-cerca.webp";
import vistasCerca from "@/data/vistas-cerca.json";
import hojaLigera from "@/data/mula-ligera.webp";
import hojaRespaldo from "@/data/mula-respaldo.png";

// La mula se arma con vistas de un modelo 3D: una cada 5° de rumbo, tomadas desde 42° de altura.
// Cabina, chasis y remolque van aparte para que se articule en las curvas.
const RAD = Math.PI / 180;
export const SENO = Math.sin(42 * RAD);
export const COSENO = Math.cos(42 * RAD);

// Medidas en metros desde el pin que une el cabezote con el remolque: x adelante, y a la izquierda, z arriba.
export const EJE_DELANTERO = 3;
export const EJES_REMOLQUE = 8.73;
export const CENTRO = 3.2;
export const LARGO = 16;
export const LIENZO = { ancho: 21.2, alto: 18.6, x: 15.9, y: 10.9 };
export const RADIO = 0.521; // de las llantas

// Caras de cada parte: el costado, el filo donde empieza el techo y las dos puntas.
const CARAS = {
  remolque: { lado: -1.3, filo: 3.9, atras: -11.2, frente: 1.3 },
  cabina: { lado: -1.25, filo: 3.4, atras: 1.95, frente: 4.35 },
  chasis: { lado: -1.2 },
};
// Llantas del costado que se ve: dónde va cada eje, y si el rin es hundido (doble) o salido (la de adelante).
const LLANTAS = {
  remolque: [[-10], [-8.73], [-7.46]],
  chasis: [[0.325], [-1.025]],
  cabina: [[3, true]],
};

// Hojas con las mismas vistas del camión, y el ancho en que están medidas. La ligera se abre cinco veces más rápido: con ella
// aparece de una vez, y después llega la completa. La de cerca trae más detalle, solo con los rumbos que usa «Maneje», para
// pantallas grandes. La de respaldo es PNG: Safari de antes no conoce WebP y a algunos televisores no les alcanza la memoria.
const HOJAS = {
  ligera: [hojaLigera, vistasVia, hojaVia.width],
  via: [hojaVia, vistasVia, hojaVia.width],
  cerca: [hojaCerca, vistasCerca, hojaCerca.width],
  respaldo: [hojaRespaldo, vistasVia, hojaVia.width],
};
const pedidas = {};
const listas = {};

/** Descarga una imagen y la abre sin trabar la página. */
export async function abrir(src) {
  try {
    return await createImageBitmap(await (await fetch(src)).blob());
  } catch {
    const imagen = new window.Image();
    imagen.src = src;
    await imagen.decode();
    return imagen;
  }
}

// Cada vista queda con sus medidas en metros. Si se corta, queda además en su propia imagen: así a la tarjeta gráfica solo
// suben las que se usan, y no toda la hoja de una vez, que traba un momento. Se cortan por tandas, por lo mismo.
async function repartir(imagen, vistas, escala, cortar) {
  const capas = {};
  let van = 0;
  for (const [nombre, lista] of Object.entries(vistas.capas)) {
    capas[nombre] = [];
    for (const [x, y, w, h, ax, ay, px] of lista) {
      if (cortar && van++ % 6 === 0) await new Promise((r) => setTimeout(r));
      const [x0, y0] = cortar ? [Math.floor(x * escala), Math.floor(y * escala)] : [0, 0];
      capas[nombre].push({
        imagen: cortar ? await createImageBitmap(imagen, x0, y0, Math.ceil((x + w) * escala) - x0, Math.ceil((y + h) * escala) - y0) : imagen,
        recorte: [x * escala - x0, y * escala - y0, w * escala, h * escala],
        metros: [-ax / px, -ay / px, w / px, h / px],
      });
    }
  }
  return { capas, desde: vistas.desde, paso: vistas.paso, detalle: vistas.detalle * escala };
}

async function preparar(nombre) {
  const [hoja, vistas, ancho] = HOJAS[nombre];
  const imagen = await abrir(hoja.src);
  const escala = imagen.width / ancho;
  if (imagen.close && nombre !== "ligera") {
    try {
      const lista = await repartir(imagen, vistas, escala, true);
      imagen.close();
      return lista;
    } catch { /* se usa la hoja entera */ }
  }
  return repartir(imagen, vistas, escala, false);
}

/** Trae una hoja; se descarga y se abre una sola vez. Las grandes esperan a la ligera: si se abren a la vez, en un equipo lento el camión se demora en aparecer. */
export function traerVistas(nombre) {
  pedidas[nombre] ||= (nombre === "ligera" ? Promise.resolve() : traerVistas("ligera").catch(() => {}))
    .then(() => preparar(nombre))
    .catch((e) => { if (nombre === "via") return preparar("respaldo"); throw e; })
    .then((lista) => { listas[nombre] = lista; }, (e) => { delete pedidas[nombre]; throw e; });
  return pedidas[nombre];
}

/** Para pantallas grandes, en equipos que dan abasto. */
export const detallar = (puntosPorMetro) => { if (puntosPorMetro > vistasVia.detalle) traerVistas("cerca").catch(() => {}); };

/** Entre las hojas que ya llegaron, la que mejor le queda a ese tamaño. Mientras llegan las otras, sirve cualquiera. */
export function hojaPara(puntosPorMetro) {
  const hay = ["ligera", "via", "cerca"].filter((n) => listas[n]);
  return listas[hay.find((n) => listas[n].detalle * 1.1 >= puntosPorMetro) || hay[hay.length - 1]];
}

/** Punto del camión (en metros) en la pantalla, también en metros, visto con ese rumbo. */
export const ver = (rumbo, x, y, z) => [
  x * Math.cos(rumbo) - y * Math.sin(rumbo),
  -(x * Math.sin(rumbo) + y * Math.cos(rumbo)) * SENO - z * COSENO,
];

// Cómo se corre una cara al pasar del rumbo `b` de la vista al rumbo exacto `r`. Cada cara plana tiene su propia cuenta:
// con una sola para todo el camión, el costado y el techo se verían dobles entre una vista y la siguiente.
const alLado = (b, r, y) => {
  const c = Math.cos(b);
  return [Math.cos(r) / c, (SENO * (Math.sin(b) - Math.sin(r))) / c, 0, 1, (y * Math.sin(b - r)) / c, (SENO * y * (1 - Math.cos(b - r))) / c];
};
const alTecho = (b, r, z) => {
  const s = Math.sin(b - r);
  const c = Math.cos(b - r);
  return [c, SENO * s, -s / SENO, c, (-z * COSENO * s) / SENO, z * COSENO * (c - 1)];
};
const aLaPunta = (b, r, x) => {
  const s = Math.sin(b);
  return [Math.sin(r) / s, (SENO * (Math.cos(r) - Math.cos(b))) / s, 0, 1, (x * Math.sin(b - r)) / s, (SENO * x * (1 - Math.cos(b - r))) / s];
};

// Si la carga se recuesta en una curva, cada punto se corre de lado según su altura; `p` y `q` dan la altura de los puntos de la cara.
const recostar = (m, r, ladeo, p, q) => {
  const dx = (-ladeo * Math.sin(r)) / COSENO;
  const dy = (-ladeo * SENO * Math.cos(r)) / COSENO;
  return [m[0] + dx * p, m[1] + dy * p, m[2] + dx, m[3] + dy, m[4] + dx * q, m[5] + dy * q];
};

/** Qué tan borrosos se ven los huecos del rin si en un cuadro el camión avanza esos metros: compara el giro con lo que hay de un hueco al otro. */
export const corrido = (metros) => Math.min(1, Math.max(0, (metros / RADIO / (Math.PI / 5) - 0.22) / 0.34));

const suave = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

// En qué punto de la lista de vistas cae un rumbo: 3.4 es entre la tercera y la cuarta, más cerca de la tercera.
const lugar = (hoja, lista, rumbo) => Math.min(lista.length - 1.001, Math.max(0, (rumbo / RAD - hoja.desde) / hoja.paso));

function capa(ctx, hoja, nombre, rumbo, metro, cabeceo = 0, ladeo = 0, fundido = 0.4) {
  const lista = hoja.capas[nombre];
  const f = lugar(hoja, lista, rumbo);
  const i = Math.floor(f);
  // Casi siempre se dibuja una sola vista; a la siguiente se pasa en el tramo del medio.
  const t = suave((f - i - 0.5) / fundido + 0.5);
  const cara = CARAS[nombre];
  for (const [k, alfa] of [[i, 1 - t], [i + 1, t]]) {
    if (alfa <= 0) continue;
    const debajo = k === i || t >= 1; // la segunda vista aparece encima de la primera
    const { imagen, recorte: [x, y, w, h], metros } = lista[k];
    const [izquierda, arriba, ancho, alto] = metros.map((m) => m * metro);
    const base = (hoja.desde + k * hoja.paso) * RAD;
    const pegar = (m, recorte) => {
      ctx.save();
      if (recorte) {
        ctx.beginPath();
        for (const [a, b, c] of recorte) { const [u, v] = ver(rumbo, a, b - ladeo * c, c); ctx.lineTo(u * metro, v * metro); }
        ctx.clip();
      }
      ctx.transform(m[0], m[1], m[2], m[3], m[4] * metro, m[5] * metro);
      ctx.drawImage(imagen, x, y, w, h, izquierda, arriba, ancho, alto);
      ctx.restore();
    };
    ctx.save();
    if (!cara) {
      ctx.globalAlpha = alfa;
      ctx.globalCompositeOperation = "lighter";
      pegar(alTecho(base, rumbo, 0));
    } else {
      ctx.globalAlpha = debajo ? 1 : alfa;
      if (cabeceo) {
        const [px0, py0] = ver(rumbo, EJE_DELANTERO, cara.lado, RADIO);
        const c = Math.cos(rumbo);
        const s = -Math.sin(rumbo) * SENO;
        // Se inclina sobre el eje delantero, dentro del plano del costado.
        ctx.translate(px0 * metro, py0 * metro);
        ctx.transform(1 + (cabeceo * s) / COSENO, (cabeceo * (s * s + COSENO * COSENO)) / (c * COSENO), (-cabeceo * c) / COSENO, 1 - (cabeceo * s) / COSENO, 0, 0);
        ctx.translate(-px0 * metro, -py0 * metro);
      }
      const { lado, filo, atras, frente } = cara;
      if (filo === undefined) pegar(alLado(base, rumbo, lado));
      else {
        const punta = Math.abs(base) < 3 * RAD || Math.abs(rumbo) < 1.5 * RAD ? 0 : rumbo > 0 ? atras : frente;
        const a = punta === atras ? atras : -14;
        const b = punta === frente ? frente : 7;
        // En la de abajo cada cara sigue un poco por detrás de la que la tapa, para que no quede una costura.
        const solapa = debajo ? 0.15 : 0;
        const baja = filo - solapa;
        const techo = [[a, lado, baja], [b, lado, baja], ...(punta === frente ? [[b, 3, baja]] : []), [b, 3, 14], [a, 3, 14], ...(punta === atras ? [[a, 3, baja]] : [])];
        const adentro = punta + (punta === atras ? solapa : -solapa);
        const encima = alTecho(base, rumbo, filo);
        encima[4] += ladeo * filo * Math.sin(rumbo);
        encima[5] += ladeo * filo * SENO * Math.cos(rumbo);
        const [s, c] = [Math.sin(base), Math.cos(base)];
        pegar(encima, techo);
        if (punta) pegar(recostar(aLaPunta(base, rumbo, punta), rumbo, ladeo, (-SENO * c) / s, (SENO * punta) / s), [[adentro, lado, filo], [punta, 3, filo], [punta, 3, -9], [adentro, lado, -9]]);
        pegar(recostar(alLado(base, rumbo, lado), rumbo, ladeo, (SENO * s) / c, (SENO * lado) / c), [[a, lado, filo], [b, lado, filo], [b, lado, -9], [a, lado, -9]]);
      }
    }
    ctx.restore();
  }
}

// Los huecos del rin van aparte y giran; cuando la llanta va muy rápido se vuelven un anillo, como en una foto.
function rines(ctx, nombre, rumbo, metro, rueda, borroso) {
  const [ux, uy] = ver(rumbo, 1, 0, 0);
  const vy = -COSENO;
  for (const [x, salido] of LLANTAS[nombre]) {
    const boca = ver(rumbo, x, salido ? -1.2 : -1.267, RADIO);
    const fondo = ver(rumbo, x, salido ? -1.2 : -1.108, RADIO);
    ctx.save();
    ctx.transform(ux * metro, uy * metro, 0, vy * metro, boca[0] * metro, boca[1] * metro);
    ctx.beginPath();
    ctx.arc(0, 0, 0.275, 0, 7);
    ctx.clip();
    // El disco hundido se ve corrido por dentro de la boca del rin.
    const dx = (fondo[0] - boca[0]) / (ux || 1e-3);
    ctx.translate(dx, (fondo[1] - boca[1] - dx * uy) / vy);
    if (borroso < 1) {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -rueda + (k * Math.PI) / 5;
        const cx = 0.221 * Math.cos(a);
        const cy = 0.221 * Math.sin(a);
        ctx.moveTo(cx + 0.034, cy);
        ctx.arc(cx, cy, 0.034, 0, 7);
      }
      ctx.fillStyle = `rgba(8, 9, 10, ${0.88 * (1 - borroso)})`;
      ctx.fill();
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const a = -rueda + ((k + 0.5) * Math.PI) / 5;
        const cx = 0.155 * Math.cos(a);
        const cy = 0.155 * Math.sin(a);
        ctx.moveTo(cx + 0.017, cy);
        ctx.arc(cx, cy, 0.017, 0, 7);
      }
      ctx.fillStyle = `rgba(30, 32, 35, ${0.7 * (1 - borroso)})`;
      ctx.fill();
    }
    if (borroso > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, 0.221, 0, 7);
      ctx.lineWidth = 0.068;
      ctx.strokeStyle = `rgba(8, 9, 10, ${0.3 * borroso})`;
      ctx.stroke();
    }
    ctx.restore();
  }
}

// Las sombras se suman en negro, en su propio lienzo, y se pegan aclaradas de una vez: así no se notan ni el cruce ni el
// cambio de vista. Como son suaves, ese lienzo tiene menos puntos: es lo que más le ahorra trabajo a un equipo lento.
let sombras;
function sombrear(ctx, hoja, cabezote, remolque, metro) {
  sombras ||= document.createElement("canvas").getContext("2d");
  const { recorte, metros } = hoja.capas.sombraRemolque[0];
  const m = (1.3 * recorte[2]) / metros[2]; // puntos por metro
  const [ancho, alto] = [Math.ceil(LIENZO.ancho * m), Math.ceil(LIENZO.alto * m)];
  if (sombras.canvas.width !== ancho) Object.assign(sombras.canvas, { width: ancho, height: alto });
  sombras.setTransform(1, 0, 0, 1, 0, 0);
  sombras.clearRect(0, 0, ancho, alto);
  sombras.translate(LIENZO.x * m, LIENZO.y * m);
  // Solo se pega el recuadro que ocupan, en metros desde el pin.
  const r = [0, 0, 0, 0];
  for (const [nombre, rumbo] of [["sombraRemolque", remolque], ["sombraCabezote", cabezote]]) {
    const lista = hoja.capas[nombre];
    const i = Math.floor(lugar(hoja, lista, rumbo));
    for (const { metros: [x, y, w, h] } of [lista[i], lista[i + 1]]) {
      r[0] = Math.min(r[0], x - 0.5);
      r[1] = Math.min(r[1], y - 0.5);
      r[2] = Math.max(r[2], x + w + 0.5);
      r[3] = Math.max(r[3], y + h + 0.5);
    }
    capa(sombras, hoja, nombre, rumbo, m);
  }
  ctx.save();
  ctx.globalAlpha = 0.72;
  ctx.drawImage(sombras.canvas, (r[0] + LIENZO.x) * m, (r[1] + LIENZO.y) * m, (r[2] - r[0]) * m, (r[3] - r[1]) * m, r[0] * metro, r[1] * metro, (r[2] - r[0]) * metro, (r[3] - r[1]) * metro);
  ctx.restore();
}

/**
 * Dibuja la mula con el pin en el origen. Rumbos en radianes: 0 a la derecha, positivo hacia arriba.
 * `rueda` es cuánto han girado las llantas, `borroso` qué tan rápido se ven pasar (0 a 1), `cabeceo` cuánto se clava la cabina,
 * `ladeo` cuánto se recuesta la carga hacia la derecha y `fundido` qué tan largo es el paso de una vista a la siguiente.
 */
export function dibujarMula(ctx, hoja, cabezote, remolque, metro, { rueda = 0, borroso = 0, cabeceo = 0, ladeo = 0, fundido } = {}) {
  sombrear(ctx, hoja, cabezote, remolque, metro);
  // Primero lo que queda más lejos de quien mira.
  for (const c of cabezote >= 0 ? ["cabina", "chasis", "remolque"] : ["chasis", "remolque", "cabina"]) {
    const rumbo = c === "remolque" ? remolque : cabezote;
    capa(ctx, hoja, c, rumbo, metro, c === "cabina" ? cabeceo : 0, c === "cabina" ? ladeo * 0.6 : ladeo, fundido);
    rines(ctx, c, rumbo, metro, rueda, borroso);
  }
}
