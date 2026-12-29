import { empresa } from "@/data/empresa";

export default function sitemap() {
  return ["", "/vincule-su-vehiculo", "/brochure"].map((ruta) => ({ url: empresa.sitio + ruta }));
}
