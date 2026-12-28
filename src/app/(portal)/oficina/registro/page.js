import Barra from "@/component/portal/Barra";
import Registro from "@/component/portal/Registro";
import { exigir } from "@/lib/psi";

export default async function Pagina() {
  const yo = await exigir("oficina");
  return (
    <>
      <Barra yo={yo} />
      <Registro yo={yo} />
    </>
  );
}
