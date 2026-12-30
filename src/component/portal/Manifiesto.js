"use client";
import { useState } from "react";
import Link from "next/link";
import { municipio } from "./Lugar";
import { Entrega } from "./Registro";
import { fecha, placa } from "./formato";
import { psi, useAccion } from "./psi";

/** Dónde queda: el sitio exacto, si el RNDC lo tiene y cae en ese municipio; si no, el casco urbano. */
async function lugarDe({ municipio: codigo, lat, lng }) {
  const m = codigo && (await municipio(codigo));
  if (!m) return null;
  const sirve = Math.abs(lat - m.lat) < 0.5 && Math.abs(lng - m.lng) < 0.5;
  return { nombre: `${m.nombre}, ${m.dpto}`, lat: sirve ? lat : m.lat, lng: sirve ? lng : m.lng };
}

/** Lo que el manifiesto nombra y todavía no está en el registro: se guarda de una vez, con los datos del RNDC. */
function Faltantes({ datos, alGuardar }) {
  const { ocupado, error, hacer } = useAccion();
  const { empresa, conductor, vehiculo } = datos;
  const [nueva, nuevo, camion] = [empresa && !empresa.id, conductor && !conductor.id && conductor.activo, vehiculo && !vehiculo.registrado];
  if (!nueva && !nuevo && !camion) return null;
  const guardar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    let x = datos;
    let entrega = null;
    const bien = await hacer(async () => {
      if (camion) {
        await psi("vehiculos", { metodo: "PUT", cuerpo: { placa: vehiculo.placa, remolque: vehiculo.remolque } });
        x = { ...x, vehiculo: { ...vehiculo, registrado: true } };
      }
      if (nueva) x = { ...x, empresa: { ...empresa, nombre: d.empresa, id: (await psi("empresas", { cuerpo: { nombre: d.empresa, nit: empresa.nit } })).id } };
      if (nuevo) {
        const persona = { ...conductor, rol: "conductor", usuario: conductor.cedula, nombre: d.conductor, telefono: d.telefono };
        const { id, clave } = await psi("usuarios", { cuerpo: persona });
        x = { ...x, conductor: { ...conductor, nombre: d.conductor, id } };
        entrega = { de: persona, clave };
      }
    });
    // Aunque algo falle, lo que sí se guardó no se vuelve a pedir
    if (bien || x !== datos) alGuardar(x, entrega);
  };
  return (
    <form className="dos" onSubmit={guardar}>
      <p className="ancho">Todavía no están en el registro:</p>
      {nueva && <label className="ancho">La empresa que contrata, NIT {empresa.nit}<input name="empresa" required maxLength={120} defaultValue={empresa.nombre || ""} /></label>}
      {nuevo && <label>El conductor, cédula {conductor.cedula}<input name="conductor" required maxLength={100} defaultValue={conductor.nombre || ""} /></label>}
      {nuevo && <label>Su celular<input name="telefono" type="tel" required defaultValue={conductor.telefono || ""} /></label>}
      {camion && <p className="ancho">El camión {placa(vehiculo.placa)}{vehiculo.remolque ? `, con el remolque ${vehiculo.remolque}` : ""}</p>}
      <div className="acciones ancho"><button className="boton rojo" disabled={ocupado}>{ocupado ? "Registrando…" : "Registrar lo que falta"}</button></div>
      {error && <p role="alert" className="ancho">{error}</p>}
    </form>
  );
}

