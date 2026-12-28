import Barra from "@/component/portal/Barra";
import FormularioViaje from "@/component/portal/FormularioViaje";
import { exigir } from "@/lib/psi";

export default async function Pagina({ params }) {
  const yo = await exigir("oficina");
  const { id } = await params;
  return (
    <>
      <Barra yo={yo} />
      <FormularioViaje id={Number(id) || 0} />
    </>
  );
}
