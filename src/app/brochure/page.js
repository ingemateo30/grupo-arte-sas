import Navbar from "@/component/navbar";
import Pie from "@/component/pie";
import VisorBrochure from "@/component/visorBrochure";

export const metadata = {
  title: "Brochure digital | Grupo Arte SAS",
  description: "Brochure digital de Grupo Arte SAS: qué hacemos, tipos de carga, seguridad en carretera y contacto.",
  alternates: { canonical: "/brochure" },
};

export default function Brochure() {
  return (
    <>
      <Navbar />
      <main className="visor">
        <div className="visor-cabeza">
          <h1>Brochure digital</h1>
          <a className="boton rojo" href="/brochure-grupo-arte.pdf" download>Descargar PDF</a>
        </div>
        <VisorBrochure />
      </main>
      <Pie />
    </>
  );
}
