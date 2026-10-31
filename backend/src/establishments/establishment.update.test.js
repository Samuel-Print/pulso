// Tests for ADM-14 and VEN-15 (edit an establishment). Run them with: npm test
// They do not need MongoDB: the model methods are replaced by stubs.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

const app = require('../app');
const Establishment = require('./establishment.model');
const Category = require('./category.model');
const { validateEstablishmentUpdate } = require('./establishment.validator');

const CATEGORY_ID = '64b7f0c2a1b2c3d4e5f60718';
const OTHER_CATEGORY_ID = '64b7f0c2a1b2c3d4e5f60719';
const USER_ID = '64b7f0c2a1b2c3d4e5f60999';
const ESTABLISHMENT_ID = '64b7f0c2a1b2c3d4e5f60aaa';

const storedData = () => ({
  propietarioId: USER_ID,
  nombre: 'Panadería La Esperanza',
  descripcion: 'Panadería artesanal con pan fresco todos los días.',
  categoriaId: CATEGORY_ID,
  direccion: 'Carrera 7 # 20-15',
  barrioSector: 'Centro',
  zona: 'punto_fijo',
  telefono: '3001234567',
  correo: 'contacto@esperanza.com',
  horario: 'Lunes a sábado 6:00 a.m. - 6:00 p.m.',
  redesSociales: [],
  estadoAtencion: 'abierto',
  estadoNegocio: 'normal',
  canalesVenta: [{ tipo: 'whatsapp', enlace: 'https://wa.me/573001234567', activo: true }],
  activo: true
});

const sign = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

// Starts the app on a free port with the model methods stubbed
const withServer = async (t, { found = true, categoryAvailable = true, duplicate = false } = {}) => {
  const filters = [];
  const saved = [];
  const original = {
    findOne: Establishment.findOne,
    exists: Establishment.exists,
    save: Establishment.prototype.save,
    categoryExists: Category.exists
  };

  Establishment.findOne = async (filter) => {
    filters.push(filter);
    return found ? new Establishment({ _id: ESTABLISHMENT_ID, ...storedData() }) : null;
  };
  Establishment.exists = () => ({ collation: async () => (duplicate ? { _id: 'x' } : null) });
  Establishment.prototype.save = async function save() {
    saved.push(this);
    return this;
  };
  Category.exists = async () => (categoryAvailable ? { _id: CATEGORY_ID } : null);

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api/establishments/propios`;

  t.after(() => {
    server.close();
    Establishment.findOne = original.findOne;
    Establishment.exists = original.exists;
    Establishment.prototype.save = original.save;
    Category.exists = original.categoryExists;
  });

  const send = (body, { token, id = ESTABLISHMENT_ID, method = 'PATCH' } = {}) =>
    fetch(`${base}/${id}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: JSON.stringify(body)
    });

  return { send, filters, saved };
};

const seller = () => sign({ id: USER_ID, rol: 'vendedor' });

// ---------- Validator ----------

test('update validator: only the sent fields are returned, clean', () => {
  const { errors, data, sent } = validateEstablishmentUpdate(
    { telefono: ' 3109876543 ', correo: 'NUEVO@Correo.com', propietarioId: 'x', activo: false },
    storedData()
  );
  assert.deepEqual(errors, []);
  assert.deepEqual(sent, ['telefono', 'correo']);
  assert.deepEqual(data, { telefono: '3109876543', correo: 'nuevo@correo.com' });
});

test('update validator: rejects invalid values of the sent fields only', () => {
  const { errors } = validateEstablishmentUpdate({ telefono: 'abc', zona: 'otra' }, {
    ...storedData(),
    descripcion: 'corta'
  });
  assert.deepEqual(errors.map((e) => e.campo).sort(), ['telefono', 'zona']);
});

test('update validator: a required field cannot be emptied', () => {
  const { errors } = validateEstablishmentUpdate({ nombre: '', horario: null }, storedData());
  assert.deepEqual(errors.map((e) => e.campo).sort(), ['horario', 'nombre']);
});

test('update validator: an empty body asks for at least one field', () => {
  const { errors } = validateEstablishmentUpdate({}, storedData());
  assert.equal(errors[0].campo, 'general');
});

// ---------- Endpoint ----------

