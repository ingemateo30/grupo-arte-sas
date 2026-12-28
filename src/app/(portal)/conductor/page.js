import Barra from "@/component/portal/Barra";
import Conductor from "@/component/portal/Conductor";
import { exigir } from "@/lib/psi";

export default async function Pagina() {
  const yo = await exigir("conductor");
  return (
    <>
      <Barra yo={yo} />
      <Conductor yo={yo} />
    </>
  );
}
