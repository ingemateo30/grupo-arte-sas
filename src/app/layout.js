import { Antonio, Barlow } from "next/font/google";
import { empresa } from "@/data/empresa";
import Despierta from "@/component/despierta";
import "./globals.css";

const titulos = Antonio({ variable: "--font-titulos", subsets: ["latin"] });
const texto = Barlow({ variable: "--font-texto", subsets: ["latin"], weight: ["400", "500", "600"] });

// El título y la descripción también son los que salen al compartir el enlace por WhatsApp, con la foto de opengraph-image.jpg.
export const metadata = {
  metadataBase: new URL(empresa.sitio),
  title: "Grupo Arte SAS | Transporte de carga en Colombia",
  description:
    "Transporte de carga seca por carretera en Colombia: rutas nacionales, flotas dedicadas y seguimiento satelital las 24 horas. San Gil, Santander.",
  openGraph: { siteName: "Grupo Arte", locale: "es_CO", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" className={`${titulos.variable} ${texto.variable}`}>
      <head>
        {/* Los televisores de 2020 y anteriores no conocen globalThis, y sin él nada en la página se mueve ni responde.
            Y si alguien manda un formulario antes de que la página despierte, el navegador pondría lo escrito en la
            dirección, con todo y clave: se detiene aquí y Despierta lo manda después. */}
        <script dangerouslySetInnerHTML={{ __html: "window.globalThis||(window.globalThis=window);window.addEventListener('submit',function(e){window.despierta||(e.preventDefault(),window.pendiente=e.target)},true)" }} />
      </head>
      <body>{children}<Despierta /></body>
    </html>
  );
}
