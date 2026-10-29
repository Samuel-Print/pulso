// Tests for HU-06 (register an establishment). Run them with: npm test
// They do not need MongoDB: the models are replaced by stubs.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

const app = require('../app');
const Establishment = require('./establishment.model');
const Category = require('./category.model');
const { validateEstablishmentRegistration, validateSalesChannels } = require('./establishment.validator');

const CATEGORY_ID = '64b7f0c2a1b2c3d4e5f60718';
const USER_ID = '64b7f0c2a1b2c3d4e5f60999';

const validBody = () => ({
  nombre: 'Panadería La Esperanza',
  nit: '900123456-7',
  descripcion: 'Panadería artesanal con pan fresco todos los días.',
  categoriaId: CATEGORY_ID,
  direccion: 'Carrera 7 # 20-15',
  barrioSector: 'Centro',
  telefono: '3001234567',
  correo: 'Contacto@Esperanza.com',
  horario: 'Lunes a sábado 6:00 a.m. - 6:00 p.m.',
  zona: 'punto_fijo',
  redesSociales: [{ red: 'Instagram', enlace: '@laesperanza' }],
  estadoAtencion: 'abierto',
  estadoNegocio: 'normal',
  canalesVenta: [{ tipo: 'presencial' }, { tipo: 'whatsapp', enlace: 'https://wa.me/573001234567' }]
});

const fieldsOf = (errors) => errors.map((e) => e.campo);

// ---------- Validator ----------

test('validator: accepts a complete registration and normalizes the data', () => {
  const { errors, data } = validateEstablishmentRegistration(validBody());
  assert.deepEqual(errors, []);
  assert.equal(data.correo, 'contacto@esperanza.com');
  assert.equal(data.nombre, 'Panadería La Esperanza');
  assert.deepEqual(data.canalesVenta, [
    { tipo: 'presencial', enlace: '', activo: true },
    { tipo: 'whatsapp', enlace: 'https://wa.me/573001234567', activo: true }
  ]);
});

test('validator: the NIT is optional', () => {
  const body = validBody();
  delete body.nit;
  const { errors, data } = validateEstablishmentRegistration(body);
  assert.deepEqual(errors, []);
  assert.equal(data.nit, undefined);
});

test('validator: reports every missing required field', () => {
  const { errors } = validateEstablishmentRegistration({});
  for (const field of [
    'nombre', 'descripcion', 'categoriaId', 'direccion', 'barrioSector', 'zona',
    'telefono', 'correo', 'horario', 'estadoAtencion', 'estadoNegocio', 'canalesVenta'
  ]) {
    assert.ok(fieldsOf(errors).includes(field), `should require ${field}`);
  }
});

test('validator: rejects invalid formats and values', () => {
  const body = {
    ...validBody(),
    nit: '12',
    telefono: 'abc',
    correo: 'not-an-email',
    categoriaId: 'xyz',
    zona: 'Volante',
    estadoAtencion: 'Medio abierto',
    estadoNegocio: 'Otro',
    canalesVenta: ['telepatia']
  };
  const { errors } = validateEstablishmentRegistration(body);
  for (const field of [
    'nit', 'telefono', 'correo', 'categoriaId', 'zona',
    'estadoAtencion', 'estadoNegocio', 'canalesVenta'
  ]) {
    assert.ok(fieldsOf(errors).includes(field), `should reject ${field}`);
  }
});

test('validator: rejects links with dangerous schemes', () => {
  const body = validBody();
  body.redesSociales = [{ red: 'Web', enlace: 'javascript:alert(1)' }];
  assert.deepEqual(fieldsOf(validateEstablishmentRegistration(body).errors), ['redesSociales']);

  body.redesSociales = [{ red: 'Web', enlace: 'https://instagram.com/laesperanza' }];
  assert.deepEqual(validateEstablishmentRegistration(body).errors, []);

  body.canalesVenta = [{ tipo: 'web', enlace: 'javascript:alert(1)' }];
  assert.deepEqual(fieldsOf(validateEstablishmentRegistration(body).errors), ['canalesVenta[0].enlace']);
});

test('validator: blocks operator injection and drops disallowed fields', () => {
  const body = {
    ...validBody(),
    nombre: { $gt: '' },
    propietarioId: 'another-user',
    activo: false
  };
  const { errors, data } = validateEstablishmentRegistration(body);
  assert.ok(fieldsOf(errors).includes('nombre'));
  assert.equal(data.propietarioId, undefined);
  assert.equal(data.activo, undefined);
});

test('validator: accepts channels as plain text and removes repeated types', () => {
  const body = validBody();
  body.canalesVenta = ['domicilios', 'domicilios', { tipo: 'domicilios' }];
  const { errors, data } = validateEstablishmentRegistration(body);
  assert.deepEqual(errors, []);
  assert.deepEqual(data.canalesVenta, [{ tipo: 'domicilios', enlace: '', activo: true }]);
});

// ---------- HU-17: link/update sales channels ----------

test('HU-17 validator: accepts multiple valid channels', () => {
  const { errors, data } = validateSalesChannels({
    canalesVenta: [
      { tipo: 'domicilios', enlace: 'https://pedidos.example.com' },
      { tipo: 'whatsapp', enlace: 'https://wa.me/573001234567' },
      { tipo: 'instagram', enlace: 'https://instagram.com/mi_negocio' },
      { tipo: 'web', enlace: 'https://mi-negocio.example.com' }
    ]
  });
  assert.deepEqual(errors, []);
  assert.equal(data.canalesVenta.length, 4);
  assert.equal(data.canalesVenta[1].activo, true);
});

