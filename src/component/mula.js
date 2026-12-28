import hoja from "@/data/mula-via.webp";
import vistas from "@/data/vistas-mula.json";

// La mula del recorrido se arma con vistas de un modelo 3D: una cada 5° de rumbo, tomadas desde
// 50° de altura. Cabina, chasis y remolque van aparte para que se articule en las curvas.
const RAD = Math.PI / 180;
export const SENO = Math.sin(50 * RAD);

// Medidas en metros desde el pin que une el cabezote con el remolque.
export const EJE_DELANTERO = 3;
export const EJES_REMOLQUE = 8.73;
export const CENTRO = 3.2;
export const LARGO = 16;
export const LIENZO = { ancho: 19.8, alto: 21.8, x: 12, y: 11.9 };

const DETALLE = 48; // puntos por metro que trae la hoja de vistas
const MENORES = [18, 24, 30, 38];
const listas = {};
let archivo = null;

async function preparar(detalle) {
  if (!window.createImageBitmap) {
    const imagen = new window.Image();
    imagen.src = hoja.src;
    await imagen.decode();
    return imagen;
  }
  archivo ||= fetch(hoja.src, { priority: "low" }).then((r) => r.blob());
  const blob = await archivo;
  const parte = detalle / DETALLE;
  const medida = { resizeWidth: Math.round(hoja.width * parte), resizeHeight: Math.round(hoja.height * parte), resizeQuality: "high" };
  // Algunos navegadores de antes no saben achicar: usan la hoja completa.
  return parte < 1 ? createImageBitmap(blob, medida).catch(() => createImageBitmap(blob)) : createImageBitmap(blob);
}

/**
 * Trae la hoja de vistas decodificada y achicada a los puntos por metro que se van a dibujar, sin trabar el desplazamiento.
 * Achicarla en cada cuadro es lo que frena a los equipos sin tarjeta gráfica. El archivo se descarga una sola vez.
 */
export function traerVistas(puntosPorMetro) {
  const detalle = MENORES.find((d) => d >= puntosPorMetro) || DETALLE;
  listas[detalle] ||= preparar(detalle).catch((e) => { archivo = listas[detalle] = null; throw e; });
  return listas[detalle];
}

function capa(ctx, imagen, nombre, rumbo, metro, esSombra) {
  const lista = vistas.capas[nombre];
  const ex = imagen.width / hoja.width;
  const ey = imagen.height / hoja.height;
  const f = Math.min(lista.length - 1.001, Math.max(0, (rumbo / RAD - vistas.desde) / vistas.paso));
  const i = Math.floor(f);
  const t = f - i;
  // Entre dos vistas vecinas pasa de una a otra sin saltos.
  const fuerza = esSombra ? 1 : 2;
  for (const [k, alfa] of [[i, fuerza * (1 - t)], [i + 1, fuerza * t]]) {
    if (alfa <= 0) continue;
    const [x, y, w, h, ax, ay, px] = lista[k];
    const base = (vistas.desde + k * vistas.paso) * RAD;
    const z = metro / px;
    ctx.save();
    ctx.globalAlpha = Math.min(1, alfa);
    if (esSombra) ctx.globalCompositeOperation = "lighter";
    // Acomoda la vista al rumbo exacto y deja derechas las verticales.
    ctx.transform(Math.cos(rumbo) / Math.cos(base), (SENO * (Math.sin(base) - Math.sin(rumbo))) / Math.cos(base), 0, 1, 0, 0);
    ctx.drawImage(imagen, x * ex, y * ey, w * ex, h * ey, -ax * z, -ay * z, w * z, h * z);
    ctx.restore();
  }
}

/** Dibuja la mula con el pin en el origen. Rumbos en radianes: 0 a la derecha, positivo hacia arriba. */
export function dibujarMula(ctx, imagen, cabezote, remolque, metro) {
  capa(ctx, imagen, "sombraRemolque", remolque, metro, true);
  capa(ctx, imagen, "sombraCabezote", cabezote, metro, true);
  // Las sombras se suman en negro y luego se aclaran juntas: así no se notan ni el cruce ni el cambio de vista.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "rgba(0, 0, 0, .72)";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  // Primero lo que queda más lejos de quien mira.
  for (const c of cabezote >= 0 ? ["cabina", "chasis", "remolque"] : ["chasis", "remolque", "cabina"])
    capa(ctx, imagen, c, c === "remolque" ? remolque : cabezote, metro);
}
