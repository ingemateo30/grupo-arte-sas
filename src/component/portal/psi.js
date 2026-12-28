"use client";
import { useCallback, useEffect, useRef, useState } from "react";

/** Pide algo al sistema por la puerta de la página (/api/psi). Devuelve el dato o lanza un error con el mensaje para la persona. */
export async function psi(ruta, { metodo, cuerpo } = {}) {
  const forma = cuerpo instanceof FormData;
  let r;
  try {
    r = await fetch(`/api/psi/${ruta}`, {
      method: metodo || (cuerpo ? "POST" : "GET"),
      headers: cuerpo && !forma ? { "Content-Type": "application/json" } : undefined,
      body: cuerpo && (forma ? cuerpo : JSON.stringify(cuerpo)),
    });
  } catch {
    throw new Error("No hay conexión a internet. Intente de nuevo.");
  }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && ruta !== "ingreso") {
    location.href = `/ingreso?ir=${encodeURIComponent(location.pathname)}`;
    return new Promise(() => {});
  }
  if (!r.ok) throw new Error(j.message || "El sistema no responde. Intente de nuevo en un momento.");
  return j.data;
}

/** Trae un dato y lo mantiene al día. Con la pestaña oculta descansa, menos si `siempre` (la oficina debe oír las alarmas). */
export function useSondeo(ruta, cada = 20000, siempre = false) {
  const [estado, setEstado] = useState({ ruta: null, datos: null, error: null });
  const traer = useRef(() => {});
  useEffect(() => {
    let vivo = true;
    let reloj;
    let ultimo = 0;
    traer.current = async () => {
      const turno = ++ultimo;
      clearTimeout(reloj);
      let nuevo;
      try {
        nuevo = { ruta, datos: await psi(ruta), error: null };
      } catch (e) {
        nuevo = { error: e.message };
      }
      if (!vivo || turno !== ultimo) return; // llegó tarde: ya hay otra más nueva en camino
      setEstado((antes) => ({ ...antes, ...nuevo }));
      clearTimeout(reloj);
      if (siempre || !document.hidden) reloj = setTimeout(traer.current, cada);
    };
    const alVolver = () => !document.hidden && traer.current();
    traer.current();
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vivo = false;
      clearTimeout(reloj);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [ruta, cada, siempre]);
  const refrescar = useCallback(() => traer.current(), []);
  return { datos: estado.ruta === ruta ? estado.datos : null, error: estado.error, refrescar };
}

/** Para un botón o formulario: `hacer(fn)` corre la acción y devuelve su dato (o true si no trae), o null si falló; el error queda para mostrarlo. */
export function useAccion() {
  const [estado, setEstado] = useState({ ocupado: false, error: null });
  const hacer = useCallback(async (fn) => {
    setEstado({ ocupado: true, error: null });
    try {
      const r = await fn();
      setEstado({ ocupado: false, error: null });
      return r === undefined || r === null ? true : r;
    } catch (e) {
      setEstado({ ocupado: false, error: e.message });
      return null;
    }
  }, []);
  return { ...estado, hacer };
}
