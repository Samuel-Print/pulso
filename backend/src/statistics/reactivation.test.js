// Tests for the reactivation data. Run them with: npm test
// They do not need MongoDB: the aggregation is replaced by a stub.
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-secret';

const app = require('../app');
const Establishment = require('../establishments/establishment.model');
const { buildReactivation, TOP_NEIGHBORHOODS } = require('./reactivation.service');

const row = (barrio, estado, total, nombre = barrio) => ({ _id: { barrio: barrio.toLowerCase(), estado }, nombre, total });

test('buildReactivation: groups the statuses into closed, in recovery and active', () => {
  const result = buildReactivation([
    row('Centro', 'cerrado_temporalmente', 4),
    row('Centro', 'en_recuperacion', 2),
    row('Centro', 'normal', 3),
    row('Centro', 'parcial', 1),
    row('Centro', 'solo_domicilios', 2)
  ]);

  assert.deepEqual(result.barrios, [{ nombre: 'Centro', cerrados: 4, enRecuperacion: 2, activos: 6 }]);
  assert.deepEqual(result.totales, { cerrados: 4, enRecuperacion: 2, activos: 6, registrados: 12 });
});

test('buildReactivation: ignores unknown statuses and rows without neighborhood', () => {
  const result = buildReactivation([
    row('Centro', 'normal', 2),
    row('Centro', 'desconocido', 9),
    { _id: { barrio: '', estado: 'normal' }, nombre: '', total: 5 }
  ]);

  assert.equal(result.totales.registrados, 2);
});

test('buildReactivation: orders neighborhoods by size and adds the rest into one group', () => {
  const rows = Array.from({ length: TOP_NEIGHBORHOODS + 2 }, (_, i) => row(`Barrio ${i}`, 'normal', i + 1));
  const result = buildReactivation(rows);

  assert.equal(result.barrios.length, TOP_NEIGHBORHOODS + 1);
  assert.equal(result.barrios[0].nombre, `Barrio ${TOP_NEIGHBORHOODS + 1}`);

  const last = result.barrios.at(-1);
  assert.equal(last.agrupado, true);
  assert.equal(last.activos, 1 + 2);
  assert.equal(result.totales.registrados, rows.reduce((sum, item) => sum + item.total, 0));
});

test('buildReactivation: with no rows every figure is zero', () => {
  const result = buildReactivation([]);
  assert.deepEqual(result.barrios, []);
  assert.deepEqual(result.totales, { cerrados: 0, enRecuperacion: 0, activos: 0, registrados: 0 });
});

// ---------- Endpoint GET /api/statistics/reactivation ----------

const sign = (payload) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

// Starts the app on a free port and stubs the aggregation of the establishments
const withServer = async (t, rows = []) => {
  const original = Establishment.aggregate;
  Establishment.aggregate = async () => rows;

  const server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  t.after(() => {
    Establishment.aggregate = original;
    server.close();
  });

  return `http://127.0.0.1:${server.address().port}/api/statistics/reactivation`;
};

test('endpoint: an administrator gets the neighborhoods', async (t) => {
  const url = await withServer(t, [row('Centro', 'cerrado_temporalmente', 3), row('Centro', 'normal', 2)]);
  const response = await fetch(url, { headers: { Authorization: `Bearer ${sign({ rol: 'administrador' })}` } });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.totales.registrados, 5);
  assert.equal(body.barrios[0].nombre, 'Centro');
});

test('endpoint: a seller is rejected and a missing token is unauthorized', async (t) => {
  const url = await withServer(t);

  const seller = await fetch(url, { headers: { Authorization: `Bearer ${sign({ rol: 'vendedor' })}` } });
  assert.equal(seller.status, 403);

  const anonymous = await fetch(url);
  assert.equal(anonymous.status, 401);
});
