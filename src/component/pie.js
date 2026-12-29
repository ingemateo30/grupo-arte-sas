import Image from "next/image";
import Link from "next/link";
import { empresa, enlaceWhatsapp } from "@/data/empresa";

export default function Pie() {
  return (
    <footer className="pie">
      <div className="pie-logo"><Image src="/logo-recortado.png" alt="Grupo Arte SAS" width={336} height={239} /></div>
      <nav aria-label="Pie de página">
        <Link href="/#que-hacemos">Qué hacemos</Link>
        <Link href="/#nosotros">Nosotros</Link>
        <Link href="/vincule-su-vehiculo">Vincule su camión</Link>
        <Link href="/brochure">Brochure</Link>
        <Link href="/#cotizar">Cotizar</Link>
        {process.env.PORTAL && <Link href="/ingreso">Ingresar</Link>}
      </nav>
      <p>© {new Date().getFullYear()} {empresa.nombre}. NIT {empresa.nit}</p>
      <a className="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="Escribir por WhatsApp" href={enlaceWhatsapp("Hola, quiero información sobre el transporte de carga.")}>
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" d="M5 27l1.6-5.6A11.2 11.2 0 1 1 10.8 25.6z" />
          <path fill="currentColor" d="M12.3 10c-.8 0-1.9 1-1.9 2.6 0 3.4 5 8.6 8.9 8.6 1.6 0 2.8-1.1 2.8-2.2 0-.5-2.5-1.8-3-1.8s-1 1.5-1.5 1.5c-.9 0-3.9-2.7-3.9-3.6 0-.5 1.1-1 1.1-1.6 0-.5-1.1-3.5-2.5-3.5z" />
        </svg>
      </a>
    </footer>
  );
}
