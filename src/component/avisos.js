"use client";
import { useEffect, useRef, useState } from "react";
import { LETRA } from "./letraA";

// El celular de quien mira la página, si lo dejó (ver suCelular.js). Dura lo que dure la página abierta.
let celular = null;
export const ponerCelular = (numero) => { celular = numero; };

const TEXTO = {
  velocidad: ({ velocidad }) => `El camión pasó de 100 km/h: iba a ${velocidad}.`,
  desvio: () => "El camión se salió de la ruta acordada.",
  parada: ({ motivo }) => `El camión paró. Motivo: ${motivo[1].toLowerCase()}.`,
};

/** Algo pasó con el camión de la página: sale el aviso en la pantalla y, si dejó su celular, le llega el mensaje de verdad. */
export const avisar = (tipo, datos) => dispatchEvent(new CustomEvent("aviso", { detail: { tipo, ...datos } }));

export default function Avisos() {
  const [aviso, setAviso] = useState(null);
  const reloj = useRef(0);

  useEffect(() => {
    const oir = async ({ detail: d }) => {
      const clave = Date.now();
      const mostrar = (estado) => {
        clearTimeout(reloj.current);
        setAviso({ clave, texto: TEXTO[d.tipo](d), estado });
        reloj.current = setTimeout(() => setAviso(null), 9000);
      };
      mostrar(celular ? "Enviándolo a su celular…" : null);
      if (navigator.vibrate) navigator.vibrate(120);
      if (!celular) return;
      try {
        const r = await fetch("/api/psi/demostracion", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ telefono: celular, tipo: d.tipo, velocidad: d.velocidad, motivo: d.motivo && d.motivo[0], acepta: true }),
        });
        mostrar(r.ok ? "Mire su celular: le acaba de llegar este mismo mensaje." : (await r.json()).message);
      } catch {
        mostrar("No se pudo enviar a su celular.");
      }
    };
    addEventListener("aviso", oir);
    return () => {
      removeEventListener("aviso", oir);
      clearTimeout(reloj.current);
    };
  }, []);

  return (
    <div className="avisos" role="status">
      {aviso && (
        <div key={aviso.clave} className="aviso-celular">
          <svg viewBox="-190 -10 1140 1390" aria-hidden="true"><path d={LETRA} fillRule="evenodd" fill="#fff" /></svg>
          <p><strong>Grupo Arte</strong> {aviso.texto}</p>
          {aviso.estado ? <p className="aviso-estado">{aviso.estado}</p> : process.env.PORTAL && <a href="#su-celular" onClick={() => setAviso(null)}>Recibirlo en mi celular</a>}
          <button type="button" aria-label="Cerrar el aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </div>
  );
}
