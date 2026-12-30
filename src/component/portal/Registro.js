"use client";
import { useState } from "react";
import Adjuntar, { formulario } from "./Adjuntar";
import { Placa } from "./Carril";
import { BotonSeguro } from "./Viaje";
import { cuando, enlaceChat, fecha, llano, placa, punto, vencida } from "./formato";
import { psi, useAccion, useSondeo } from "./psi";

const ROLES = { conductor: "Conductor", empresa: "Empresa", oficina: "Oficina" };

/** Los papeles de un conductor o de un camión. La empresa los ve en los viajes donde van. */
function Papeles({ de }) {
  const consulta = de.placa ? `placa=${de.placa}` : `usuario_id=${de.usuario_id}`;
  const { datos, refrescar } = useSondeo(`documentos?${consulta}`, 3600000);
  const [archivos, setArchivos] = useState([]);
  const { ocupado, error, hacer } = useAccion();
  const subir = async (e) => {
    e.preventDefault();
    const forma = e.currentTarget;
    const d = new FormData(forma);
    if (!(await hacer(() => psi("documentos", { cuerpo: formulario({ ...de, nombre: d.get("nombre"), vence: d.get("vence"), privada: d.get("privada") ? "1" : "" }, archivos) })))) return;
    forma.reset();
    setArchivos([]);
    refrescar();
  };
  return (
    <section>
      <h3>Papeles</h3>
      {datos && datos.length > 0 && (
        <ul className="papeles">
          {datos.map((a) => (
            <li key={a.id}>
              <a href={`/api/psi/archivos/${a.id}`} target="_blank" rel="noopener">{a.nombre}</a>
              {a.vence && <span className={vencida(a.vence) ? "vencido" : undefined}> {vencida(a.vence) ? "venció el" : "hasta el"} {fecha(a.vence)}</span>}
              {a.privada ? " (solo oficina)" : ""}
              <BotonSeguro clase="enlace" pregunta="Sí, borrarlo" alHacer={async () => (await hacer(() => psi(`documentos/${a.id}`, { metodo: "DELETE" }))) && refrescar()}>Borrar</BotonSeguro>
            </li>
          ))}
        </ul>
      )}
      <form className="dos" onSubmit={subir}>
        <label>Qué documento es<input name="nombre" required maxLength={120} placeholder={de.placa ? "Póliza de la carga" : "Licencia, EPS, ARL"} /></label>
        <label>Vence<input name="vence" type="date" /></label>
        <Adjuntar archivos={archivos} setArchivos={setArchivos} texto="Escoger la foto o el PDF" pdf maximo={1} />
        <label className="casilla"><input type="checkbox" name="privada" /> Solo para la oficina</label>
        <button className="boton linea" disabled={ocupado || !archivos.length}>{ocupado ? "Subiendo…" : "Subir el documento"}</button>
        {error && <p role="alert" className="ancho">{error}</p>}
      </form>
    </section>
  );
}

/** La clave temporal se ve una sola vez: de aquí sale el mensaje para mandársela a la persona. */
export function Entrega({ de, clave, alCerrar }) {
  const texto = `Hola, ${de.nombre.split(" ")[0]}. Con esto entra a los viajes de Grupo Arte:\nhttps://www.grupoarte.co/ingreso\nUsuario: ${de.usuario}\nClave: ${clave}\nAl entrar, ponga una clave suya.`;
  const [copiado, setCopiado] = useState(false);
  return (
    <section className="entrega" role="status">
      <h2>Mándele esto a {de.nombre}</h2>
      <pre>{texto}</pre>
      <div className="acciones">
        {de.telefono && <a className="boton blanco" href={enlaceChat(de.telefono, texto)} target="_blank" rel="noopener noreferrer">Enviar por WhatsApp</a>}
        <button type="button" className="boton borde" onClick={() => navigator.clipboard?.writeText(texto).then(() => setCopiado(true))}>{copiado ? "Copiado" : "Copiar"}</button>
        <button type="button" className="boton borde" onClick={alCerrar}>Listo</button>
      </div>
      <p>La clave no se vuelve a mostrar. Si se pierde, dele una nueva.</p>
    </section>
  );
}

