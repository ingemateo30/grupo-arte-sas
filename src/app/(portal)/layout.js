import "./portal.css";

// Los viajes en vivo: nada de esto se guarda en caché ni sale en los buscadores.
export const dynamic = "force-dynamic";
export const metadata = { title: "Viajes | Grupo Arte SAS", robots: { index: false, follow: false } };

export default function Portal({ children }) {
  return <div className="portal">{children}</div>;
}
