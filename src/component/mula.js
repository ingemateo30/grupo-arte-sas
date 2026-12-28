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

function capa(ctx, hoja, nombre, rumbo, metro, esSombra) {
  const lista = vistas.capas[nombre];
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
    ctx.drawImage(hoja, x, y, w, h, -ax * z, -ay * z, w * z, h * z);
    ctx.restore();
  }
}

/** Dibuja la mula con el pin en el origen. Rumbos en radianes: 0 a la derecha, positivo hacia arriba. */
export function dibujarMula(ctx, hoja, cabezote, remolque, metro) {
  capa(ctx, hoja, "sombraRemolque", remolque, metro, true);
  capa(ctx, hoja, "sombraCabezote", cabezote, metro, true);
  // Las sombras se suman en negro y luego se aclaran juntas: así no se notan ni el cruce ni el cambio de vista.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = "rgba(0, 0, 0, .72)";
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
  // Primero lo que queda más lejos de quien mira.
  for (const c of cabezote >= 0 ? ["cabina", "chasis", "remolque"] : ["chasis", "remolque", "cabina"])
    capa(ctx, hoja, c, c === "remolque" ? remolque : cabezote, metro);
}
