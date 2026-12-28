"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { cargas, empresa, enlaceWhatsapp, servicios } from "@/data/empresa";

export default function Cotizador() {
  const [datos, setDatos] = useState({ carga: "", servicio: "" });
  const cambiar = (e) => setDatos({ ...datos, [e.target.name]: e.target.value });

  useEffect(() => {
    const oir = (e) => setDatos((d) => ({ ...d, ...e.detail }));
    addEventListener("cotizar", oir);
    return () => removeEventListener("cotizar", oir);
  }, []);

  const enviar = (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const lineas = [
      `Hola, soy ${d.nombre}. Quiero cotizar un transporte.`,
      `Origen: ${d.origen}`,
      `Destino: ${d.destino}`,
      `Carga: ${d.carga}`,
      d.servicio && `Servicio: ${d.servicio}`,
      d.detalle && `Detalles: ${d.detalle}`,
    ].filter(Boolean);
    window.open(enlaceWhatsapp(lineas.join("\n")), "_blank", "noopener");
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
      <form className="remesa" onSubmit={enviar}>
        <div className="remesa-cabeza">
          <strong>Solicitud de cotización</strong>
          <span>{empresa.nombre}<br />NIT {empresa.nit}</span>
        </div>
        <label>Origen<input name="origen" required placeholder="Ciudad de cargue" /></label>
        <label>Destino<input name="destino" required placeholder="Ciudad de entrega" /></label>
        <label>Tipo de carga
          <select name="carga" required value={datos.carga} onChange={cambiar}>
            <option value="">Elija una</option>
            {cargas.map((c) => <option key={c}>{c}</option>)}
            <option>Otra</option>
          </select>
        </label>
        <label>Servicio (opcional)
          <select name="servicio" value={datos.servicio} onChange={cambiar}>
            <option value="">No estoy seguro</option>
            {servicios.map((s) => <option key={s.id}>{s.nombre}</option>)}
          </select>
        </label>
        <label className="ancho">Su nombre o empresa<input name="nombre" required autoComplete="name" /></label>
        <label className="ancho">Peso, fechas u otros detalles (opcional)<textarea name="detalle" rows="2" /></label>
        <button className="boton rojo ancho">Enviar por WhatsApp</button>
      </form>
    </section>
  );
}
