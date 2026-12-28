// Deja elegido un campo del cotizador desde cualquier parte de la página.
export const elegir = (campo, valor) =>
  dispatchEvent(new CustomEvent("cotizar", { detail: { [campo]: valor } }));
