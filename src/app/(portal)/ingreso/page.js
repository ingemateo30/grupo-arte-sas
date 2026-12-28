import Navbar from "@/component/navbar";
import Ingreso from "@/component/portal/Ingreso";
import { encendido, visitante } from "@/lib/psi";

export default async function Pagina({ searchParams }) {
  const { ir } = await searchParams;
  const yo = await visitante();
  return (
    <>
      <Navbar />
      {encendido ? <Ingreso pendiente={yo} ir={typeof ir === "string" ? ir : null} /> : (
        <main className="espera"><h1>El ingreso todavía no está abierto</h1><p>Muy pronto podrá seguir sus viajes desde aquí.</p></main>
      )}
    </>
  );
}
