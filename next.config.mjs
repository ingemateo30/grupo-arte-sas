/** @type {import('next').NextConfig} */
const nextConfig = {
  // Sin la conexión con PSI (ver src/lib/psi.js) la página pública funciona igual, pero no ofrece el ingreso ni el aviso al celular.
  env: { PORTAL: process.env.PSI_API_URL && process.env.PSI_API_CLAVE ? "1" : "" },
};

export default nextConfig;
