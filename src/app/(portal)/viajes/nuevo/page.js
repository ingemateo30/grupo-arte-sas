import Barra from "@/component/portal/Barra";
import FormularioViaje from "@/component/portal/FormularioViaje";
import { exigir } from "@/lib/psi";

export default async function Pagina() {
  const yo = await exigir("oficina");
  return (
    <>
      <Barra yo={yo} />
      <FormularioViaje />
    </>
  );
}