function Persona({ persona: p, empresas, yo, alGuardar }) {
  const [rol, setRol] = useState(p?.rol || "conductor");
  const [entrega, setEntrega] = useState(null);
  const { ocupado, error, hacer } = useAccion();
  const guardar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const cuerpo = { ...d, rol, avisos: !!d.avisos, activo: p ? !!d.activo : true };
    const r = await hacer(() => psi(p ? `usuarios/${p.id}` : "usuarios", { metodo: p ? "PUT" : "POST", cuerpo }));
    if (!r) return;
    if (r.clave) setEntrega({ de: cuerpo, clave: r.clave });
    alGuardar(r.id, !r.clave);
  };
  const otraClave = async () => {
    const r = await hacer(() => psi(`usuarios/${p.id}/clave`, { metodo: "POST" }));
    if (r) setEntrega({ de: p, clave: r.clave });
  };
  if (entrega) return <Entrega {...entrega} alCerrar={() => { setEntrega(null); alGuardar(p?.id, true); }} />;
  return (
    <>
      <form className="dos" onSubmit={guardar}>
        <h2 className="ancho">{p ? p.nombre : "Persona nueva"}</h2>
        {!p && (
          <fieldset className="opciones ancho">
            <legend className="sr">Qué hace</legend>
            {Object.entries(ROLES).map(([v, t]) => <label key={v}><input type="radio" name="r" checked={rol === v} onChange={() => setRol(v)} /><span>{t}</span></label>)}
          </fieldset>
        )}
        <label className="ancho">Nombre<input name="nombre" required maxLength={100} defaultValue={p?.nombre} /></label>
        <label>{rol === "conductor" ? "Cédula (con ella entra)" : "Correo (con él entra)"}<input name="usuario" required maxLength={80} autoCapitalize="none" defaultValue={p?.usuario} inputMode={rol === "conductor" ? "numeric" : "email"} /></label>
        <label>Celular<input name="telefono" type="tel" required={rol === "conductor"} defaultValue={p?.telefono || ""} /></label>
        {rol === "empresa" && (
          <label className="ancho">Empresa
            <select name="empresa_id" required defaultValue={p?.empresa_id || ""}>
              <option value="" disabled>Escoja la empresa</option>
              {empresas.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </label>
        )}
        {rol === "conductor" && (
          <>
            <label>Categoría de la licencia<input name="licencia" maxLength={10} defaultValue={p?.licencia || ""} placeholder="C3" /></label>
            <label>La licencia vence<input name="licencia_vence" type="date" defaultValue={p?.licencia_vence || ""} /></label>
            <label className="ancho">A quién avisar en una emergencia<input name="contacto" maxLength={120} defaultValue={p?.contacto || ""} placeholder="Nombre, parentesco y teléfono" /></label>
          </>
        )}
        {rol !== "conductor" && <label className="casilla ancho"><input type="checkbox" name="avisos" defaultChecked={p ? p.avisos : true} /> Recibe por SMS los avisos de los viajes</label>}
        {p && p.id !== yo.id && <label className="casilla ancho"><input type="checkbox" name="activo" defaultChecked={p.activo} /> Puede entrar</label>}
        {p && p.id === yo.id && <input type="hidden" name="activo" value="1" />}
        <div className="acciones ancho">
          <button className="boton rojo" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button>
          {p && <BotonSeguro pregunta="Sí, darle otra clave" disabled={ocupado} alHacer={otraClave}>Darle otra clave</BotonSeguro>}
        </div>
        {error && <p role="alert" className="ancho">{error}</p>}
      </form>
      {p && rol === "conductor" && <Papeles de={{ usuario_id: p.id }} />}
    </>
  );
}

