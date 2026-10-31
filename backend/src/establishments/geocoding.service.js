// Converts an address into coordinates using Nominatim (OpenStreetMap).
// No account or API key needed. Policy: https://operations.osmfoundation.org/policies/nominatim/
//   - Own User-Agent that identifies the app (taken from .env)
//   - At most 1 request per second
//   - Cache repeated results
//   - Show the OpenStreetMap attribution on the map (Leaflet already does)

const URL_BASE = 'https://nominatim.openstreetmap.org/search';
const USER_AGENT = process.env.GEOCODER_USER_AGENT || 'PULSO-CIAF/1.0';
const INTERVALO_MS = 1100; // slightly more than 1 s between requests

const cache = new Map(); // addresses already queried
let ultimoTurno = 0;     // enforces the 1 request per second limit

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Lowercase and without accents, to compare texts
const normalizar = (t = '') => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Municipalities of the metropolitan area. If the neighborhood/sector is one of them, the address
// is searched in that municipality and not in Pereira (Dosquebradas is NOT a neighborhood of Pereira).
const MUNICIPIOS = ['Dosquebradas', 'Santa Rosa de Cabal', 'La Virginia'];

const detectarMunicipio = (barrioSector) =>
  MUNICIPIOS.find((m) => normalizar(barrioSector).includes(normalizar(m))) || 'Pereira';

// Queries to try, from the most specific to the least specific (no duplicates)
const construirConsultas = ({ direccion, barrioSector }) => {
  const municipio = detectarMunicipio(barrioSector);
  const barrioEsMunicipio = normalizar(barrioSector) === normalizar(municipio);
  const lugar = ['Risaralda', 'Colombia'];

  return [
    [direccion, barrioEsMunicipio ? null : barrioSector, municipio, ...lugar],
    [direccion, municipio, ...lugar]
  ]
    .map((partes) => partes.filter(Boolean).join(', '))
    .filter((c, i, todas) => todas.indexOf(c) === i);
};

// One query to Nominatim, respecting 1 request per second. Returns { lat, lng } or null.
const consultar = async (consulta) => {
  if (cache.has(consulta)) return cache.get(consulta);

  // Reserve a turn so two simultaneous registrations do not exceed the limit
  const ahora = Date.now();
  const turno = Math.max(ahora, ultimoTurno + INTERVALO_MS);
  ultimoTurno = turno;
  await esperar(turno - ahora);

  const params = new URLSearchParams({ q: consulta, format: 'jsonv2', limit: '1', countrycodes: 'co' });
  const respuesta = await fetch(`${URL_BASE}?${params}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(5000)
  });

  if (!respuesta.ok) {
    console.warn(`Geocodificación: Nominatim respondió ${respuesta.status} para "${consulta}"`);
    return null;
  }

  const [resultado] = await respuesta.json();
  if (!resultado) return null;

  const lat = Number(resultado.lat);
  const lng = Number(resultado.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const punto = { lat, lng };
  cache.set(consulta, punto);
  return punto;
};

// Returns { lat, lng }, or null if the address is not found or the service fails.
// It never throws: an external failure must not prevent registering the establishment.
const geocodificar = async (establecimiento) => {
  const consultas = construirConsultas(establecimiento);

  try {
    for (const consulta of consultas) {
      const punto = await consultar(consulta);
      if (punto) return punto;
    }
    console.warn(`Geocodificación: sin resultados para ${JSON.stringify(consultas)}`);
    return null;
  } catch (error) {
    console.warn('Geocodificación no disponible:', error.message);
    return null;
  }
};

module.exports = { geocodificar };