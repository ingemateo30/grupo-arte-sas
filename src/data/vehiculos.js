// Los tipos de vehículo de «Vincule su vehículo»: de cada uno, el camión más tradicional en Colombia y la carrocería con que más se ve.
// Las imágenes salen de tipos.py, en el modelo 3D: todas a la misma escala, 120 puntos por metro y 5 m de alto contados desde
// 0,3 m bajo el piso, y empiezan 0,45 m detrás del vehículo. Las medidas van en metros.
// giran = ejes delanteros, si son más de uno. rin = su columna en llantas.webp
// atras = la placa en la caja: [dónde empieza su espacio, dónde termina, altura de su centro, alto de la letra]. puerta = [centro, altura]
export const tipos = [
  { id: "turbo", nombre: "Turbo", ejes: "C2", ancho: 8.11, llantas: [1.805, 6.225], radio: 0.401, rin: 0, caja: "furgon", atras: [0.6, 4.05, 2.05, 0.82], puerta: [6.45, 1.09] },
  { id: "sencillo", nombre: "Sencillo", ejes: "C2", ancho: 10.23, llantas: [2.252, 8.612], radio: 0.521, rin: 1, caja: "estacas", atras: [3.06, 4.37, 2.22, 0.31], puerta: [7.23, 1.5] },
  { id: "dobletroque", nombre: "Dobletroque", ejes: "C3", ancho: 11.76, llantas: [2.196, 3.546, 9.896], radio: 0.521, rin: 2, caja: "carpa", atras: [0.95, 7.19, 2.8, 1.15], puerta: [9.1, 1.53] },
  { id: "cuatro", nombre: "Cuatro manos", ejes: "C4", ancho: 12.22, llantas: [2.012, 3.362, 7.842, 9.942], giran: 2, radio: 0.521, rin: 3, caja: "estacas", atras: [4.31, 5.62, 2.28, 0.31], puerta: [10.62, 1.62] },
  { id: "minimula", nombre: "Minimula", ejes: "2S2 y 2S3", ancho: 16.86, llantas: [1.645, 2.915, 11.325, 15.185], radio: 0.521, rin: 2, caja: "contenedor", atras: [1.2, 12.5, 2.55, 1.1], puerta: [14.17, 1.32] },
  { id: "tractomula", nombre: "Tractomula", ejes: "3S2 y 3S3", ancho: 18.11, llantas: [1.698, 2.968, 4.238, 10.873, 12.223, 16.263], radio: 0.521, rin: 4, caja: "carpa", atras: [0.95, 12.3, 2.8, 1.15], puerta: [15.17, 1.72] },
];
export const OTRO = "otro";

export const carrocerias = ["Estacas", "Furgón", "Plataforma", "Portacontenedor", "Volco", "Otra"];
