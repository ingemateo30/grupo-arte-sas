"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { cargas, empresa, enlaceCorreo, enlaceWhatsapp, OTRA_CARGA } from "@/data/empresa";

export default function Cotizador() {
  const [carga, setCarga] = useState("");
  const [solicitud, setSolicitud] = useState("");
  const otra = carga === OTRA_CARGA;

  useEffect(() => {
    const oir = (e) => {
      setCarga(e.detail);
      setSolicitud("");
    };
    addEventListener("cotizar", oir);
    return () => removeEventListener("cotizar", oir);
  }, []);

  const enviar = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const mensaje = [
      `Hola, soy ${d.nombre}. Quiero cotizar un transporte.`,
      `Origen: ${d.origen}`,
      `Destino: ${d.destino}`,
      `Carga: ${d.cual || d.carga}`,
      d.detalle && `Detalles: ${d.detalle}`,
    ].filter(Boolean).join("\n");
    setSolicitud(mensaje);
    const pestana = window.open(enlaceWhatsapp(mensaje), "_blank");
    if (pestana) pestana.opener = null;
    else location.href = enlaceWhatsapp(mensaje); // hay navegadores que no dejan abrir otra pestaña
  };

  return (
    <section id="cotizar" className="cotizar">
      <Image className="cotizar-fondo" src="/chicamocha.webp" alt="" fill sizes="100vw" />
      <div className="cotizar-info">
        <h2>¿Qué movemos y para dónde?</h2>
        <p>Llene los datos y se abre WhatsApp con el mensaje listo para enviar a un asesor.</p>
        <address>
          <a href={`tel:${empresa.telefono.replace(/ /g, "")}`}>{empresa.telefono}</a>
          <a href={`mailto:${empresa.correo}`}>{empresa.correo}</a>
          <span>{empresa.direccion}, {empresa.ciudad}</span>
          <span>{empresa.horario}</span>
        </address>
      </div>
      <form className="remesa" onSubmit={enviar} onChange={() => setSolicitud("")}>
        <div className="remesa-cabeza">
          <strong>Solicitud de cotización</strong>
          <span>{empresa.nombre}<br />NIT {empresa.nit}</span>
        </div>
        <label>Origen<input name="origen" required placeholder="Ciudad de cargue" /></label>
        <label>Destino<input name="destino" required placeholder="Ciudad de entrega" /></label>
        <label className={otra ? undefined : "ancho"}>Tipo de carga
          <select name="carga" required value={carga} onChange={(e) => setCarga(e.target.value)}>
            <option value="">Elija una</option>
            {cargas.map((c) => <option key={c}>{c}</option>)}
            <option>{OTRA_CARGA}</option>
          </select>
        </label>
        {otra && <label>Escriba cuál<input name="cual" required placeholder="Qué va a mover" /></label>}
        <label className="ancho">Su nombre o empresa<input name="nombre" required autoComplete="name" /></label>
        <label className="ancho">Peso, fechas u otros detalles (opcional)<textarea name="detalle" rows="2" /></label>
        <button className="boton rojo ancho">Enviar por WhatsApp</button>
        {solicitud && (
          <p className="ancho" role="status">
            Su solicitud ya está escrita en WhatsApp: solo falta que la envíe. Si no se abrió, <a href={enlaceWhatsapp(solicitud)} target="_blank" rel="noopener noreferrer">ábrala aquí</a> o <a href={enlaceCorreo("Solicitud de cotización", solicitud)}>mándela por correo</a>.
          </p>
        )}
      </form>
    </section>
  );
}
