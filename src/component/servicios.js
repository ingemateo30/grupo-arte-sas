"use client";
import { useState } from "react";
import Image from "next/image";
import { elegir } from "./elegir";
import { servicios } from "@/data/empresa";

export default function Servicios() {
  const [activo, setActivo] = useState(0);
  return (
    <section id="servicios" className="servicios">
      <h2>Cuatro servicios para mover su carga</h2>
      <div className="ventanas">
        {servicios.map((s, i) => (
          <div key={s.id} className={i === activo ? "ventana activa" : "ventana"} onMouseEnter={() => setActivo(i)}>
            <Image src={s.foto} alt={s.alt} fill sizes="(max-width: 800px) 100vw, 60vw" />
            <h3>
              <button aria-expanded={i === activo} aria-controls={`servicio-${s.id}`} onClick={() => setActivo(i)}><span>{s.nombre}</span></button>
            </h3>
            <div id={`servicio-${s.id}`} className="ventana-texto" hidden={i !== activo}>
              <p>{s.texto}</p>
              <a href="#cotizar" onClick={() => elegir("servicio", s.nombre)}>Cotizar este servicio</a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
