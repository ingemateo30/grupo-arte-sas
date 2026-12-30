import Image from "next/image";
import { tipos } from "@/data/vehiculos";

/** Los tipos de vehículo en fila y a la misma escala, cada uno con su nombre escrito en la vía. `cada` arma lo que se toca. */
export default function Caravana({ cada, escogido, children }) {
  return (
    <ul className={escogido ? "caravana escogida" : "caravana"}>
      {tipos.map((t) => (
        <li key={t.id} className={t.id === escogido ? "suyo" : undefined} style={{ "--a": t.ancho }}>
          {cada(t, (
            <>
              <Image src={`/vehiculos/${t.id}.webp`} alt="" width={Math.round(t.ancho * 120)} height={600} sizes="(max-width: 860px) 44vw, 24vw" />
              <span>{t.nombre} <small>{t.ejes}</small></span>
            </>
          ))}
        </li>
      ))}
      {children}
    </ul>
  );
}
