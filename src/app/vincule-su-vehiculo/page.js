import Image from "next/image";
import Navbar from "@/component/navbar";
import Vinculo from "@/component/vinculo";
import Pie from "@/component/pie";
import { empresa } from "@/data/empresa";

export const metadata = {
  title: "Vincule su camión o tractomula | Grupo Arte SAS",
  description:
    "¿Tiene turbo, sencillo, dobletroque, cuatro manos, minimula o tractomula? Cuéntenos qué vehículo tiene y dónde está para rodar con Grupo Arte, en San Gil, Santander.",
  alternates: { canonical: "/vincule-su-vehiculo" },
};

export default function VinculeSuVehiculo() {
  return (
    <>
      <Navbar />
      <main>
        <Vinculo />
        <section className="nosotros">
          <div className="nosotros-foto">
            <Image src="/s21.jpg" alt="Tractocamión azul con su conductor en un puerto" fill sizes="(max-width: 800px) 100vw, 50vw" />
          </div>
          <div className="nosotros-texto">
            <h2>500 conductores ya ruedan con nosotros</h2>
            <p>En 2024 despachamos entre 15 y 20 vehículos al día. En cada viaje, su vehículo va así:</p>
            <h3>Acompañado</h3>
            <p>Seguimiento por GPS las 24 horas y asistencia en carretera.</p>
            <h3>Revisado</h3>
            <p>Antes de salir se revisa su funcionamiento, siempre.</p>
            <h3>Sin papeleo</h3>
            <p>Los trámites son digitales y la factura es electrónica.</p>
            <p>¿Prefiere hablar? Llámenos al <a href={`tel:${empresa.telefono.replace(/ /g, "")}`}>{empresa.telefono}</a>.</p>
          </div>
        </section>
      </main>
      <Pie />
    </>
  );
}
