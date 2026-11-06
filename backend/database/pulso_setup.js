// =====================================================
// PULSO - Script de creación de la base de datos (MongoDB)
// Ejecutar con mongosh. Se puede correr varias veces sin romper nada.
// =====================================================
db = db.getSiblingDB("pulso");

const ESTADOS = ["normal", "parcial", "solo_domicilios", "cerrado_temporalmente", "en_recuperacion"];

// Crea la colección con su validación; si ya existe, solo actualiza la validación
function crear(nombre, validator) {
  if (db.getCollectionNames().includes(nombre)) {
    db.runCommand({ collMod: nombre, validator: validator });
    print("~ actualizada validación de: " + nombre);
  } else {
    db.createCollection(nombre, { validator: validator });
    print("+ creada: " + nombre);
  }
}

// ---------- USUARIOS (RF-ADM/VEN-01..18, RS-01..07) ----------
crear("usuarios", { $jsonSchema: {
  bsonType: "object",
  required: ["nombreCompleto", "tipoDocumento", "numeroDocumento", "correo", "telefono",
             "contrasenaHash", "rol", "activo", "aceptoTerminos", "autorizoTratamientoDatos"],
  properties: {
    nombreCompleto: { bsonType: "string", minLength: 3 },
    tipoDocumento: { enum: ["CC", "CE", "PA", "PEP", "TI"] },
    numeroDocumento: { bsonType: "string" },
    correo: { bsonType: "string", pattern: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" },
    telefono: { bsonType: "string" },
    contrasenaHash: { bsonType: "string" },          // bcrypt (RS-03)
    rol: { enum: ["administrador", "vendedor"] },
    activo: { bsonType: "bool" },                    // RF-ADM-79/80
    aceptoTerminos: { enum: [true] },
    autorizoTratamientoDatos: { enum: [true] },
    fechaAceptacion: { bsonType: "date" },
    recuperacion: { bsonType: "object" },            // RS-07: { tokenHash, expira }
    fechaCreacion: { bsonType: "date" }
  }
}});
db.usuarios.createIndex({ correo: 1 }, { unique: true });
db.usuarios.createIndex({ tipoDocumento: 1, numeroDocumento: 1 }, { unique: true });

// ---------- CATEGORIAS ----------
crear("categorias", { $jsonSchema: {
  bsonType: "object",
  required: ["nombre"],
  properties: {
    nombre: { bsonType: "string" },
    descripcion: { bsonType: "string" },
    activa: { bsonType: "bool" }
  }
}});
db.categorias.createIndex({ nombre: 1 }, { unique: true });

// ---------- ESTABLECIMIENTOS (RF-xx-19..32, 44..77, RF-CLI-01..14) ----------
crear("establecimientos", { $jsonSchema: {
  bsonType: "object",
  required: ["propietarioId", "nombre", "descripcion", "categoriaId", "direccion", "barrioSector",
             "zona", "telefono", "correo", "horario", "estadoAtencion", "estadoNegocio", "activo"],
  properties: {
    propietarioId: { bsonType: "objectId" },         // RNF-05: el backend verifica el dueño
    nit: { bsonType: "string" },                     // opcional
    nombre: { bsonType: "string", minLength: 2 },
    descripcion: { bsonType: "string" },
    categoriaId: { bsonType: "objectId" },
    direccion: { bsonType: "string" },
    barrioSector: { bsonType: "string" },
    zona: { bsonType: "string" },
    telefono: { bsonType: "string" },
    correo: { bsonType: "string" },
    horario: { bsonType: "string" },
    estadoAtencion: { enum: ["abierto", "cerrado"] },
    estadoNegocio: { enum: ESTADOS },                // el "pulso"
    ultimaActualizacionPulso: { bsonType: "date" },
    ubicacion: {                                     // mapa (RF-CLI-13/14)
      bsonType: "object",
      required: ["type", "coordinates"],
      properties: {
        type: { enum: ["Point"] },
        coordinates: { bsonType: "array", minItems: 2, maxItems: 2, items: { bsonType: "number" } } // [longitud, latitud]
      }
    },
    redesSociales: { bsonType: "array", items: { bsonType: "object",
      required: ["red", "enlace"],
      properties: { red: { bsonType: "string" }, enlace: { bsonType: "string" } } } },
    canalesVenta: { bsonType: "array", items: { bsonType: "object",   // RF-64..67
      required: ["tipo", "enlace"],
      properties: {
        tipo: { enum: ["domicilios", "whatsapp", "instagram", "web", "rappi", "presencial"] },
        enlace: { bsonType: "string" },
        activo: { bsonType: "bool" } } } },
    activo: { bsonType: "bool" },                    // RF-62/63, RNF-13 (no se borra)
    fechaCreacion: { bsonType: "date" },
    fechaActualizacion: { bsonType: "date" }
  }
}});
db.establecimientos.createIndex(
  { nombre: "text", descripcion: "text", barrioSector: "text" },
  { default_language: "spanish", name: "texto_busqueda" });          // RF-72/73, RNF-04
db.establecimientos.createIndex({ categoriaId: 1, zona: 1, estadoNegocio: 1, estadoAtencion: 1, activo: 1 }); // RF-74..77
db.establecimientos.createIndex({ ubicacion: "2dsphere" });
db.establecimientos.createIndex({ propietarioId: 1 });

// ---------- PRODUCTOS y SERVICIOS (RF-xx-33..43) ----------
const esquemaCatalogo = { $jsonSchema: {
  bsonType: "object",
  required: ["establecimientoId", "nombre", "origen", "estadoPublicacion", "activo"],
  properties: {
    establecimientoId: { bsonType: "objectId" },
    nombre: { bsonType: "string" },
    descripcion: { bsonType: "string" },
    categoria: { bsonType: "string" },
    fotos: { bsonType: "array", items: { bsonType: "string" } },     // solo URLs (RNF-15/16)
    origen: { enum: ["manual", "ia"] },                               // RF-43
    estadoPublicacion: { enum: ["borrador", "aprobado", "publicado"] }, // RF-38..41
    activo: { bsonType: "bool" },
    fechaCreacion: { bsonType: "date" }
  }
}};
// Productos: igual que el catálogo base, más precio y fecha de actualización
// (catálogo manual). Ambos campos son opcionales: un borrador generado por IA
// todavía puede no tener precio.
const esquemaProductos = { $jsonSchema: Object.assign({}, esquemaCatalogo.$jsonSchema, {
  properties: Object.assign({}, esquemaCatalogo.$jsonSchema.properties, {
    precio: { bsonType: "number", minimum: 0 },
    fechaActualizacion: { bsonType: "date" }
  })
})};

crear("productos", esquemaProductos);
crear("servicios", esquemaCatalogo);
["productos", "servicios"].forEach(function (n) {
  db[n].createIndex({ establecimientoId: 1, estadoPublicacion: 1 });
});

// ---------- ACTUALIZACIONES (historial del pulso) ----------
crear("actualizaciones", { $jsonSchema: {
  bsonType: "object",
  required: ["establecimientoId", "estado", "fecha"],
  properties: {
    establecimientoId: { bsonType: "objectId" },
    autorId: { bsonType: "objectId" },
    titulo: { bsonType: "string" },
    contenido: { bsonType: "string" },
    estado: { enum: ESTADOS },
    fecha: { bsonType: "date" }
  }
}});
db.actualizaciones.createIndex({ establecimientoId: 1, fecha: -1 });

// ---------- PREGUNTAS FRECUENTES y AYUDAS ----------
crear("preguntasFrecuentes", { $jsonSchema: {
  bsonType: "object",
  required: ["pregunta", "respuesta", "categoria"],
  properties: {
    pregunta: { bsonType: "string" }, respuesta: { bsonType: "string" },
    categoria: { bsonType: "string" }, activa: { bsonType: "bool" }
  }
}});
crear("ayudas", { $jsonSchema: {
  bsonType: "object",
  required: ["titulo", "contenido", "categoria"],
  properties: {
    titulo: { bsonType: "string" }, contenido: { bsonType: "string" }, categoria: { bsonType: "string" }
  }
}});

// ---------- RECUPERACIONES (recuperación de contraseña, RS-07) ----------
// Los documentos los llena el backend; aquí solo se define la estructura y los índices.
crear("recuperaciones", { $jsonSchema: {
  bsonType: "object",
  required: ["usuario", "codigoHash", "expiraEn"],
  properties: {
    usuario: { bsonType: "objectId" },       // referencia a usuarios._id
    codigoHash: { bsonType: "string" },      // código de verificación, solo su hash
    intentos: { bsonType: "number" },
    ultimoEnvio: { bsonType: "date" },
    tokenHash: { bsonType: "string" },       // solo existe después de validar el código
    expiraEn: { bsonType: "date" }           // debe ser fecha (BSON date) para que funcione el TTL
  }
}});
// 1. TTL: MongoDB borra solo los documentos vencidos
db.recuperaciones.createIndex({ expiraEn: 1 }, { expireAfterSeconds: 0, name: "ttl_expiraEn" });
// 2. Único por usuario: una sola recuperación a la vez
db.recuperaciones.createIndex({ usuario: 1 }, { unique: true, name: "unico_usuario" });
// 3. Búsqueda por token (solo documentos que lo tengan)
db.recuperaciones.createIndex({ tokenHash: 1 }, { sparse: true, name: "tokenHash" });

// ---------- DATOS INICIALES: categorías (solo si la colección está vacía) ----------
if (db.categorias.countDocuments() === 0) {
  db.categorias.insertMany([
    { nombre: "Alimentos y bebidas", activa: true },
    { nombre: "Panadería y pastelería", activa: true },
    { nombre: "Ropa y calzado", activa: true },
    { nombre: "Tecnología y reparaciones", activa: true },
    { nombre: "Salud y belleza", activa: true },
    { nombre: "Hogar y ferretería", activa: true },
    { nombre: "Papelería y librería", activa: true },
    { nombre: "Artesanías", activa: true },
    { nombre: "Servicios profesionales", activa: true },
    { nombre: "Otros", activa: true }
  ]);
  print("+ categorías iniciales insertadas");
}

print("\nListo. Colecciones en 'pulso': " + db.getCollectionNames().join(", "));