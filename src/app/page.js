import Image from "next/image";
import Link from "next/link";
import Navbar from "@/component/navbar";
import Hero from "@/component/hero";
import Servicios from "@/component/servicios";
import SuCelular from "@/component/suCelular";
import Ruta from "@/component/ruta";
import Maneje from "@/component/maneje";
import Avisos from "@/component/avisos";
import Cargas from "@/component/cargas";
import Cotizador from "@/component/cotizador";
import Pie from "@/component/pie";
import { Portada, QuienesSomos } from "@/component/brochurePaginas";
import { clientes, empresa } from "@/data/empresa";

export default function Home() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Servicios />
        <SuCelular />
        <Ruta />
        <Maneje />
        <Cargas />

        <section id="nosotros" className="nosotros">
          <div className="nosotros-foto">
            <Image src="/camioneros2.webp" alt="Dos conductores frente a sus tractocamiones" fill sizes="(max-width: 800px) 100vw, 50vw" />
          </div>
          <div className="nosotros-texto">
            <h2>Detrás de cada viaje hay gente que sabe</h2>
            <p>
              Trabajamos con 500 conductores fidelizados y un equipo administrativo que cuida el
              cumplimiento de las normas y el compromiso con cada cliente.
            </p>
            <h3>Misión</h3>
            <p>{empresa.mision}</p>
            <h3>Visión</h3>
            <p>{empresa.vision}</p>
            <h3>Valores</h3>
            <p>Compromiso, puntualidad, innovación y excelencia.</p>
          </div>
        </section>

        <section className="clientes">
          <h2>Empresas que ya viajan con nosotros</h2>
          <ul>{clientes.map((c) => <li key={c}>{c}</li>)}</ul>
        </section>

        <section id="sostenibilidad" className="sol">
          <Image src="/paneles1.jpeg" alt="Paneles solares sobre el techo de la sede" width={1600} height={721} sizes="100vw" />
          <div>
            <h2>Nuestra sede trabaja con sol</h2>
            <p>Instalamos paneles solares en la sede principal para reducir nuestras emisiones de CO₂.</p>
            <p>También cambiamos el papel por trámites digitales, factura electrónica y comunicación en línea.</p>
          </div>
        </section>

        <section className="folleto">
          <div>
            <h2>Llévese la empresa en un brochure</h2>
            <p>Servicios, tipos de carga, seguridad y contacto en ocho páginas para hojear en línea o compartir en PDF.</p>
            <div className="acciones">
              <Link className="boton blanco" href="/brochure">Hojear el brochure</Link>
              <a className="boton borde" href="/brochure-grupo-arte.pdf" download>Descargar PDF</a>
            </div>
          </div>
          <Link className="folleto-objeto" href="/brochure" aria-hidden="true" tabIndex={-1}>
            <div><QuienesSomos /></div>
            <div><Portada /></div>
          </Link>
        </section>

        <Cotizador />
      </main>
      <Pie />
      <Avisos />
    </>
  );
}
