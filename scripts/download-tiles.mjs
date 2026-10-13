import https from 'https';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');

const args = process.argv.slice(2);
const getArg = (f, d) => { const i = args.indexOf(f); return i !== -1 ? Number(args[i+1]) : d; };
const DRY_RUN     = args.includes('--dry-run');
const MIN_ZOOM    = getArg('--min-zoom',    10);
const MAX_ZOOM    = getArg('--max-zoom',    16);
const QUALITY     = getArg('--quality',     72);
const CONCURRENCY = getArg('--concurrency',  4);

const OUTPUT_DIR = path.join(ROOT, 'public/tiles/osm');
const DATA_DIR   = path.join(ROOT, 'public/data');
const SERVERS = [
  'https://a.tile.openstreetmap.org',
  'https://b.tile.openstreetmap.org',
  'https://c.tile.openstreetmap.org',
];
let si = 0;
const nextServer = () => SERVERS[si++ % SERVERS.length];

const lon2tile = (lon, z) => Math.floor(((lon+180)/360)*2**z);
const lat2tile = (lat, z) => {
  const r = (lat * Math.PI) / 180;
  return Math.floor(((1 - Math.log(Math.tan(r) + 1/Math.cos(r)) / Math.PI) / 2) * 2**z);
};
const tile2lon = (x, z) => (x / 2**z) * 360 - 180;
const tile2lat = (y, z) => {
  const n = Math.PI - (2 * Math.PI * y) / 2**z;
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};
const tileBBox = (x, y, z) => [tile2lon(x,z), tile2lat(y+1,z), tile2lon(x+1,z), tile2lat(y,z)];

function getRings(geom) {
  if (!geom) return [];
  if (geom.type === 'Polygon') return [geom.coordinates[0]];
  if (geom.type === 'MultiPolygon') return geom.coordinates.map(p => p[0]);
  if (geom.type === 'GeometryCollection') return geom.geometries.flatMap(getRings);
  return [];
}

function bboxIntersects(a, b) {
  return a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
}

function pointInPoly(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}

function tileIntersects(x, y, z, rings, bb) {
  const [w, s, e, n] = tileBBox(x, y, z);
  if (!bboxIntersects([w,s,e,n], bb)) return false;
  const pts = [[w,s],[w,n],[e,s],[e,n],[(w+e)/2,(s+n)/2]];
  for (const ring of rings) {
    for (const [px,py] of pts) if (pointInPoly(px, py, ring)) return true;
    for (const [vx,vy] of ring) if (vx>=w && vx<=e && vy>=s && vy<=n) return true;
  }
  return false;
}