/** Arriba del viaje nuevo: con el número del manifiesto, el resto del formulario se llena con lo que dice el RNDC. */
export default function Manifiesto({ cuenta, alTraer, alRegistrar }) {
  const [datos, setDatos] = useState(null);
  const [entrega, setEntrega] = useState(null);
  const { ocupado, error, hacer } = useAccion();
  if (!cuenta?.encendido) return null;
  if (!cuenta.usuario || cuenta.error) {
    return (
      <section className="manifiesto">
        <p>{cuenta.error ? "El RNDC no aceptó la clave guardada. " : "Con el RNDC conectado, este viaje se llena con el número del manifiesto. "}<Link href="/oficina/rndc">{cuenta.error ? "Escribirla otra vez" : "Conectarlo"}</Link></p>
      </section>
    );
  }

  const buscar = async (e) => {
    e.preventDefault();
    const { numero = datos?.manifiesto, remesa } = Object.fromEntries(new FormData(e.currentTarget));
    const r = await hacer(async () => {
      const x = await psi("rndc/manifiesto", { cuerpo: { numero, remesa } });
      return x.viaje ? x : { ...x, puntos: await Promise.all([lugarDe(x.origen), lugarDe(x.destino)]) };
    });
    if (!r && numero.trim() === datos?.manifiesto) return; // no contestó, pero lo de este manifiesto ya está abajo
    setDatos(r);
    setEntrega(null);
    alTraer(r && !r.viaje ? r : null);
  };
  const guardado = async (x, nueva) => {
    await alRegistrar();
    setDatos(x);
    setEntrega(nueva);
    alTraer(x);
  };
  const hay = datos && !datos.viaje;
  const inactivos = hay ? [datos.empresa, datos.conductor].filter((x) => x && !x.activo).map((x) => x.nombre).concat(datos.vehiculo && !datos.vehiculo.activo ? `El camión ${placa(datos.vehiculo.placa)}` : []) : [];

  return (
    <section className="manifiesto" aria-busy={ocupado}>
      <form className="manifiesto-buscar" onSubmit={buscar}>
        <label>Número del manifiesto<input name="numero" required maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
        <button className="boton azul" disabled={ocupado}>{ocupado ? "Consultando…" : "Traer los datos"}</button>
      </form>
      {cuenta.ambiente === "ejemplo" && <p className="manifiesto-pie">Son manifiestos de ejemplo: pruebe con el 2048, el 2049, el 2050 o el 1990. <Link href="/oficina/rndc">Conectar el RNDC</Link></p>}
      {cuenta.ambiente === "pruebas" && <p className="manifiesto-pie">Está conectado al RNDC de prueba, que tiene datos viejos. <Link href="/oficina/rndc">Cambiar al real</Link></p>}
      {error && <p role="alert">{error}</p>}
      <div aria-live="polite">
        {datos?.viaje && <p>El manifiesto {datos.manifiesto} ya tiene su viaje: <Link href={`/viajes/${datos.viaje}`}>GA-{datos.viaje}</Link></p>}
        {hay && (
          <div className="manifiesto-trajo">
            <p className={`sello${datos.aviso ? ` s-${datos.aviso}` : ""}`}>{datos.aviso || "expedido"}{!datos.aviso && datos.expedido && <span>{fecha(datos.expedido)}</span>}</p>
            <p>{{ anulado: "Este manifiesto se anuló: no debería salir un camión con él.", cumplido: "Este manifiesto ya se cumplió. Revise que sea el número." }[datos.aviso] || "Abajo quedó lo que dice el manifiesto. Revíselo y arme el viaje."}</p>
          </div>
        )}
        {inactivos.length > 0 && <p>{inactivos.join(" y ")}: en el registro figura inactivo. <Link href="/oficina/registro">Ir al registro</Link></p>}
      </div>
      {hay && datos.falta_remesa && (
        <form className="manifiesto-buscar" onSubmit={buscar}>
          <p>El RNDC no dijo cuáles son sus remesas. Con el número se trae la carga; si son varias, sepárelas con comas.</p>
          <label>Número de la remesa<input name="remesa" required maxLength={120} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label>
          <button className="boton linea" disabled={ocupado}>Traer la carga</button>
        </form>
      )}
      {hay && <Faltantes key={`${datos.manifiesto}${datos.empresa?.id}${datos.conductor?.id}${datos.vehiculo?.registrado}`} datos={datos} alGuardar={guardado} />}
      {entrega && <Entrega {...entrega} alCerrar={() => setEntrega(null)} />}
    </section>
  );
}
