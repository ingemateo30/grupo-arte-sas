/* eslint-disable @next/next/no-img-element */
import { clientes } from "@/data/empresa";

/** Los logos de los clientes. El que es largo sale más ancho y el que es cuadrado más alto: todos pesan lo mismo a la vista. */
export default function Clientes() {
  return (
    <ul className="logos">
      {clientes.map(({ nombre, logo, ancho, alto }) => (
        <li key={nombre}>
          {logo ? (
            <img src={`/clientes/${logo}`} alt={nombre} width={ancho} height={alto} style={{ "--r": Math.sqrt(ancho / alto).toFixed(3) }} />
          ) : nombre}
        </li>
      ))}
    </ul>
  );
}
