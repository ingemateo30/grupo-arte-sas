import Barra from "@/component/portal/Barra";
import Viaje from "@/component/portal/Viaje";
import { exigir } from "@/lib/psi";

export default async function Pagina({ params }) {
  const yo = await exigir("oficina", "empresa");
  const { id } = await params;
  return (
    <>
      <Barra yo={yo} />
      <Viaje yo={yo} id={Number(id) || 0} />
    </>
  );
}
