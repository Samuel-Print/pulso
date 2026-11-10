// Tests for ADM-21, VEN-22 and CLI-04 (filter establishments). Run them with: npm test
// They do not need MongoDB: the model is replaced by a stub.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

const app = require('../../app');
const Establishment = require('../establishment.model');
const { parseFilters, buildFilterQuery, toListItem } = require('./filter.utils');

const CATEGORY_ID = '64b7f0c2a1b2c3d4e5f60718';
const OTHER_CATEGORY_ID = '64b7f0c2a1b2c3d4e5f60719';

// ---------- Pure functions ----------

test('parseFilters: without parameters there are no filters and no errors', () => {
  assert.deepEqual(parseFilters({}), { errors: [], filters: {} });
  assert.deepEqual(parseFilters(undefined), { errors: [], filters: {} });
});

test('parseFilters: accepts the four filters and the categoriaId alias', () => {
  const { errors, filters } = parseFilters({
    categoriaId: CATEGORY_ID,
    zona: 'movil',
    estadoAtencion: 'abierto',
    estadoNegocio: 'solo_domicilios'
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(filters, {
    categoria: [CATEGORY_ID],
    zona: ['movil'],
    estadoAtencion: ['abierto'],
    estadoNegocio: ['solo_domicilios']
  });
});

test('parseFilters: accepts comma lists and repeated parameters, without repeats', () => {
  const { errors, filters } = parseFilters({
    zona: 'movil, punto_fijo,movil',
    estadoNegocio: ['normal', 'parcial,en_recuperacion']
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(filters.zona, ['movil', 'punto_fijo']);
  assert.deepEqual(filters.estadoNegocio, ['normal', 'parcial', 'en_recuperacion']);
});

test('parseFilters: empty values are ignored', () => {
  assert.deepEqual(parseFilters({ zona: '', estadoAtencion: ' , ' }), { errors: [], filters: {} });
});

test('parseFilters: rejects values that are not allowed and reports each field', () => {
  const { errors } = parseFilters({
    categoria: 'xyz',
    zona: 'volante',
    estadoAtencion: 'medio',
    estadoNegocio: 'otro'
  });
  assert.deepEqual(errors.map((e) => e.campo), ['categoria', 'zona', 'estadoAtencion', 'estadoNegocio']);
});

test('parseFilters: blocks operator injection (objects instead of text)', () => {
  const { errors, filters } = parseFilters({ zona: { $ne: 'movil' }, categoria: [{ $gt: '' }] });
  assert.deepEqual(errors.map((e) => e.campo), ['categoria', 'zona']);
  assert.deepEqual(filters, {});
});

test('buildFilterQuery: AND between filters, OR ($in) between values of the same filter', () => {
  const query = buildFilterQuery({
    categoria: [CATEGORY_ID],
    zona: ['movil', 'punto_fijo'],
    estadoAtencion: ['abierto']
  });
  assert.deepEqual(query, {
    activo: true,
    categoriaId: CATEGORY_ID,
    zona: { $in: ['movil', 'punto_fijo'] },
    estadoAtencion: 'abierto'
  });
});

test('buildFilterQuery: without filters only disabled establishments are left out', () => {
  assert.deepEqual(buildFilterQuery({}), { activo: true });
  assert.deepEqual(buildFilterQuery({}, { onlyActive: false }), {});
});

test('toListItem: only public data, never ownerId, email or NIT', () => {
  const item = toListItem({
    _id: 'abc',
    nombre: 'Panadería',
    categoriaId: { _id: CATEGORY_ID, nombre: 'Alimentos' },
    barrioSector: 'Centro',
    zona: 'movil',
    estadoAtencion: 'abierto',
    estadoNegocio: 'normal',
    propietarioId: 'secret-owner',
    correo: 'a@b.co',
    nit: '900123456-7'
  });
  assert.deepEqual(Object.keys(item).sort(), [
    'actualizadaEn', 'barrioSector', 'categoria', 'estadoAtencion',
    'estadoNegocio', 'id', 'nombre', 'zona'
  ]);
  assert.deepEqual(item.categoria, { id: CATEGORY_ID, nombre: 'Alimentos' });
});

// ---------- Endpoints ----------

const sign = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

const row = (over = {}) => ({
  _id: '64b7f0c2a1b2c3d4e5f60001',
  nombre: 'Panadería La Esperanza',
  categoriaId: { _id: CATEGORY_ID, nombre: 'Alimentos' },
  barrioSector: 'Centro',
  zona: 'punto_fijo',
  estadoAtencion: 'abierto',
  estadoNegocio: 'normal',
  ...over
});

// Starts the app on a free port and replaces Establishment.find with a stub that records the filter
const withServer = async (t, rows = [row()]) => {
  const calls = [];
  const originalFind = Establishment.find;

  Establishment.find = (filter) => {
    calls.push(filter);
    const chain = {
      select: () => chain,
      populate: () => chain,
      sort: () => chain,
      collation: () => chain,
      lean: async () => rows
    };
    return chain;
  };

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/api/establishments`;

  t.after(() => {
    server.close();
    Establishment.find = originalFind;
  });

  return { base, calls };
};

test('endpoint: ADMIN filters by several criteria at the same time (ADM-21)', async (t) => {
  const { base, calls } = await withServer(t);
  const token = sign({ id: '64b7f0c2a1b2c3d4e5f60999', rol: 'administrador' });

  const res = await fetch(
    `${base}/filtrar?categoria=${CATEGORY_ID}&zona=punto_fijo&estadoAtencion=abierto&estadoNegocio=normal`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.mensaje, 'Establecimientos encontrados');
  assert.equal(body.total, 1);
  assert.equal(body.establecimientos[0].categoria.nombre, 'Alimentos');
  assert.deepEqual(calls[0], {
    activo: true,
    categoriaId: CATEGORY_ID,
    zona: 'punto_fijo',
    estadoAtencion: 'abierto',
    estadoNegocio: 'normal'
  });
});

test('endpoint: SELLER can also filter (VEN-22)', async (t) => {
  const { base } = await withServer(t);
  const token = sign({ id: '64b7f0c2a1b2c3d4e5f60998', rol: 'vendedor' });

  const res = await fetch(`${base}/filtrar?zona=movil`, { headers: { Authorization: `Bearer ${token}` } });
  assert.equal(res.status, 200);
});

test('endpoint: the private route needs a token and an allowed role', async (t) => {
  const { base, calls } = await withServer(t);

  const noToken = await fetch(`${base}/filtrar?zona=movil`);
  assert.equal(noToken.status, 401);

  const wrongRole = await fetch(`${base}/filtrar?zona=movil`, {
    headers: { Authorization: `Bearer ${sign({ id: 'x', rol: 'ciudadano' })}` }
  });
  assert.equal(wrongRole.status, 403);
  assert.equal(calls.length, 0);
});

test('endpoint: the citizen filters without logging in (CLI-04)', async (t) => {
  const { base, calls } = await withServer(t);

  const res = await fetch(`${base}/publico/filtrar?zona=movil,punto_fijo&estadoNegocio=solo_domicilios`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.deepEqual(calls[0], {
    activo: true,
    zona: { $in: ['movil', 'punto_fijo'] },
    estadoNegocio: 'solo_domicilios'
  });
  assert.deepEqual(body.filtrosAplicados, {
    zona: ['movil', 'punto_fijo'],
    estadoNegocio: ['solo_domicilios']
  });
});

test('endpoint: no filters returns the general list (criterion 8)', async (t) => {
  const { base, calls } = await withServer(t, [row(), row({ _id: '64b7f0c2a1b2c3d4e5f60002', nombre: 'Zapatería' })]);

  const body = await (await fetch(`${base}/publico/filtrar`)).json();
  assert.deepEqual(calls[0], { activo: true });
  assert.equal(body.total, 2);
});

test('endpoint: no matches answers 200 with an informative message (criterion 9)', async (t) => {
  const { base } = await withServer(t, []);

  const res = await fetch(`${base}/publico/filtrar?categoria=${OTHER_CATEGORY_ID}`);
  const body = await res.json();

  assert.equal(res.status, 200);
  assert.equal(body.total, 0);
  assert.deepEqual(body.establecimientos, []);
  assert.equal(body.mensaje, 'No se encontraron establecimientos con los filtros seleccionados');
});

test('endpoint: an invalid filter answers 400 and never reaches the database', async (t) => {
  const { base, calls } = await withServer(t);

  const res = await fetch(`${base}/publico/filtrar?zona=volante&categoria=xyz`);
  const body = await res.json();

  assert.equal(res.status, 400);
  assert.deepEqual(body.errores.map((e) => e.campo), ['categoria', 'zona']);
  assert.equal(calls.length, 0);
});

test('endpoint: the response never exposes owner, email or NIT', async (t) => {
  const { base } = await withServer(t, [row({ propietarioId: 'secret', correo: 'a@b.co', nit: '1' })]);

  const text = await (await fetch(`${base}/publico/filtrar`)).text();
  assert.ok(!text.includes('propietarioId'));
  assert.ok(!text.includes('secret'));
  assert.ok(!text.includes('a@b.co'));
  assert.ok(!text.includes('"nit"'));
});