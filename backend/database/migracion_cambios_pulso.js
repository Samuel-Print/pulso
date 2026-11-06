// =====================================================
// PULSO - Migración con TODOS los cambios pendientes
//   1. Nueva colección "recuperaciones" (recuperación de contraseña) con 3 índices
//   2. Colección "productos": nuevos campos "precio" y "fechaActualizacion"
// No modifica "usuarios" ni ninguna otra colección.
// Se puede ejecutar varias veces sin romper nada.
// IMPORTANTE: ejecutar con un usuario administrador (collMod requiere permisos de admin).
// =====================================================
db = db.getSiblingDB("pulso");

function crear(nombre, validator) {
  if (db.getCollectionNames().includes(nombre)) {
    db.runCommand({ collMod: nombre, validator: validator });
    print("~ actualizada validación de: " + nombre);
  } else {
    db.createCollection(nombre, { validator: validator });
    print("+ creada: " + nombre);
  }
}

// ---------- 1. RECUPERACIONES ----------
crear("recuperaciones", { $jsonSchema: {
  bsonType: "object",
  required: ["usuario", "codigoHash", "expiraEn"],
  properties: {
    usuario: { bsonType: "objectId" },
    codigoHash: { bsonType: "string" },
    intentos: { bsonType: "number" },
    ultimoEnvio: { bsonType: "date" },
    tokenHash: { bsonType: "string" },
    expiraEn: { bsonType: "date" }
  }
}});
db.recuperaciones.createIndex({ expiraEn: 1 }, { expireAfterSeconds: 0, name: "ttl_expiraEn" });
db.recuperaciones.createIndex({ usuario: 1 }, { unique: true, name: "unico_usuario" });
db.recuperaciones.createIndex({ tokenHash: 1 }, { sparse: true, name: "tokenHash" });

// ---------- 2. PRODUCTOS: precio y fechaActualizacion ----------
crear("productos", { $jsonSchema: {
  bsonType: "object",
  required: ["establecimientoId", "nombre", "origen", "estadoPublicacion", "activo"],
  properties: {
    establecimientoId: { bsonType: "objectId" },
    nombre: { bsonType: "string" },
    descripcion: { bsonType: "string" },
    categoria: { bsonType: "string" },
    fotos: { bsonType: "array", items: { bsonType: "string" } },
    origen: { enum: ["manual", "ia"] },
    estadoPublicacion: { enum: ["borrador", "aprobado", "publicado"] },
    activo: { bsonType: "bool" },
    fechaCreacion: { bsonType: "date" },
    precio: { bsonType: "number", minimum: 0 },          // NUEVO
    fechaActualizacion: { bsonType: "date" }              // NUEVO
  }
}});

// ---------- RESUMEN ----------
print("\nÍndices de recuperaciones:");
db.recuperaciones.getIndexes().forEach(function (i) {
  print(" - " + i.name + " " + JSON.stringify(i.key) +
        (i.expireAfterSeconds !== undefined ? " (TTL " + i.expireAfterSeconds + " s)" : "") +
        (i.unique ? " (único)" : "") + (i.sparse ? " (sparse)" : ""));
});
const props = db.getCollectionInfos({ name: "productos" })[0].options.validator.$jsonSchema.properties;
print("\nCampos nuevos en productos: precio=" + (props.precio ? "OK" : "FALTA") +
      ", fechaActualizacion=" + (props.fechaActualizacion ? "OK" : "FALTA"));