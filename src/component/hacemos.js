"use client";
import { useState } from "react";
import Image from "next/image";
import { hacemos } from "@/data/empresa";

export default function Hacemos() {
  const [activo, setActivo] = useState(0);
  return (
    <section id="que-hacemos" className="hacemos">
      <h2>Qué hacemos por su carga</h2>
      <div className="ventanas">
        {hacemos.map((h, i) => (
          <div key={h.id} className={i === activo ? "ventana activa" : "ventana"} onMouseEnter={() => setActivo(i)}>
            <Image src={h.foto} alt={h.alt} fill sizes="(max-width: 800px) 100vw, 60vw" />
            <h3>
              <button aria-expanded={i === activo} aria-controls={`hacemos-${h.id}`} onClick={() => setActivo(i)}><span>{h.nombre}</span></button>
            </h3>
            <div id={`hacemos-${h.id}`} className="ventana-texto" hidden={i !== activo}>
              <p>{h.texto}</p>
              <a href="#cotizar">Cotizar mi carga</a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
