import Image from "next/image";
import Link from "next/link";
import Navbar from "@/component/navbar";
import Pie from "@/component/pie";

export const metadata = { title: "Por aquí no hay vía | Grupo Arte SAS" };

export default function NoEncontrada() {
  return (
    <>
      <Navbar />
      <main className="sin-via">
        <Image className="sin-via-fondo" src="/chicamocha.webp" alt="" fill priority sizes="100vw" />
        <h1>Por aquí no hay vía</h1>
        <p>La página que busca no existe o cambió de lugar.</p>
        <div className="acciones">
          <Link className="boton rojo" href="/">Volver al inicio</Link>
          <Link className="boton borde" href="/#cotizar">Cotizar mi carga</Link>
        </div>
      </main>
      <Pie />
    </>
  );
}