test('HU-17 validator: rejects empty, invalid, repeated or malformed channels', () => {
  assert.ok(validateSalesChannels({ canalesVenta: [] }).errors.length > 0);
  assert.ok(validateSalesChannels({
    canalesVenta: [{ tipo: 'whatsapp', enlace: 'javascript:alert(1)' }]
  }).errors.length > 0);
  assert.ok(validateSalesChannels({
    canalesVenta: [
      { tipo: 'web', enlace: 'https://mi-negocio.example.com' },
      { tipo: 'web', enlace: 'https://otra.example.com' }
    ]
  }).errors.length > 0);
  assert.ok(validateSalesChannels({
    canalesVenta: [{ tipo: 'rappi', enlace: 'https://rappi.com' }]
  }).errors.length > 0);
});

// ---------- Model ----------

test('model: a validated registration builds a document with the database field names', () => {
  const { data } = validateEstablishmentRegistration(validBody());
  const doc = new Establishment({ ...data, propietarioId: USER_ID, ultimaActualizacionPulso: new Date() });
  assert.equal(doc.validateSync(), undefined);

  const plain = doc.toObject();
  assert.equal(plain.activo, true);
  assert.equal(typeof plain.barrioSector, 'string');
  assert.equal(plain.canalesVenta[0].enlace, '');
});

// ---------- Endpoint POST /api/establishments ----------

const sign = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

// Starts the app on a free port and stubs the MongoDB models
const withServer = async (t, { categoryAvailable = true, duplicate = false } = {}) => {
  const created = [];
  const categoryFilters = [];
  const original = {
    categoryExists: Category.exists,
    establishmentExists: Establishment.exists,
    establishmentCreate: Establishment.create
  };

  Category.exists = async (filter) => {
    categoryFilters.push(filter);
    return categoryAvailable ? { _id: CATEGORY_ID } : null;
  };
  Establishment.exists = () => ({
    collation: async () => (duplicate ? { _id: 'x' } : null)
  });
  Establishment.create = async (doc) => {
    created.push(doc);
    return new Establishment(doc).toJSON();
  };

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const url = `http://127.0.0.1:${server.address().port}/api/establishments`;

  t.after(() => {
    server.close();
    Category.exists = original.categoryExists;
    Establishment.exists = original.establishmentExists;
    Establishment.create = original.establishmentCreate;
  });

  const send = (body, token, raw = false) =>
    fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: raw ? body : JSON.stringify(body)
    });

  return { send, created, categoryFilters };
};

for (const role of ['SELLER', 'ADMIN']) {
  test(`endpoint: ${role} registers an establishment linked to them`, async (t) => {
    const { send, created } = await withServer(t);
    const res = await send(validBody(), sign({ id: USER_ID, role }));
    const json = await res.json();

    assert.equal(res.status, 201);
    assert.equal(json.mensaje, 'Establecimiento registrado correctamente');
    assert.equal(created[0].propietarioId, USER_ID);
    assert.equal(created[0].activo, true);
    assert.ok(created[0].ultimaActualizacionPulso instanceof Date);
    assert.equal(json.establecimiento.activo, true);
  });
}

test('endpoint: the owner comes from the token, not from the body', async (t) => {
  const { send, created } = await withServer(t);
  const body = { ...validBody(), propietarioId: '64b7f0c2a1b2c3d4e5f6aaaa' };
  const res = await send(body, sign({ id: USER_ID, role: 'SELLER' }));
  assert.equal(res.status, 201);
  assert.equal(created[0].propietarioId, USER_ID);
});

test('endpoint: no token answers 401', async (t) => {
  const { send } = await withServer(t);
  assert.equal((await send(validBody())).status, 401);
});

test('endpoint: an unauthorized role answers 403', async (t) => {
  const { send } = await withServer(t);
  const res = await send(validBody(), sign({ id: USER_ID, role: 'CITIZEN' }));
  assert.equal(res.status, 403);
});

test('endpoint: invalid data answers 400 with the list of errors', async (t) => {
  const { send, created } = await withServer(t);
  const res = await send({ nombre: 'X' }, sign({ id: USER_ID, role: 'SELLER' }));
  const json = await res.json();
  assert.equal(res.status, 400);
  assert.ok(json.errores.length > 0);
  assert.equal(created.length, 0);
});

test('endpoint: a missing or inactive category answers 400 and only active ones are searched', async (t) => {
  const { send, categoryFilters } = await withServer(t, { categoryAvailable: false });
  const res = await send(validBody(), sign({ id: USER_ID, role: 'SELLER' }));
  const json = await res.json();
  assert.equal(res.status, 400);
  assert.equal(json.errores[0].campo, 'categoriaId');
  assert.equal(categoryFilters[0].activa, true);
});

test('endpoint: a repeated name for the same owner answers 409', async (t) => {
  const { send, created } = await withServer(t, { duplicate: true });
  const res = await send(validBody(), sign({ id: USER_ID, role: 'SELLER' }));
  assert.equal(res.status, 409);
  assert.equal(created.length, 0);
});

test('endpoint: malformed JSON answers 400', async (t) => {
  const { send } = await withServer(t);
  const res = await send('{ this is not json', sign({ id: USER_ID, role: 'SELLER' }), true);
  assert.equal(res.status, 400);
});