"use client";
import { useEffect } from "react";

/** La página ya responde: desde aquí los formularios los maneja React. Si alguien alcanzó a mandar uno antes, sale ahora (lo detuvo el script de layout.js). */
export default function Despierta() {
  useEffect(() => {
    window.despierta = true;
    window.pendiente?.requestSubmit?.();
    window.pendiente = null;
  }, []);
  return null;
}
