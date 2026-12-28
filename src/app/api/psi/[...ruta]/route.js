import { NextResponse } from "next/server";
import { encendido, GALLETA, pedirPsi } from "@/lib/psi";

// La única puerta entre el navegador y el sistema de PSI: agrega la llave de la página y cambia la galleta por la sesión.
export const maxDuration = 30;

const falla = (message, status) => NextResponse.json({ success: false, message }, { status });

/** Las peticiones que cambian algo solo valen si salieron de esta misma página. */
function esPropia(request) {
  const origen = request.headers.get("origin") || request.headers.get("referer");
  try {
    return new URL(origen).host === request.headers.get("host");
  } catch {
    return false;
  }
}

async function atender(request, { params }) {
  const { ruta } = await params;
  const metodo = request.method;
  if (!encendido) return falla("El ingreso todavía no está disponible.", 503);
  if (!ruta.every((parte) => /^[\w-]{1,40}$/.test(parte))) return falla("Eso no existe.", 404);
  if (metodo !== "GET" && !esPropia(request)) return falla("Acceso no permitido.", 403);

  const destino = ruta.join("/");
  let r;
  try {
    const cuerpo = metodo === "GET" ? undefined : await request.arrayBuffer();
    r = await pedirPsi(destino + request.nextUrl.search, {
      metodo,
      llave: request.cookies.get(GALLETA)?.value,
      cabeceras: request.headers,
      tipo: cuerpo?.byteLength ? request.headers.get("content-type") : undefined,
      cuerpo: cuerpo?.byteLength ? cuerpo : undefined,
    });
  } catch {
    return falla("El sistema no responde. Intente de nuevo en un momento.", 502);
  }

  if (destino === "ingreso" && r.ok) {
    const { data } = await r.json();
    const respuesta = NextResponse.json({ success: true, data: data.yo });
    // Cuánto dura la sesión lo decide PSI (se vence si no se usa); la galleta solo tiene que durar más.
    respuesta.cookies.set(GALLETA, data.llave, {
      httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 86400, secure: request.nextUrl.protocol === "https:",
    });
    return respuesta;
  }

  // Lo que no viene en JSON no lo escribió el sistema, sino el servidor que tiene delante.
  if (!r.ok && !/json/.test(r.headers.get("content-type"))) {
    return r.status === 413 ? falla("Los archivos pesan mucho. Suba menos a la vez.", 413) : falla("El sistema no responde. Intente de nuevo en un momento.", 502);
  }
  const h = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
  for (const c of ["content-type", "content-disposition"]) if (r.headers.get(c)) h[c] = r.headers.get(c);
  const respuesta = new NextResponse(r.body, { status: r.status, headers: h });
  if (destino === "salir" || (r.status === 401 && destino !== "ingreso")) respuesta.cookies.delete(GALLETA);
  return respuesta;
}

export { atender as GET, atender as POST, atender as PUT, atender as DELETE };
