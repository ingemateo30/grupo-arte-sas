"use client";
import { useEffect, useState } from "react";
import { paginas } from "./brochurePaginas";

const hojas = Array.from({ length: paginas.length / 2 }, (_, i) => [paginas[i * 2], paginas[i * 2 + 1]]);

export default function VisorBrochure() {
  const [vuelta, setVuelta] = useState(0);
  const mover = (d) => setVuelta((v) => Math.min(hojas.length, Math.max(0, v + d)));

  useEffect(() => {
    const tecla = (e) => {
      if (e.key === "ArrowRight") mover(1);
      if (e.key === "ArrowLeft") mover(-1);
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, []);

  const lugar = vuelta === 0 ? "Portada" : vuelta === hojas.length ? "Contraportada" : `Páginas ${vuelta * 2} y ${vuelta * 2 + 1}`;
  const corrido = vuelta === 0 ? "-25%" : vuelta === hojas.length ? "25%" : "0";

  return (
    <>
      <div className="libro" style={{ transform: `translateX(${corrido})` }}>
        {hojas.map(([Frente, Reverso], i) => {
          const pasada = i < vuelta;
          return (
            <div key={i} className={pasada ? "hoja pasada" : "hoja"} style={{ zIndex: pasada ? i + 1 : hojas.length - i }}>
              <div className="cara" inert={i !== vuelta} onClick={() => mover(1)}><Frente /></div>
              <div className="cara reverso" inert={i !== vuelta - 1} onClick={() => mover(-1)}><Reverso /></div>
            </div>
          );
        })}
      </div>
      <div className="libro-control">
        <button className="boton borde" onClick={() => mover(-1)} disabled={vuelta === 0}>Anterior</button>
        <span aria-live="polite">{lugar}</span>
        <button className="boton borde" onClick={() => mover(1)} disabled={vuelta === hojas.length}>Siguiente</button>
      </div>
      {/* Móvil e impresión: las mismas páginas, una tras otra */}
      <div className="pliego">{paginas.map((Pagina, i) => <Pagina key={i} />)}</div>
    </>
  );
}