for (const rol of ['vendedor', 'administrador']) {
  test(`endpoint: ${rol} edits their own establishment`, async (t) => {
    const { send, filters, saved } = await withServer(t);
    const res = await send({ telefono: '3109876543' }, { token: sign({ id: USER_ID, rol }) });
    const json = await res.json();

    assert.equal(res.status, 200);
    assert.equal(json.mensaje, 'Establecimiento actualizado correctamente');
    assert.deepEqual(json.camposActualizados, ['telefono']);
    assert.equal(json.establecimiento.telefono, '3109876543');
    assert.equal(json.establecimiento.nombre, 'Panadería La Esperanza');
    assert.deepEqual(filters[0], { _id: ESTABLISHMENT_ID, propietarioId: USER_ID });
    assert.equal(saved.length, 1);
  });
}

test('endpoint: PUT works like PATCH', async (t) => {
  const { send } = await withServer(t);
  const res = await send({ horario: 'Todos los días 7:00 a.m. - 5:00 p.m.' }, { token: seller(), method: 'PUT' });
  assert.equal(res.status, 200);
});

test('endpoint: changing the business status refreshes the pulso date', async (t) => {
  const { send, saved } = await withServer(t);
  const res = await send({ estadoNegocio: 'cerrado_temporalmente' }, { token: seller() });
  assert.equal(res.status, 200);
  assert.ok(saved[0].ultimaActualizacionPulso instanceof Date);
});

test('endpoint: editing channels keeps the link of a platform that was already linked', async (t) => {
  const { send } = await withServer(t);
  const res = await send({ canalesVenta: ['whatsapp', 'presencial'] }, { token: seller() });
  const json = await res.json();

  assert.equal(res.status, 200);
  const whatsapp = json.establecimiento.canalesVenta.find((c) => c.tipo === 'whatsapp');
  assert.equal(whatsapp.enlace, 'https://wa.me/573001234567');
  assert.equal(json.establecimiento.canalesVenta.length, 2);
});

test('endpoint: owner and active flag cannot be changed through the body', async (t) => {
  const { send } = await withServer(t);
  const res = await send(
    { telefono: '3109876543', propietarioId: '64b7f0c2a1b2c3d4e5f60000', activo: false },
    { token: seller() }
  );
  const json = await res.json();

  assert.equal(res.status, 200);
  assert.equal(json.establecimiento.propietarioId, USER_ID);
  assert.equal(json.establecimiento.activo, true);
});

test('endpoint: no token answers 401', async (t) => {
  const { send } = await withServer(t);
  assert.equal((await send({ telefono: '3109876543' })).status, 401);
});

test('endpoint: an unauthorized role answers 403', async (t) => {
  const { send } = await withServer(t);
  const res = await send({ telefono: '3109876543' }, { token: sign({ id: USER_ID, rol: 'cliente' }) });
  assert.equal(res.status, 403);
});

test('endpoint: an invalid id answers 400', async (t) => {
  const { send } = await withServer(t);
  assert.equal((await send({ telefono: '3109876543' }, { token: seller(), id: 'abc' })).status, 400);
});

test('endpoint: someone else’s or a missing establishment answers 404', async (t) => {
  const { send } = await withServer(t, { found: false });
  assert.equal((await send({ telefono: '3109876543' }, { token: seller() })).status, 404);
});

test('endpoint: invalid data answers 400 with the list of errors', async (t) => {
  const { send, saved } = await withServer(t);
  const res = await send({ correo: 'no-es-correo' }, { token: seller() });
  const json = await res.json();

  assert.equal(res.status, 400);
  assert.equal(json.errores[0].campo, 'correo');
  assert.equal(saved.length, 0);
});

test('endpoint: an unavailable category answers 400', async (t) => {
  const { send } = await withServer(t, { categoryAvailable: false });
  const res = await send({ categoriaId: OTHER_CATEGORY_ID }, { token: seller() });
  const json = await res.json();

  assert.equal(res.status, 400);
  assert.equal(json.errores[0].campo, 'categoriaId');
});

test('endpoint: a name already used by another establishment of the owner answers 409', async (t) => {
  const { send } = await withServer(t, { duplicate: true });
  const res = await send({ nombre: 'Otra panadería' }, { token: seller() });
  assert.equal(res.status, 409);
});