function fetchTile(z, x, y) {
  return new Promise((resolve, reject) => {
    const url = nextServer() + '/' + z + '/' + x + '/' + y + '.png';
    https.get(url, {
      headers: { 'User-Agent': 'WaterSync/1.0 offline-tiles (humanitarian Gaza water)' },
      timeout: 15000,
    }, res => {
      if (res.statusCode === 404) return resolve(null);
      if (res.statusCode !== 200) return reject(new Error('HTTP ' + res.statusCode));
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject).on('timeout', function() { this.destroy(); reject(new Error('Timeout')); });
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const stats = { total: 0, done: 0, skipped: 0, errors: 0, bytes: 0 };

function printProgress(z, x, y, size) {
  const fin = stats.done + stats.skipped + stats.errors;
  const pct = stats.total ? Math.round(fin / stats.total * 100) : 0;
  const mb  = (stats.bytes / 1024 / 1024).toFixed(1);
  process.stdout.write(
    '\r[' + String(pct).padStart(3) + '%] done:' + stats.done +
    ' skip:' + stats.skipped + ' err:' + stats.errors +
    ' | ' + mb + 'MB | z' + z + '/' + x + '/' + y +
    (size ? ' (' + size + 'B)' : '') + '   '
  );
}

async function main() {
  let sharp;
  try { const m = await import('sharp'); sharp = m.default; }
  catch { console.error('\nsharp not found. Run: pnpm add -D sharp\n'); process.exit(1); }

  console.log('Loading Gaza boundary from GeoJSON...');
  let allRings = [], gazaBBox = [34.2, 31.2, 34.6, 31.6];

  for (const fp of [
    path.join(DATA_DIR, 'governorates.json'),
    path.join(DATA_DIR, 'buffer_zone.json'),
  ]) {
    if (!fs.existsSync(fp)) continue;
    const gj = JSON.parse(fs.readFileSync(fp, 'utf8'));
    const features = gj.features ?? (gj.type === 'Feature' ? [gj] : []);
    for (const f of features) allRings.push(...getRings(f.geometry));
  }

  if (allRings.length) {
    const lons = allRings.flat().map(c => c[0]);
    const lats = allRings.flat().map(c => c[1]);
    gazaBBox = [
      Math.min(...lons) - 0.01, Math.min(...lats) - 0.01,
      Math.max(...lons) + 0.01, Math.max(...lats) + 0.01,
    ];
    console.log('Loaded ' + allRings.length + ' rings | bbox: [' + gazaBBox.map(v => v.toFixed(4)).join(', ') + ']');
  } else {
    console.log('No boundary files found, using default Gaza bbox');
  }

  console.log('\nCollecting tiles for zoom ' + MIN_ZOOM + '-' + MAX_ZOOM + '...');
  const tiles = [];
  for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
    const x0 = lon2tile(gazaBBox[0], z), x1 = lon2tile(gazaBBox[2], z);
    const y0 = lat2tile(gazaBBox[3], z), y1 = lat2tile(gazaBBox[1], z);
    let zc = 0;
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      tiles.push({ z, x, y }); zc++;
    }
    console.log('  z' + z + ': ' + zc + ' tiles');
  }

  stats.total = tiles.length;
  console.log('\nTotal: ' + tiles.length + ' tiles');
  if (DRY_RUN) { console.log('Dry run done.'); return; }

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  console.log('Downloading (concurrency=' + CONCURRENCY + ', quality=' + QUALITY + ')...\n');

  async function processTile({ z, x, y }) {
    const outPath = path.join(OUTPUT_DIR, String(z), String(x), y + '.webp');
    if (fs.existsSync(outPath)) { stats.skipped++; printProgress(z, x, y, null); return; }
    await sleep(80 + Math.random() * 50);
    try {
      const png = await fetchTile(z, x, y);
      if (!png) { stats.skipped++; printProgress(z, x, y, null); return; }
      const webp = await sharp(png).webp({ quality: QUALITY, effort: 6, smartSubsample: true }).toBuffer();
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, webp);
      stats.done++; stats.bytes += webp.length;
      printProgress(z, x, y, webp.length);
    } catch (e) { stats.errors++; }
  }

  for (let i = 0; i < tiles.length; i += CONCURRENCY)
    await Promise.all(tiles.slice(i, i + CONCURRENCY).map(processTile));

  let totalSize = 0;
  const calcSize = dir => {
    if (!fs.existsSync(dir)) return;
    for (const f of fs.readdirSync(dir)) {
      const fp = path.join(dir, f);
      fs.statSync(fp).isDirectory() ? calcSize(fp) : (totalSize += fs.statSync(fp).size);
    }
  };
  calcSize(OUTPUT_DIR);

  console.log('\n\nDone!');
  console.log('  Downloaded : ' + stats.done);
  console.log('  Skipped    : ' + stats.skipped);
  console.log('  Errors     : ' + stats.errors);
  console.log('  Total size : ' + (totalSize / 1024 / 1024).toFixed(1) + ' MB');
  console.log('  Output     : ' + OUTPUT_DIR);
  console.log('\nSet baseMapSource to offline in the app to use these tiles.');
}

main().catch(e => { console.error('\n', e.message); process.exit(1); });