function Empresa({ empresa: x, alGuardar }) {
  const { ocupado, error, hacer } = useAccion();
  const guardar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const r = await hacer(() => psi(x ? `empresas/${x.id}` : "empresas", { metodo: x ? "PUT" : "POST", cuerpo: { ...d, activa: x ? !!d.activa : true } }));
    if (r) alGuardar(r.id, true);
  };
  return (
    <form className="dos" onSubmit={guardar}>
      <h2 className="ancho">{x ? x.nombre : "Empresa nueva"}</h2>
      <label className="ancho">Nombre<input name="nombre" required maxLength={120} defaultValue={x?.nombre} /></label>
      <label>NIT<input name="nit" maxLength={20} defaultValue={x?.nit || ""} /></label>
      <label>Teléfono<input name="telefono" type="tel" maxLength={20} defaultValue={x?.telefono || ""} /></label>
      {x && <label className="casilla ancho"><input type="checkbox" name="activa" defaultChecked={!!x.activa} /> Trabaja con nosotros (si se quita, su gente no puede entrar)</label>}
      <div className="acciones ancho"><button className="boton rojo" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button></div>
      {error && <p role="alert" className="ancho">{error}</p>}
    </form>
  );
}

function Camion({ camion: x, alGuardar }) {
  const { ocupado, error, hacer } = useAccion();
  const guardar = async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.currentTarget));
    const r = await hacer(() => psi("vehiculos", { metodo: "PUT", cuerpo: { ...d, placa: x ? x.placa : d.placa, activo: x ? !!d.activo : true } }));
    if (r) alGuardar(r.placa, true);
  };
  return (
    <>
      <form className="dos" onSubmit={guardar}>
        <h2 className="ancho">{x ? <Placa>{x.placa}</Placa> : "Camión nuevo"}</h2>
        {!x && <label>Placa<input name="placa" required maxLength={7} autoCapitalize="characters" placeholder="ABC123" /></label>}
        <label>Remolque<input name="remolque" maxLength={8} defaultValue={x?.remolque || ""} placeholder="R12345" /></label>
        <label className="ancho">Descripción<input name="descripcion" maxLength={80} defaultValue={x?.descripcion || ""} placeholder="Tractomula roja con tráiler carpado" /></label>
        {x && <p className="ancho">{x.con_gps ? `Su GPS está conectado.${x.posicion ? ` Último reporte ${punto(`${cuando(x.posicion.t)}${x.posicion.lugar ? `, ${x.posicion.lugar}` : ""}`)}` : ""}` : "No tiene GPS conectado: su equipo debe estar en la cuenta de Detektor que usa PSI. Mientras tanto el viaje se lleva a mano, sin mapa ni alertas."}</p>}
        {x && <label className="casilla ancho"><input type="checkbox" name="activo" defaultChecked={x.activo} /> Disponible para viajes</label>}
        <div className="acciones ancho"><button className="boton rojo" disabled={ocupado}>{ocupado ? "Guardando…" : "Guardar"}</button></div>
        {error && <p role="alert" className="ancho">{error}</p>}
      </form>
      {x && <Papeles de={{ placa: x.placa }} />}
    </>
  );
}

const PARTES = {
  usuarios: { titulo: "Personas", nuevo: "Agregar una persona", llave: "id", texto: (p) => `${p.nombre} ${p.usuario} ${p.telefono} ${p.empresa || ROLES[p.rol]}` },
  empresas: { titulo: "Empresas", nuevo: "Agregar una empresa", llave: "id", texto: (x) => `${x.nombre} ${x.nit}` },
  vehiculos: { titulo: "Camiones", nuevo: "Agregar un camión", llave: "placa", texto: (x) => `${x.placa} ${placa(x.placa)} ${x.descripcion} ${x.remolque}` },
};

