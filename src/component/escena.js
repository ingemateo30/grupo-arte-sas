import { useId } from "react";
import { LETRA } from "./letraA";

// La línea roja del logo hecha carretera: pasa por delante del arco de la "a",
// cruza el ojo de la letra y sigue por detrás del asta, igual que el camión.
const LUGAR = "translate(65.65 -44) scale(.825)";
const VIA = 680;

export default function Escena({ titulo }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  return (
    <svg
      className="escena"
      viewBox="0 0 750 1030"
      role={titulo ? "img" : undefined}
      aria-label={titulo}
      aria-hidden={titulo ? undefined : true}
    >
      <defs>
        <clipPath id={`${id}asta`}><rect x="500" width="300" height="1400" /></clipPath>
        <clipPath id={`${id}letra`}><path d={LETRA} clipRule="evenodd" transform={LUGAR} /></clipPath>
        <linearGradient id={`${id}caida`} x2="0" y2="1">
          <stop stopColor="#082b40" stopOpacity=".5" />
          <stop offset="1" stopColor="#082b40" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform={LUGAR} fillRule="evenodd">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={LETRA} fill={i ? "#93a5af" : "#6f8794"} transform={`translate(${(i - 14) * 2.6} ${(i - 14) * 2})`} />
        ))}
        <path d={LETRA} fill="#fff" />
      </g>
      <rect x="-3000" y={VIA} width="7000" height="13" fill="#b23b49" />
      <rect x="-3000" y={VIA + 13} width="7000" height="6" fill="#74202c" />
      <rect x="50" y={VIA + 19} width="560" height="56" fill={`url(#${id}caida)`} clipPath={`url(#${id}letra)`} />
      <g className="camion">
        <ellipse cx="352" cy={VIA + 1} rx="352" ry="7" fill="#1d0a0e" opacity=".6" />
        <image href="/camion.webp" x="-6" y="193" width="720" height="490" />
      </g>
      <g transform={LUGAR} clipPath={`url(#${id}asta)`}>
        <path d={LETRA} fillRule="evenodd" fill="#fff" />
      </g>
    </svg>
  );
}
