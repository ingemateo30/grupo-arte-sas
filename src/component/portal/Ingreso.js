"use client";
import { useState } from "react";
import { empresa } from "@/data/empresa";
import { CamionQuieto } from "./Carril";
import { psi, useAccion } from "./psi";

const CASA = { oficina: "/oficina", empresa: "/empresa", conductor: "/conductor" };

/** Entrar y, la primera vez, cambiar la clave temporal por una propia. */
export default function Ingreso({ pendiente, ir }) {
  const [yo, setYo] = useState(pendiente);
  const [clave, setClave] = useState("");
  const [ver, setVer] = useState(false);
  const [sale, setSale] = useState(false);
  const { ocupado, error, hacer } = useAccion();

  const seguir = (persona) => {
    if (persona.debe_cambiar) return setYo(persona);
    setSale(true);
    // El camión alcanza a arrancar mientras se abre la página.
    return setTimeout(() => { location.href = /^(\/[\w-]+)+$/.test(ir) ? ir : CASA[persona.rol]; }, 500);
  };
  const entrar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const persona = await hacer(() => psi("ingreso", { cuerpo: d }));
    if (!persona) return;
    setClave(d.clave);
    seguir(persona);
  };
  const cambiar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    if (await hacer(() => psi("clave", { cuerpo: { actual: clave || d.actual, nueva: d.nueva } }))) seguir({ ...yo, debe_cambiar: false });
  };
  const campo = (nombre, etiqueta, extra) => (
    <label>{etiqueta}<input name={nombre} type={ver ? "text" : "password"} required {...extra} /></label>
  );

  return (
    <main className={`ingreso${sale ? " sale" : ""}`}>
      <div className="ingreso-titulo">
        <h1>¿Por dónde va la carga?</h1>
        <p>Los conductores, las empresas y la oficina entran por aquí. Cada quien ve sus viajes.</p>
      </div>
      {yo ? (
        <form key="clave" onSubmit={cambiar}>
          <h2>{yo.nombre.split(" ")[0]}, ponga su propia clave</h2>
          {!clave && campo("actual", "La clave que le dieron", { autoComplete: "current-password" })}
          {campo("nueva", "Clave nueva, mínimo 8 letras o números", { minLength: 8, autoComplete: "new-password", autoFocus: true })}
          <label className="casilla"><input type="checkbox" checked={ver} onChange={() => setVer(!ver)} /> Ver lo que escribo</label>
          <button className="boton rojo" disabled={ocupado || sale}>{ocupado ? "Guardando…" : "Guardar y entrar"}</button>
          {error && <p role="alert">{error}</p>}
        </form>
      ) : (
        <form key="ingreso" onSubmit={entrar}>
          <label>Cédula o correo<input name="usuario" required autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={80} /></label>
          {campo("clave", "Clave", { autoComplete: "current-password" })}
          <label className="casilla"><input type="checkbox" checked={ver} onChange={() => setVer(!ver)} /> Ver lo que escribo</label>
          <button className="boton rojo" disabled={ocupado || sale}>{ocupado || sale ? "Entrando…" : "Entrar"}</button>
          {error && <p role="alert">{error}</p>}
          <p>Si no tiene clave o la olvidó, llame a la oficina: <a href={`tel:${empresa.telefono.replace(/\s/g, "")}`}>{empresa.telefono}</a>.</p>
        </form>
      )}
      <CamionQuieto />
    </main>
  );
}
