// Los tipos de vehículo de «Vincule su vehículo». Las imágenes salen de tipos.py, en el modelo 3D: todas a la misma escala,
// 5 m de alto contados desde 0,3 m bajo el piso, y empiezan 0,45 m detrás del vehículo. Las medidas van en metros.
// giran = ejes delanteros, si son más de uno. lona = [dónde empieza la carpa, dónde termina, altura de su centro]
export const tipos = [
  { id: "turbo", nombre: "Turbo", ancho: 8.56, llantas: [2.799, 6.713], radio: 0.368, lona: [0.9, 5.35, 2.15] },
  { id: "sencillo", nombre: "Sencillo", ancho: 10.42, llantas: [3.092, 8.142], radio: 0.521, lona: [0.95, 6.4, 2.8] },
  { id: "dobletroque", nombre: "Dobletroque", ancho: 12.18, llantas: [3.507, 4.857, 9.907], radio: 0.521, lona: [0.95, 8.05, 2.8] },
  { id: "cuatro", nombre: "Cuatro manos", ancho: 12.77, llantas: [3.49, 4.84, 8.71, 10.49], giran: 2, radio: 0.521, lona: [0.95, 8.65, 2.8] },
  { id: "minimula", nombre: "Minimula", ancho: 14.7, llantas: [1.698, 2.968, 9.75, 12.425], radio: 0.521, lona: [0.95, 10.3, 2.8] },
  { id: "tractomula", nombre: "Tractomula", ancho: 16.97, llantas: [1.698, 2.968, 4.238, 10.673, 12.023, 14.698], radio: 0.521, lona: [0.95, 12.55, 2.8] },
];
export const OTRO = "otro";

export const carrocerias = ["Estacas", "Furgón", "Plataforma", "Portacontenedor", "Volco", "Otra"];
