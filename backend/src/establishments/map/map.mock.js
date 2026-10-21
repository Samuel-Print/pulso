// Datos de prueba temporales (mapa de establecimientos).
// Se reemplazarán por la colección real de MongoDB.

const establishments = [
  {
    id: 'est-001',
    nombre: 'Café Central',
    descripcion: 'Cafetería con bebidas y productos de panadería.',
    categoria: 'Cafetería',
    direccion: 'Carrera 7, Pereira, Risaralda',
    telefono: '3000000001',
    ubicacion: { lat: 4.8133, lng: -75.6961, actualizadaEn: '2026-10-21T08:30:00-05:00' },
    modalidadesCompra: { domicilioPropio: true, whatsapp: true, instagram: true, rappi: false },
    enlaces: { whatsapp: 'https://wa.me/573000000001', instagram: 'https://www.instagram.com/' },
    horarios: {
      lunes: { apertura: '08:00', cierre: '18:00' },
      martes: { apertura: '08:00', cierre: '18:00' },
      miercoles: { apertura: '08:00', cierre: '18:00' },
      jueves: { apertura: '08:00', cierre: '18:00' },
      viernes: { apertura: '08:00', cierre: '19:00' },
      sabado: { apertura: '09:00', cierre: '19:00' },
      domingo: null
    },
    habilitado: true
  },
  {
    id: 'est-002',
    nombre: 'Panadería El Trigal',
    descripcion: 'Panadería con productos frescos y servicio a domicilio.',
    categoria: 'Panadería',
    direccion: 'Calle 14, Pereira, Risaralda',
    telefono: '3000000002',
    ubicacion: { lat: 4.8087, lng: -75.6905, actualizadaEn: '2026-10-20T16:45:00-05:00' },
    modalidadesCompra: { domicilioPropio: true, whatsapp: true, instagram: false, rappi: true },
    enlaces: { whatsapp: 'https://wa.me/573000000002', instagram: null },
     horarios: {
      lunes: { apertura: '06:00', cierre: '18:00' },
      martes: { apertura: '06:00', cierre: '18:00' },
      miercoles: { apertura: '06:00', cierre: '18:00' },
      jueves: { apertura: '06:00', cierre: '18:00' },
      viernes: { apertura: '06:00', cierre: '18:00' },
      sabado: { apertura: '06:00', cierre: '16:00' },
      domingo: { apertura: '07:00', cierre: '12:00' }
    },
    habilitado: true
  },
  {
    // Caso de prueba: sin ubicación (no debe aparecer en el mapa)
    id: 'est-003',
    nombre: 'Restaurante Sin Ubicación',
    descripcion: 'Establecimiento de prueba sin coordenadas.',
    categoria: 'Restaurante',
    direccion: 'Pereira, Risaralda',
    telefono: '3000000003',
    ubicacion: { lat: null, lng: null, actualizadaEn: null },
    modalidadesCompra: { domicilioPropio: false, whatsapp: false, instagram: false, rappi: false },
    enlaces: { whatsapp: null, instagram: null },
    horarios: {},
    habilitado: true
  },
  {
    // Caso de prueba: deshabilitado (no debe aparecer en el mapa)
    id: 'est-004',
    nombre: 'Tienda Deshabilitada',
    descripcion: 'Establecimiento de prueba inactivo.',
    categoria: 'Tienda',
    direccion: 'Pereira, Risaralda',
    telefono: '3000000004',
    ubicacion: { lat: 4.8100, lng: -75.6950, actualizadaEn: '2026-10-19T11:00:00-05:00' },
    modalidadesCompra: { domicilioPropio: false, whatsapp: false, instagram: false, rappi: false },
    enlaces: { whatsapp: null, instagram: null },
    horarios: {},
    habilitado: false
  },
  {
    // Caso de prueba: latitud fuera de rango (no debe aparecer en el mapa)
    id: 'est-005',
    nombre: 'Establecimiento con Coordenadas Inválidas',
    descripcion: 'Prueba de validación geográfica.',
    categoria: 'Otros',
    direccion: 'Pereira, Risaralda',
    telefono: '3000000005',
    ubicacion: { lat: 120, lng: -75.6900, actualizadaEn: null },
    modalidadesCompra: { domicilioPropio: false, whatsapp: false, instagram: false, rappi: false },
    enlaces: { whatsapp: null, instagram: null },
    horarios: {},
    habilitado: true
  }
];

module.exports = establishments;