import Image from "next/image";
import Link from "next/link";
import Escena from "./escena";
import { cifras } from "@/data/empresa";

export default function Hero() {
  return (
    <section id="inicio" className="hero">
      <link rel="preload" as="image" href="/camion.webp" />
      <Image className="hero-fondo" src="/chicamocha.webp" alt="" fill priority sizes="100vw" />
      <h1>Mover carga es un arte</h1>
      <Escena titulo="Un tractocamión rojo sale por el ojo de la letra a del logo de Grupo Arte" />
      <div className="hero-texto">
        <p>
          Transportamos carga seca por las carreteras de Colombia. Cada vehículo se revisa antes de
          salir y se sigue por GPS las 24 horas.
        </p>
        <div className="acciones">
          <a className="boton rojo" href="#cotizar">Cotizar mi carga</a>
          <Link className="boton borde" href="/brochure">Ver el brochure</Link>
        </div>
      </div>
      <dl>
        {cifras.map((c) => (
          <div key={c.valor}><dt>{c.texto}</dt><dd>{c.valor}</dd></div>
        ))}
      </dl>
    </section>
  );
}
