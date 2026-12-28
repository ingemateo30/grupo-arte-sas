// Los motivos de una parada, como las señales azules de servicios que el conductor ve todos los días en la vía.
const DIBUJO = {
  tanqueo: (
    <>
      <path fillRule="evenodd" d="M22 86V24q0-8 8-8h22q8 0 8 8v62h5v7H17v-7zM30 25v18h22V25z" />
      <path fill="none" stroke="currentColor" strokeWidth="5" d="M60 54h4q5 0 5 5v12q0 7 6.500 7t6.500-7V41L69 28" />
    </>
  ),
  comida: (
    <>
      <path d="M24 12h5v22h4V12h6v22h4V12h5v26q0 8-7 10v38q0 6-5 6t-5-6V48q-7-2-7-10z" />
      <path d="M75 12v80q-10 0-10-6V56h-8V32q0-20 18-20z" />
    </>
  ),
  descanso: (
    <>
      <path d="M10 26h8v32h24V42h36q12 0 12 12v28h-8V70H18v12h-8z" />
      <circle cx="30" cy="47" r="8" />
    </>
  ),
  bano: (
    <>
      <circle cx="28" cy="18" r="8" />
      <path d="M16 30h24v28h-5v34H21V58h-5z" />
      <path d="M48 12h4v80h-4z" />
      <circle cx="73" cy="18" r="8" />
      <path d="M66 30h14l10 32h-8v30H64V62h-8z" />
    </>
  ),
  via: (
    <>
      <path fillRule="evenodd" d="M8 30h84v26H8zM13 35v16h4l12-16zM41 35 29 51h16l12-16zM69 35 57 51h16l12-16zM87 45l-5 6h5z" />
      <path d="M20 56h8v26h8v7H12v-7h8zM72 56h8v26h8v7H64v-7h8z" />
    </>
  ),
  reten: (
    <>
      <path fillRule="evenodd" d="M12 38 32 20l20 18v52H12zM21 45v18h22V45z" />
      <path d="M52 52h40v5H78v7H68v-7H52z" />
      <path d="M86 57h6v33h-6z" />
    </>
  ),
  falla: <path d="M84 26 70 40l-9-2-2-9 14-14q-14-5-24 5-9 9-5 22L15 71q-6 7 0 14t14 0l29-29q13 4 22-5 10-10 4-25z" />,
  otro: (
    <>
      <circle cx="24" cy="52" r="9" />
      <circle cx="50" cy="52" r="9" />
      <circle cx="76" cy="52" r="9" />
    </>
  ),
};

export const MOTIVOS = [
  ["tanqueo", "Tanqueo"], ["comida", "Comida"], ["descanso", "Descanso"], ["bano", "Baño"],
  ["via", "Vía cerrada o trancón"], ["reten", "Retén o peaje"], ["falla", "Falla del camión"], ["otro", "Otro motivo"],
];

export default function Senal({ motivo }) {
  return (
    <svg className="senal" viewBox="0 0 124 124" aria-hidden="true">
      <rect width="124" height="124" rx="12" fill="#126491" />
      <rect x="5" y="5" width="114" height="114" rx="8" fill="none" stroke="#fff" strokeWidth="3" />
      <rect x="14" y="14" width="96" height="96" rx="3" fill="#fff" />
      <g transform="translate(17 17) scale(.9)" fill="currentColor" color="#111a20">{DIBUJO[motivo]}</g>
    </svg>
  );
}
