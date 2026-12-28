// Deja escogida la carga en el cotizador desde otra parte de la página.
export const elegir = (carga) => dispatchEvent(new CustomEvent("cotizar", { detail: carga }));
