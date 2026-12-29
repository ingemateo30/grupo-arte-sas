import { Antonio, Barlow } from "next/font/google";
import "./globals.css";

const titulos = Antonio({ variable: "--font-titulos", subsets: ["latin"] });
const texto = Barlow({ variable: "--font-texto", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata = {
  title: "Grupo Arte SAS | Transporte de carga en Colombia",
  description:
    "Transporte de carga seca por carretera en Colombia: rutas nacionales, flotas dedicadas y seguimiento satelital las 24 horas. San Gil, Santander.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${titulos.variable} ${texto.variable}`}>
      <head>
        {/* Los televisores de 2020 y anteriores no conocen globalThis, y sin él nada en la página se mueve ni responde. */}
        <script dangerouslySetInnerHTML={{ __html: "window.globalThis||(window.globalThis=window)" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
