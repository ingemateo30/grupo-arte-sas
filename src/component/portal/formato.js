// Fechas, distancias y frases. Todo en hora de Colombia, sin importar dónde esté el equipo. `t` va en segundos.
const formato = (o) => new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", ...o });
const H = formato({ hour: "numeric", minute: "2-digit", hour12: true });
const D = formato({ day: "numeric", month: "short" });
const ISO = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" });
const N = new Intl.NumberFormat("es-CO");

export const ahora = () => Math.floor(Date.now() / 1000);
export const hora = (t) => H.format(t * 1000).replace(/\s/g, "\u00a0");
export const diaISO = (t) => ISO.format(t * 1000);
export const miles = (n) => N.format(n);

/** «hoy, 3:40 p. m.», «mañana, …», «ayer, …» o «29 dic, …». */
export function cuando(t) {
  const dias = Math.round((Date.parse(diaISO(t)) - Date.parse(diaISO(ahora()))) / 86400000);
  const dia = { "-1": "ayer", 0: "hoy", 1: "mañana" }[dias] || D.format(t * 1000).replace(/ de /g, " ");
  return `${dia}, ${hora(t)}`;
}
/** Cierra la frase, sin repetir el punto de «a. m.». */
export const punto = (s) => (s.endsWith(".") ? s : `${s}.`);
/** Una fecha sin hora, como viene de la base: «15 mar 2027». */
export const fecha = (iso) => formato({ day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(Date.parse(iso)).replace(/ de /g, " ");
export const vencida = (iso) => !!iso && iso < diaISO(ahora());

export const duracion = (min) => {
  const m = Math.max(1, Math.round(min));
  if (m < 60) return `${m} min`;
  return m < 1440 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}` : `${Math.floor(m / 1440)} d ${Math.floor((m % 1440) / 60)} h`;
};
export const enKm = (m) => (m < 1000 ? `${Math.round(m / 50) * 50} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);
export const ciudad = (nombre) => nombre.split(",")[0];
export const placa = (p) => p.replace(/^([A-Z]{3})(\d{3})$/, "$1\u00a0$2");
export const llano = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const celular = (t) => `57${String(t).replace(/\D/g, "").replace(/^57(?=\d{10}$)/, "")}`;
export const enlaceTel = (t) => `tel:+${celular(t)}`;
export const enlaceChat = (t, texto = "") => `https://wa.me/${celular(t)}${texto && `?text=${encodeURIComponent(texto)}`}`;

/** Cómo va un viaje, en dos frases y una clase para pintarlo. */
export function comoVa(v) {
  const { posicion: p, parada, avance: a } = v;
  const frase = (...partes) => partes.filter(Boolean).reduce((a, b) => (a ? `${punto(a)} ${b}` : b), "");
  const camino = v.ruta_km ? `${miles(v.ruta_km)} km, unas ${duracion(v.ruta_min)}` : "Sin ruta trazada";
  if (v.estado === "programado") return { clase: "espera", titulo: v.salida ? `Sale ${cuando(v.salida)}` : "Listo para salir", detalle: camino };
  if (v.estado === "cancelado") return { clase: "fin", titulo: "Cancelado", detalle: cuando(v.terminado) };
  if (v.estado === "entregado") return { clase: "fin", titulo: "Entregado", detalle: frase(cuando(v.terminado), v.iniciado && `Tardó ${duracion((v.terminado - v.iniciado) / 60)}`) };
  if (parada) return { clase: "parado", titulo: parada.motivo ? `Paró: ${parada.motivo.toLowerCase()}` : "Se detuvo", detalle: `Hace ${duracion((ahora() - parada.t) / 60)}${parada.lugar ? `, ${parada.lugar}` : ""}` };
  if (!p) return { clase: "sin", titulo: "En camino", detalle: v.vehiculo.con_gps ? "Esperando la primera señal del GPS" : "Este camión no tiene GPS conectado" };
  if (p.estado === "sin_senal") return { clase: "sin", titulo: "Sin señal", detalle: frase(`Desde ${cuando(p.t)}`, p.lugar && `Iba ${p.lugar}`) };
  const falta = a && `Faltan ${miles(a.faltan_km)} km`;
  if (v.desviado) return { clase: "desviado", titulo: "Fuera de la ruta", detalle: frase(p.lugar && `Va ${p.lugar}`, `${p.vel} km/h`) };
  if (p.vel > v.limite_kmh) return { clase: "veloz", titulo: `${p.vel} km/h`, detalle: frase(`Su límite es ${v.limite_kmh}`, p.lugar && `Va ${p.lugar}`) };
  return { clase: p.vel ? "anda" : "quieto", titulo: p.vel ? `${p.vel} km/h` : "Quieto", detalle: frase(p.lugar && `Va ${p.lugar}`, falta && `${falta}${p.vel ? `, llega ${cuando(ahora() + a.faltan_min * 60)}` : ""}`) };
}
