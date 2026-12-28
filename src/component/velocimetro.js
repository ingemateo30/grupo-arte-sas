import { forwardRef } from "react";

export const LIMITE = 100;

/** La señal del límite y la velocidad del camión. Quien lo usa lo actualiza cuadro a cuadro con `marcar`. */
const Velocimetro = forwardRef(function Velocimetro(_, ref) {
  return (
    <p className="velocimetro" ref={ref} aria-hidden="true">
      <i>{LIMITE}</i><b>0</b> km/h
    </p>
  );
});
export default Velocimetro;

export function marcar(nodo, kmh) {
  if (!nodo) return;
  const texto = String(Math.round(kmh));
  const b = nodo.querySelector("b");
  if (b.textContent !== texto) b.textContent = texto;
  nodo.classList.toggle("pasado", kmh > LIMITE);
}