export default function Registro({ yo }) {
  const [parte, setParte] = useState("usuarios");
  const [elegido, setElegido] = useState(null); // la llave de lo que se está viendo, o "nuevo"
  const [filtro, setFiltro] = useState("");
  const listas = { usuarios: useSondeo("usuarios", 60000), empresas: useSondeo("empresas", 60000), vehiculos: useSondeo("vehiculos", 60000) };
  const { datos, error, refrescar } = listas[parte];
  const { titulo, nuevo, llave, texto } = PARTES[parte];
  const visibles = (datos || []).filter((x) => llano(texto(x).replace(/null|undefined/g, "")).includes(llano(filtro.trim())));
  const cual = datos?.find((x) => x[llave] === elegido);
  const alGuardar = (id, cerrar) => { refrescar(); if (cerrar) setElegido(null); };
  const ir = (p) => { setParte(p); setElegido(null); setFiltro(""); };

  const fila = {
    usuarios: (p) => <><strong>{p.nombre}</strong><span>{p.rol === "empresa" ? p.empresa : ROLES[p.rol]}</span><span>{!p.activo ? "No puede entrar" : p.ultimo_ingreso ? `Entró ${cuando(p.ultimo_ingreso)}` : "No ha entrado"}</span></>,
    empresas: (x) => <><strong>{x.nombre}</strong><span>{x.nit ? `NIT ${x.nit}` : ""}</span><span>{x.activa ? "" : "Inactiva"}</span></>,
    vehiculos: (x) => <><Placa>{x.placa}</Placa><span>{x.descripcion || [x.marca, x.anio].filter(Boolean).join(" ")}</span><span>{!x.activo ? "No disponible" : x.con_gps ? "Con GPS" : "Sin GPS"}</span></>,
  }[parte];

  return (
    <main className={`registro${elegido ? " abierto" : ""}`}>
      <div className="registro-lista">
        <header>
          <h1>{titulo}</h1>
          <div className="opciones" role="group" aria-label="Qué ver">
            {Object.entries(PARTES).map(([k, x]) => <label key={k}><input type="radio" name="parte" checked={parte === k} onChange={() => ir(k)} /><span>{x.titulo}</span></label>)}
          </div>
          <div className="registro-buscar">
            {(datos || []).length > 5 && <label><span className="sr">Buscar en {titulo.toLowerCase()}</span><input type="search" value={filtro} onChange={(e) => setFiltro(e.target.value)} placeholder="Buscar" /></label>}
            <button type="button" className="boton rojo" onClick={() => setElegido("nuevo")}>{nuevo}</button>
          </div>
        </header>
        {error && <p className="aviso" role="alert">{error}</p>}
        {!datos && !error && <p className="cargando">Buscando…</p>}
        <ul>
          {visibles.map((x) => (
            <li key={x[llave]} className={(parte === "empresas" ? x.activa : x.activo) ? undefined : "apagado"}>
              <button type="button" aria-pressed={x[llave] === elegido} aria-label={parte === "vehiculos" ? `Camión ${placa(x.placa)}` : undefined} onClick={() => setElegido(x[llave])}>{fila(x)}</button>
            </li>
          ))}
        </ul>
        {datos && !visibles.length && <p className="vacio">{filtro ? `Nada coincide con «${filtro}».` : "Todavía no hay nada aquí."}</p>}
      </div>
      {elegido && <div className="registro-ficha" key={`${parte}${elegido}`}>
        <button type="button" className="registro-cerrar" onClick={() => setElegido(null)}>Cerrar</button>
        {parte === "usuarios" && <Persona persona={cual} empresas={(listas.empresas.datos || []).filter((x) => x.activa)} yo={yo} alGuardar={alGuardar} />}
        {parte === "empresas" && <Empresa empresa={cual} alGuardar={alGuardar} />}
        {parte === "vehiculos" && <Camion camion={cual} alGuardar={alGuardar} />}
      </div>}
    </main>
  );
}
