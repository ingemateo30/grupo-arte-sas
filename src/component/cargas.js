"use client";
import { useEffect, useRef } from "react";
import Image, { getImageProps } from "next/image";
import { elegir } from "./elegir";
import { cargas, OTRA_CARGA } from "@/data/empresa";

const comun = { alt: "Mula de lado con carpa negra, amarrada con cuerdas a un riel con cinta reflectiva" };
const { props: { srcSet: entera, ...img } } = getImageProps({ ...comun, src: "/mula.webp", width: 3200, height: 928, sizes: "100vw" });
const { props: { srcSet: cola } } = getImageProps({ ...comun, src: "/mula-cola.webp", width: 1400, height: 1628, sizes: "165vw" });

// Las cargas van escritas en la lona; cada una lleva al cotizador con esa opción elegida.
export default function Cargas() {
  const seccion = useRef(null);
  const mula = useRef(null);

  // La mula entra rodando cuando la sección aparece y su imagen ya cargó. Sin animación, ya está en su sitio.
  useEffect(() => {
    const { classList } = mula.current;
    const imagen = mula.current.querySelector("img");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || seccion.current.getBoundingClientRect().top < innerHeight) return;
    classList.add("espera");
    // En un equipo lento llegan varios avisos juntos: el que vale es el último.
    const ojo = new IntersectionObserver((avisos) => {
      if (!avisos[avisos.length - 1].isIntersecting) return;
      ojo.disconnect();
      imagen.decode().catch(() => {}).then(() => classList.replace("espera", "llega"));
    }, { threshold: 0.4 });
    ojo.observe(seccion.current);
    return () => {
      ojo.disconnect();
      classList.remove("espera", "llega");
    };
  }, []);

  return (
    <section className="carpa" ref={seccion} aria-labelledby="carpa-titulo">
      <Image className="carpa-fondo" src="/chicamocha.webp" alt="" fill sizes="100vw" />
      <h2 id="carpa-titulo">Lo que va bajo la carpa</h2>
      <p>Toque su tipo de carga para cotizarla. <a href="#cotizar" onClick={() => elegir(OTRA_CARGA)}>¿Mueve otra? Escríbala aquí.</a></p>
      <div className="mula" ref={mula}>
        <picture>
          <source media="(max-width: 560px)" srcSet={cola} sizes="165vw" />
          <source srcSet={entera} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img {...img} alt={comun.alt} />
        </picture>
        {[1.15, 2.42, 3.69, 10.125, 11.475, 14.15].map((x) => <i key={x} style={{ "--x": x }} />)}
        <ul>
          {cargas.map((c) => (
            <li key={c}><a href="#cotizar" onClick={() => elegir(c)}>{c}</a></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
