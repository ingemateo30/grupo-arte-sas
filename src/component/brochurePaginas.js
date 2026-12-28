/* eslint-disable @next/next/no-img-element */
import Escena from "./escena";
import LetraA from "./letraA";
import { cargas, cifras, clientes, empresa, enlaceWhatsapp, hacemos, paradas } from "@/data/empresa";

// Las páginas se miden en cqw: se ven igual en el visor, en el móvil y en el PDF.
export const Portada = () => (
  <article className="pag p-portada">
    <img className="p-fondo" src="/chicamocha.webp" alt="" />
    <Escena />
    <h2>Mover carga es un arte</h2>
    <p>Transporte de carga en Colombia</p>
    <div className="p-placa"><img src="/logo-recortado.png" alt="Grupo Arte SAS" /></div>
  </article>
);

export const QuienesSomos = () => (
  <article className="pag p-blanca">
    <h2>Quiénes somos</h2>
    <p className="p-grande">Una empresa de transporte de carga por carretera con sede en {empresa.ciudad}.</p>
    <h3>Misión</h3><p>{empresa.mision}</p>
    <h3>Visión</h3><p>{empresa.vision}</p>
    <ul className="p-valores">{empresa.valores.map((v) => <li key={v}>{v}</li>)}</ul>
  </article>
);

const Cifras = () => (
  <article className="pag p-cifras">
    <img src="/camioneros2.webp" alt="Dos conductores frente a sus tractocamiones" />
    <dl>{cifras.map((c) => <div key={c.valor}><dt>{c.texto}</dt><dd>{c.valor}</dd></div>)}</dl>
  </article>
);

const QueHacemos = () => (
  <article className="pag p-hacemos">
    <h2>Qué hacemos</h2>
    {hacemos.map((h) => (
      <section key={h.id}><img src={h.foto} alt={h.alt} /><div><h3>{h.nombre}</h3><p>{h.texto}</p></div></section>
    ))}
  </article>
);

const Carga = () => (
  <article className="pag p-carpa">
    <img className="p-fondo" src="/chicamocha.webp" alt="" />
    <img className="p-mula" src="/mula-cola.webp" alt="Remolque con carpa negra amarrada con cuerdas" />
    <h2>Lo que va bajo la carpa</h2>
    <ul>{cargas.map((c) => <li key={c}>{c}</li>)}</ul>
    <p>¿Mueve otra carga seca? Escríbanos.</p>
  </article>
);

const Operacion = () => (
  <article className="pag p-blanca p-pasos">
    <h2>Así viaja su carga</h2>
    <ol>{paradas.map((p) => <li key={p.titulo}><h3>{p.titulo}</h3><p>{p.texto}</p></li>)}</ol>
  </article>
);

const Respaldo = () => (
  <article className="pag p-blanca p-respaldo">
    <img src="/paneles1.jpeg" alt="Paneles solares en la sede" />
    <h2>Una sede que trabaja con sol</h2>
    <p>Paneles solares en la sede principal, trámites digitales y factura electrónica para reducir emisiones y papel.</p>
    <h3>Ya viajan con nosotros</h3>
    <ul>{clientes.map((c) => <li key={c}>{c}</li>)}</ul>
  </article>
);

const Contacto = () => {
  const whatsapp = enlaceWhatsapp("Hola, vi su brochure y quiero cotizar un transporte.");
  return (
    <article className="pag p-contacto">
      <LetraA className="p-letra" />
      <h2>Hablemos de su carga</h2>
      <p><a href={whatsapp}>{empresa.telefono}</a></p>
      <p><a href={`mailto:${empresa.correo}`}>{empresa.correo}</a></p>
      <p>{empresa.direccion}, {empresa.ciudad}</p>
      <p>{empresa.horario}</p>
      <div className="p-placa"><img src="/logo-recortado.png" alt="Grupo Arte SAS" /></div>
      <a className="p-qr" href={whatsapp}>Escríbanos por WhatsApp<img src="/qr-whatsapp.svg" alt="Código QR para escribir por WhatsApp" /></a>
    </article>
  );
};

export const paginas = [Portada, QuienesSomos, Cifras, QueHacemos, Carga, Operacion, Respaldo, Contacto];
