"use client";
import { useEffect, useRef, useState } from "react";
import { empresa } from "@/data/empresa";
import { CamionQuieto } from "./Carril";
import { BotonSeguro } from "./Viaje";
import { cuando } from "./formato";
import { psi, useAccion, useSondeo } from "./psi";

const AMBIENTES = { pruebas: "El de prueba", real: "El real" };

function Estado({ cuenta: c, aviso, ref }) {
  const [titulo, detalle, clase] = !c.usuario ? ["Sin conectar", "Escriba el usuario y la clave con que Grupo Arte entra al RNDC."]
    : c.error ? ["El RNDC no aceptó la clave", `Contestó: «${c.error}» Para no arriesgar la cuenta, no se vuelve a intentar hasta que la escriba otra vez.`, "mal"]
      : aviso ? ["Falta probarlo", aviso, "mal"]
        : ["Conectado", `${c.ambiente === "real" ? "Al RNDC real" : "Al RNDC de prueba"}, como ${c.usuario}. ${c.probada ? `Contestó ${cuando(c.probada)}` : "Todavía no se ha usado."}`, "bien"];
  return (
    <div ref={ref} className={`rndc-estado${clase ? ` r-${clase}` : ""}`} role="status">
      <strong>{titulo}</strong>
      <p>{detalle}</p>
    </div>
  );
}

/** La cuenta de Grupo Arte en el RNDC del Ministerio. La clave entra por aquí y no vuelve a salir. */
export default function Rndc() {
  const { datos: c, error, refrescar } = useSondeo("rndc", 3600000);
  const [aviso, setAviso] = useState(null);
  const [probada, setProbada] = useState(0);
  const estado = useRef(null);
  const { ocupado, error: fallo, hacer } = useAccion();
  // En el celular el botón queda abajo y la respuesta arriba: se lleva la vista hasta ella
  useEffect(() => { if (probada) estado.current.scrollIntoView({ block: "nearest" }); }, [probada]);

  const guardar = async (e) => {
    e.preventDefault();
    const forma = e.currentTarget;
    const r = await hacer(() => psi("rndc", { metodo: "PUT", cuerpo: Object.fromEntries(new FormData(forma)) }));
    if (!r) return;
    forma.elements.clave.value = "";
    setAviso(r.aviso);
    await refrescar();
    setProbada(probada + 1);
  };
  const quitar = async () => {
    if (await hacer(() => psi("rndc", { metodo: "DELETE" }))) { setAviso(null); refrescar(); }
  };

  return (
    <div className="sin-viajes">
      <main className="rndc">
        <div>
          <h1>El RNDC</h1>
          <p>Con el número del manifiesto, un viaje nuevo se llena solo: la ruta, la carga, la empresa, el conductor y el camión.</p>
          <p>Desde aquí solo se consulta. Los manifiestos se siguen expidiendo como siempre.</p>
          {error && <p className="aviso" role="alert">{error}</p>}
          {!c && !error && <p className="cargando">Buscando…</p>}
          {c && !c.encendido && <p className="aviso">Falta encender esta conexión en el servidor.</p>}
          {c?.encendido && <Estado ref={estado} cuenta={c} aviso={aviso} />}
        </div>
        {c?.encendido && (
          <form className="dos" onSubmit={guardar} key={`${c.usuario}${c.guardada}`} autoComplete="off">
            <label className="ancho">Usuario del RNDC<input name="usuario" required maxLength={80} autoCapitalize="none" autoComplete="off" spellCheck={false} defaultValue={c.usuario || ""} /></label>
            <label className="ancho">Clave<input name="clave" type="password" required={!c.usuario || !!c.error} maxLength={100} autoComplete="new-password" placeholder={c.usuario ? "La guardada" : ""} /></label>
            <label className="ancho">NIT de la empresa<input name="nit" required maxLength={14} inputMode="numeric" defaultValue={c.nit || empresa.nit} /></label>
            <fieldset className="opciones ancho">
              <legend>Cuál usar</legend>
              {Object.entries(AMBIENTES).map(([v, t]) => <label key={v}><input type="radio" name="ambiente" value={v} defaultChecked={(c.ambiente || "pruebas") === v} /><span>{t}</span></label>)}
              <p>El de prueba es una copia vieja que presta el Ministerio: sirve para ensayar con un manifiesto de hace meses.</p>
            </fieldset>
            <div className="acciones ancho">
              <button className="boton rojo" disabled={ocupado}>{ocupado ? "Probando…" : "Guardar y probar"}</button>
              {c.usuario && <BotonSeguro pregunta="Sí, quitarla" disabled={ocupado} alHacer={quitar}>Quitar la cuenta</BotonSeguro>}
            </div>
            {fallo && <p role="alert" className="ancho">{fallo}</p>}
            <p className="ancho rndc-pie">Use un usuario delegado, no el del representante legal. La clave se guarda cifrada y no se vuelve a mostrar.</p>
          </form>
        )}
      </main>
      <CamionQuieto />
    </div>
  );
}
