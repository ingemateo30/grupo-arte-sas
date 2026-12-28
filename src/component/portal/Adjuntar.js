"use client";
import { useEffect, useMemo, useState } from "react";

// El servidor de PSI no recibe más de 1 MB por envío (es el tope de su nginx): las cuatro fotos juntas tienen que caber.
const TOPE = 1e6;
const POR_FOTO = 245e3;

/** Achica la foto en el mismo teléfono hasta que quepa: así también sube con mala señal. */
async function achicar(archivo) {
  if (!archivo.type.startsWith("image/")) return archivo;
  const url = URL.createObjectURL(archivo);
  try {
    const foto = new window.Image();
    foto.src = url;
    await foto.decode();
    const c = document.createElement("canvas");
    const x = c.getContext("2d");
    let b;
    for (const [lado, calidad] of [[1600, 0.8], [1600, 0.65], [1400, 0.55], [1100, 0.5], [800, 0.45]]) {
      const z = Math.min(1, lado / Math.max(foto.naturalWidth, foto.naturalHeight));
      c.width = Math.round(foto.naturalWidth * z);
      c.height = Math.round(foto.naturalHeight * z);
      x.fillStyle = "#fff";
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(foto, 0, 0, c.width, c.height);
      b = await new Promise((listo) => c.toBlob(listo, "image/jpeg", calidad));
      if (b.size <= POR_FOTO) break;
    }
    return new File([b], `${archivo.name.replace(/\.\w+$/, "") || "foto"}.jpg`, { type: "image/jpeg" });
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Elegir hasta cuatro fotos (o PDF) y verlas antes de mandarlas. */
export default function Adjuntar({ archivos, setArchivos, texto = "Agregar fotos", pdf = false, maximo = 4 }) {
  const [error, setError] = useState(null);
  const vistas = useMemo(() => archivos.map((a) => ({ a, url: a.type.startsWith("image/") ? URL.createObjectURL(a) : null })), [archivos]);
  useEffect(() => () => vistas.forEach((v) => v.url && URL.revokeObjectURL(v.url)), [vistas]);

  const elegir = async (e) => {
    const nuevos = [...e.target.files];
    e.target.value = "";
    const listos = [];
    let mal = null;
    for (const a of nuevos) {
      try {
        listos.push(await achicar(a));
      } catch {
        mal = `No se pudo abrir ${a.name}.`;
      }
    }
    const todos = [...archivos, ...listos].slice(0, maximo);
    const pesado = listos.find((a) => a.size > TOPE);
    if (pesado) return setError(`${pesado.name} pesa más de 1 MB y no pasa. Tómele una foto, o súbalo más liviano.`);
    if (todos.reduce((s, a) => s + a.size, 0) > TOPE) return setError("Entre todos pesan más de 1 MB. Suba menos a la vez.");
    setError(mal);
    return setArchivos(todos);
  };

  return (
    <div className="adjuntar">
      {vistas.length > 0 && (
        <ul>
          {vistas.map(({ a, url }, i) => (
            <li key={url || a.name}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {url ? <img src={url} alt={a.name} /> : <span>{a.name}</span>}
              <button type="button" onClick={() => setArchivos(archivos.filter((_, k) => k !== i))}>Quitar</button>
            </li>
          ))}
        </ul>
      )}
      {archivos.length < maximo && (
        <label className="boton linea">
          {texto}
          <input type="file" className="sr" multiple={maximo > 1} accept={pdf ? "image/*,application/pdf" : "image/*"} onChange={elegir} />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}

/** Arma el formulario con archivos que recibe el sistema. */
export function formulario(campos, archivos = []) {
  const f = new FormData();
  Object.entries(campos).forEach(([k, v]) => v !== undefined && v !== null && f.append(k, v));
  archivos.forEach((a) => f.append("archivos", a));
  return f;
}
