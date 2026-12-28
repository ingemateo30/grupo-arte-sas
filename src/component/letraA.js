// La "a" del logo de Grupo Arte, trazada en vectores.
export const LETRA =
  "M500 132C470 100 430 80 375 80C225 80 98 165 88 340L78 975C82 1150 200 1288 365 1288C430 1288 465 1265 495 1228C497 1270 510 1292 550 1292H625C655 1292 668 1280 668 1245L678 130C670 105 640 82 600 82H540C515 82 503 100 500 132ZM254 355C258 280 310 235 378 235C445 235 500 285 500 365V985C500 1060 445 1110 378 1110C310 1110 256 1060 254 985Z";

export default function LetraA({ className }) {
  return (
    <svg className={className} viewBox="50 55 640 1245" aria-hidden="true">
      <path d={LETRA} fillRule="evenodd" fill="currentColor" />
    </svg>
  );
}
