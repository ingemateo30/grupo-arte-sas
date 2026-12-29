"use client";
import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

const enlaces = [
  ["Qué hacemos", "/#que-hacemos"],
  ["Cómo trabajamos", "/#ruta"],
  ["Nosotros", "/#nosotros"],
  ["Sostenibilidad", "/#sostenibilidad"],
  ["Vincule su camión", "/vincule-su-vehiculo"],
  ["Brochure", "/brochure"],
  ...(process.env.PORTAL ? [["Ingresar", "/ingreso"]] : []),
];

export default function Navbar() {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  return (
    <header className="nav">
      <Link href="/" onClick={cerrar} className="nav-logo">
        <Image src="/logo-recortado.png" alt="Grupo Arte SAS, inicio" width={336} height={239} priority />
      </Link>
      <nav id="menu" className={abierto ? "abierto" : ""} aria-label="Principal">
        {enlaces.map(([texto, href]) => (
          <Link key={href} href={href} onClick={cerrar}>{texto}</Link>
        ))}
      </nav>
      <Link className="boton rojo" href="/#cotizar" onClick={cerrar}>Cotizar</Link>
      <button className="nav-menu" aria-expanded={abierto} aria-controls="menu" onClick={() => setAbierto(!abierto)}>
        {abierto ? "Cerrar" : "Menú"}
      </button>
    </header>
  );
}
