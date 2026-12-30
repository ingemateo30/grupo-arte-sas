// Única fuente de los datos de la empresa: la usan la web y el brochure.
export const empresa = {
  nombre: "Grupo Arte SAS",
  sitio: "https://www.grupoarte.co",
  nit: "901.210.905-1",
  telefono: "+57 315 364 6739",
  whatsapp: "573153646739",
  correo: "gerencia@grupoarte.co",
  direccion: "Cra 14a # 29a - 27",
  ciudad: "San\u00a0Gil, Santander",
  mision:
    "Proporcionar soluciones de transporte de carga eficientes y personalizadas, superando las expectativas de nuestros clientes mediante la excelencia y el compromiso con la innovación.",
  vision:
    "Ser reconocidos como la empresa de transporte de carga más eficaz, innovadora y confiable de Colombia, estableciendo nuevos estándares de calidad en el sector.",
  valores: ["Compromiso", "Puntualidad", "Innovación", "Excelencia"],
};

// Los espacios duros (\u00a0) deciden por dónde parte cada etiqueta en la portada.
export const cifras = [
  { valor: "500", texto: "conductores fidelizados" },
  { valor: "15 a 20", texto: "vehículos\u00a0despachados al\u00a0día\u00a0en\u00a02024" },
  { valor: "24 h", texto: "de\u00a0seguimiento satelital" },
];

export const hacemos = [
  {
    id: "nacional",
    nombre: "Transporte nacional",
    texto: "Cubrimos las rutas nacionales por carretera con personal capacitado para cuidar su carga de origen a destino.",
    foto: "/ca.webp",
    alt: "Tractocamión en una carretera de montaña",
  },
  {
    id: "seca",
    nombre: "Carga seca",
    texto: "Abonos, maíz, productos agrícolas, herramientas y cerámica, en vehículos revisados antes de cada viaje.",
    foto: "/fond2.jpg",
    alt: "Dos tractocamiones con carpa estacionados",
  },
  {
    id: "dedicada",
    nombre: "Flotas dedicadas",
    texto: "Vehículos exclusivos para las necesidades específicas de su operación.",
    foto: "/s21.jpg",
    alt: "Tractocamión azul con su conductor en un puerto",
  },
  {
    id: "seguimiento",
    nombre: "Seguimiento satelital",
    texto: "GPS en cada vehículo e información de su estado las 24 horas, para que sepa por dónde va su carga.",
    foto: "/fondo4.jpg",
    alt: "Tractocamión saliendo de un puente visto desde arriba",
  },
];

export const cargas = ["Abonos", "Maíz", "Productos agrícolas", "Herramientas", "Cerámica"];
export const OTRA_CARGA = "Otro tipo de carga";

export const paradas = [
  { titulo: "Cuéntenos qué mueve", texto: "Origen, destino y tipo de carga. Con eso un asesor le responde.", foto: "/26.jpg", alt: "Cajas subiendo a un vehículo por una banda" },
  { titulo: "Revisamos el vehículo", texto: "Ninguno sale sin una revisión minuciosa de su funcionamiento.", foto: "/camion-revision.webp", alt: "Frente de un tractocamión rojo con carpa" },
  { titulo: "Seguimos el viaje", texto: "GPS en cada vehículo, asistencia en carretera y carga asegurada.", foto: "/s11.jpg", foco: "14%", alt: "Tractocamión con carpa en una vía nacional" },
  { titulo: "Entregamos sin papeleo", texto: "Trámites digitales y factura electrónica al cerrar el viaje.", foto: "/s3.jpg", foco: "89%", alt: "Teléfono con la ruta de un camión en el mapa" },
];

// Cada logo va en public/clientes, recortado al ras y con el fondo transparente. El que no tiene sale con el nombre escrito
export const clientes = [
  { nombre: "Agropecuaria Aliar", logo: "aliar.png", ancho: 680, alto: 234 },
  { nombre: "Cerámica Italia", logo: "ceramica-italia.png", ancho: 680, alto: 237 },
  { nombre: "Metalteco", logo: "metalteco.png", ancho: 600, alto: 254 },
  { nombre: "Colcerygran, Colombiana de Cereales y Granos", logo: "colcerygran.png", ancho: 920, alto: 157 },
  { nombre: "Sotrasur" },
];

export const enlaceWhatsapp = (mensaje) =>
  `https://wa.me/${empresa.whatsapp}?text=${encodeURIComponent(mensaje)}`;

// Los correos separan los renglones con \r\n: con solo \n, algunos los pegan.
export const enlaceCorreo = (asunto, mensaje) =>
  `mailto:${empresa.correo}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje.replace(/\n/g, "\r\n"))}`;
