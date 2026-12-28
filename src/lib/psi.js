import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

// La página no guarda nada: personas, viajes y posiciones de los camiones viven en el sistema de PSI. Solo este servidor
// habla con él, con su propia llave; el navegador nunca ve ni la llave ni la sesión.
//   PSI_API_URL    https://…/api/v1/grupo-arte
//   PSI_API_CLAVE  la misma GRUPO_ARTE_WEB_KEY del sistema de PSI
const BASE = (process.env.PSI_API_URL || "").replace(/\/+$/, "");
const CLAVE = process.env.PSI_API_CLAVE || "";

export const encendido = Boolean(BASE && CLAVE);
export const GALLETA = "ga_sesion";
const CASA = { oficina: "/oficina", empresa: "/empresa", conductor: "/conductor" };

/** La IP de quien está mirando la página: Vercel la pone y no se puede inventar desde afuera. */
const ipDe = (h) => h.get("x-real-ip") || (h.get("x-forwarded-for") || "").split(",")[0].trim();

export function pedirPsi(ruta, { metodo = "GET", llave, cabeceras, tipo, cuerpo } = {}) {
  const h = { "X-Grupo-Arte-Key": CLAVE, "X-Grupo-Arte-IP": ipDe(cabeceras) };
  if (llave) h.Authorization = `Bearer ${llave}`;
  if (tipo) h["Content-Type"] = tipo;
  return fetch(`${BASE}/${ruta}`, { method: metodo, headers: h, body: cuerpo, cache: "no-store", signal: AbortSignal.timeout(28000) });
}

/** Quién tiene la sesión abierta, o null. */
const quien = cache(async () => {
  const llave = (await cookies()).get(GALLETA)?.value;
  if (!encendido || !llave) return null;
  const r = await pedirPsi("yo", { llave, cabeceras: await headers() });
  if (r.status === 401) return null;
  if (!r.ok) throw new Error(`PSI respondió ${r.status}`);
  return (await r.json()).data;
});

/** Deja pasar solo a esos roles. A los demás los lleva a su propia página, y a quien no ha entrado, al ingreso. */
export async function exigir(...roles) {
  const yo = await quien();
  if (!yo || yo.debe_cambiar) redirect("/ingreso");
  if (!roles.includes(yo.rol)) redirect(CASA[yo.rol]);
  return yo;
}

/** Para la página de ingreso: a quien ya entró lo lleva a la suya; si le falta poner su clave, devuelve sus datos. */
export async function visitante() {
  const yo = await quien();
  if (yo && !yo.debe_cambiar) redirect(CASA[yo.rol]);
  return yo;
}
