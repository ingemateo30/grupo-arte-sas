"use client";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { psi } from "./psi";

const ENLACES = {
  oficina: [["Viajes", "/oficina"], ["Nuevo viaje", "/viajes/nuevo"], ["Registro", "/oficina/registro"], ["RNDC", "/oficina/rndc"]],
  empresa: [["Sus viajes", "/empresa"]],
  conductor: [["Su viaje", "/conductor"]],
};

export default function Barra({ yo }) {
  const aqui = usePathname();
  const enlaces = ENLACES[yo.rol];
  const salir = async () => {
    await psi("salir", { metodo: "POST" }).catch(() => {});
    location.href = "/ingreso";
  };
  return (
    <header className="nav barra">
      <Link href={enlaces[0][1]} className="nav-logo">
        <Image src="/logo-recortado.png" alt="Grupo Arte SAS, sus viajes" width={336} height={239} priority />
      </Link>
      {enlaces.length > 1 && (
        <nav aria-label="Principal">
          {enlaces.map(([texto, href]) => <Link key={href} href={href} aria-current={aqui === href ? "page" : undefined}>{texto}</Link>)}
        </nav>
      )}
      <span className="barra-yo">{yo.empresa || yo.nombre}</span>
      <button type="button" className="barra-salir" onClick={salir}>Salir</button>
    </header>
  );
}
