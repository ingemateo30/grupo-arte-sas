import Barra from "@/component/portal/Barra";
import Tablero from "@/component/portal/Tablero";
import { exigir } from "@/lib/psi";

export default async function Pagina() {
  const yo = await exigir("oficina");
  return (
    <>
      <Barra yo={yo} />
      <Tablero yo={yo} />
    </>
  );
}
