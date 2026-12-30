import Barra from "@/component/portal/Barra";
import Rndc from "@/component/portal/Rndc";
import { exigir } from "@/lib/psi";

export default async function Pagina() {
  const yo = await exigir("oficina");
  return (
    <>
      <Barra yo={yo} />
      <Rndc />
    </>
  );
}
