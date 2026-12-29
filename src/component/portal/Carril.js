import { ciudad, comoVa, miles, placa } from "./formato";

export const Placa = ({ children }) => <span className="placa">{placa(children)}</span>;

/** El camión en la vía, al pie de la página: espera a que haya viaje. */
export const CamionQuieto = () => (
  <div className="camion-quieto" aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/mula-chica.webp" alt="" width={716} height={207} />
  </div>
);

/** El viaje como una vía: el camión va por donde va de verdad, y la línea roja llega hasta él. */
export function Carril({ viaje: v }) {
  const { clase } = comoVa(v);
  const parte = v.avance ? v.avance.parte : v.estado === "entregado" ? 1 : 0;
  return (
    <div className={`carril c-${clase}`} role="img" aria-label={v.avance ? `Va en el ${Math.round(parte * 100)} % de la ruta` : undefined} aria-hidden={v.avance ? undefined : true}>
      <div className="carril-via"><i style={{ transform: `scaleX(${parte})` }} /></div>
      <div className="carril-paso" style={{ transform: `translateX(${parte * 100}%)` }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/mula-chica.webp" alt="" width={716} height={207} />
      </div>
    </div>
  );
}

/** Un viaje en la lista: de dónde a dónde, quién lo lleva y cómo va. */
export default function FichaViaje({ viaje: v, elegido, children }) {
  const { clase, titulo, detalle } = comoVa(v);
  return (
    <article className={`ficha f-${clase}${elegido ? " elegida" : ""}`}>
      <a href={`/viajes/${v.id}`} className="ficha-enlace">
        <h2>
          <span>{ciudad(v.puntos[0].nombre)}</span>
          <span className="sr">a</span>
          <span>{ciudad(v.puntos[v.puntos.length - 1].nombre)}</span>
        </h2>
        <Carril viaje={v} />
        <div className="ficha-datos">
          <p className="ficha-estado"><strong>{titulo}</strong> {detalle}</p>
          <p className="ficha-quien"><Placa>{v.vehiculo.placa}</Placa> {v.conductor.nombre}<br />{v.carga}{v.peso_t ? `, ${miles(v.peso_t)} t` : ""}</p>
        </div>
      </a>
      {children}
    </article>
  );
}
