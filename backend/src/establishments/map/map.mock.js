// Datos de prueba temporales (mapa de establecimientos).

const establishments = [
  {
    _id: '671a12345678901234567890',
    propietarioId: '671a12345678901234567891',
    nombre: 'Café Central',
    descripcion: 'Cafetería con bebidas y productos de panadería.',
    categoriaId: '671a12345678901234567892',
    direccion: 'Carrera 7, Pereira, Risaralda',
    barrioSector: 'Centro',
    zona: 'Urbana',
    telefono: '3000000001',
    correo: 'cafecentral@example.com',
    horario: 'Lunes a sábado de 08:00 a 18:00',
    estadoAtencion: 'abierto',
    estadoNegocio: 'normal',
    ultimaActualizacionPulso: '2026-10-21T13:30:00.000Z',
    ubicacion: {
      type: 'Point',
      coordinates: [-75.6961, 4.8133]
    },
    redesSociales: [
      {
        red: 'instagram',
        enlace: 'https://www.instagram.com/'
      }
    ],
    canalesVenta: [
      {
        tipo: 'whatsapp',
        enlace: 'https://wa.me/573000000001',
        activo: true
      },
      {
        tipo: 'presencial',
        enlace: '',
        activo: true
      }
    ],
    activo: true
  },
  {
    _id: '671a12345678901234567893',
    propietarioId: '671a12345678901234567891',
    nombre: 'Panadería El Trigal',
    descripcion: 'Panadería con productos frescos y servicio a domicilio.',
    categoriaId: '671a12345678901234567894',
    direccion: 'Calle 14, Pereira, Risaralda',
    barrioSector: 'Lago Uribe',
    zona: 'Urbana',
    telefono: '3000000002',
    correo: 'eltrigal@example.com',
    horario: 'Lunes a viernes de 06:00 a 18:00; sábado de 06:00 a 16:00',
    estadoAtencion: 'abierto',
    estadoNegocio: 'normal',
    ultimaActualizacionPulso: '2026-10-20T21:45:00.000Z',
    ubicacion: {
      type: 'Point',
      coordinates: [-75.6905, 4.8087]
    },
    redesSociales: [],
    canalesVenta: [
      {
        tipo: 'whatsapp',
        enlace: 'https://wa.me/573000000002',
        activo: true
      },
      {
        tipo: 'domicilios',
        enlace: '',
        activo: true
      },
      {
        tipo: 'presencial',
        enlace: '',
        activo: true
      }
    ],
    activo: true
  },
  {
    // Sin ubicación: no debe aparecer en el mapa.
    _id: '671a12345678901234567895',
    propietarioId: '671a12345678901234567891',
    nombre: 'Restaurante Sin Ubicación',
    descripcion: 'Establecimiento de prueba sin coordenadas.',
    categoriaId: '671a12345678901234567896',
    direccion: 'Pereira, Risaralda',
    barrioSector: 'Centro',
    zona: 'Urbana',
    telefono: '3000000003',
    correo: 'sinubicacion@example.com',
    horario: 'Sin horario registrado',
    estadoAtencion: 'cerrado',
    estadoNegocio: 'cerrado_temporalmente',
    ubicacion: null,
    redesSociales: [],
    canalesVenta: [],
    activo: true
  },
  {
    // Inactivo: no debe aparecer en el mapa.
    _id: '671a12345678901234567897',
    propietarioId: '671a12345678901234567891',
    nombre: 'Tienda Deshabilitada',
    descripcion: 'Establecimiento de prueba inactivo.',
    categoriaId: '671a12345678901234567898',
    direccion: 'Pereira, Risaralda',
    barrioSector: 'Centro',
    zona: 'Urbana',
    telefono: '3000000004',
    correo: 'tiendainactiva@example.com',
    horario: 'Sin horario registrado',
    estadoAtencion: 'cerrado',
    estadoNegocio: 'cerrado_temporalmente',
    ubicacion: {
      type: 'Point',
      coordinates: [-75.6950, 4.8100]
    },
    redesSociales: [],
    canalesVenta: [],
    activo: false
  },
  {
    // Latitud inválida: no debe aparecer en el mapa.
    _id: '671a12345678901234567899',
    propietarioId: '671a12345678901234567891',
    nombre: 'Establecimiento con Coordenadas Inválidas',
    descripcion: 'Prueba de validación geográfica.',
    categoriaId: '671a12345678901234567890',
    direccion: 'Pereira, Risaralda',
    barrioSector: 'Centro',
    zona: 'Urbana',
    telefono: '3000000005',
    correo: 'coordenadasinvalidas@example.com',
    horario: 'Sin horario registrado',
    estadoAtencion: 'cerrado',
    estadoNegocio: 'normal',
    ubicacion: {
      type: 'Point',
      coordinates: [-75.6900, 120]
    },
    redesSociales: [],
    canalesVenta: [],
    activo: true
  }
];

module.exports = establishments;
