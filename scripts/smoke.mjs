// Smoke test del bundle compilado (ESM + CJS). Corre en Node 18 en CI para respaldar `engines`.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const esm = await import('../dist/index.js');
const cjs = createRequire(import.meta.url)('../dist/index.cjs');

for (const [nombre, m] of [['esm', esm], ['cjs', cjs]]) {
  assert.equal(m.validarCuit('30-00000000-7'), true, `${nombre}: validarCuit`);
  assert.equal(m.claseDeComprobante(6), 'B', `${nombre}: claseDeComprobante`);
  assert.equal(m.resolverCondicionIva({ clase: 'B' }).codigo, 5, `${nombre}: resolverCondicionIva`);
  const url = m.urlQr({
    fecha: '2020-10-13', cuit: 30000000007, ptoVta: 10, tipoCmp: 1, nroCmp: 94, importe: 12100,
    moneda: 'DOL', ctz: 65, tipoDocRec: 80, nroDocRec: 20000000001, tipoCodAut: 'E', codAut: 70417054367476,
  });
  assert.ok(url.startsWith('https://www.arca.gob.ar/fe/qr/?p=eyJ2ZXIiOjEsImZlY2hhIjoiMjAyMC0xMC0xMyIs'), `${nombre}: urlQr`);
}
console.log(`smoke OK en Node ${process.version}`);
