import { empresa } from "@/data/empresa";

// Las páginas del portal piden ellas mismas no salir en los buscadores: si se cerraran aquí, no alcanzarían a leerlo.
export default function robots() {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${empresa.sitio}/sitemap.xml` };
}
