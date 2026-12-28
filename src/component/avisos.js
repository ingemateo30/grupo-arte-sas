"use client";
import { useEffect, useState } from "react";
import { LETRA } from "./letraA";

const TEXTO = {
  velocidad: ({ velocidad }) => `El camión pasó de 100 km/h: iba a ${velocidad}.`,
  desvio: () => "El camión se salió de la ruta acordada.",
  parada: ({ motivo }) => `El camión paró. Motivo: ${motivo[1].toLowerCase()}.`,
};

/** Algo pasó con el camión de la página. Es una simulación: el aviso sale solo en la pantalla y nunca se manda nada. */
export const avisar = (tipo, datos) => dispatchEvent(new CustomEvent("aviso", { detail: { tipo, ...datos } }));

export default function Avisos() {
  const [aviso, setAviso] = useState(null);

  useEffect(() => {
    let reloj;
    const oir = ({ detail: d }) => {
      clearTimeout(reloj);
      setAviso({ clave: Date.now(), texto: TEXTO[d.tipo](d) });
      reloj = setTimeout(() => setAviso(null), 9000);
      if (navigator.vibrate) navigator.vibrate(120);
    };
    addEventListener("aviso", oir);
    return () => {
      removeEventListener("aviso", oir);
      clearTimeout(reloj);
    };
  }, []);

  return (
    <div className="avisos" role="status">
      {aviso && (
        <div key={aviso.clave} className="aviso-celular">
          <svg viewBox="-190 -10 1140 1390" aria-hidden="true"><path d={LETRA} fillRule="evenodd" fill="#fff" /></svg>
          <p className="aviso-quien"><strong>Grupo Arte</strong> Simulación</p>
          <p>{aviso.texto}</p>
          <button type="button" aria-label="Cerrar el aviso" onClick={() => setAviso(null)}>×</button>
        </div>
      )}
    </div>
  );
}
