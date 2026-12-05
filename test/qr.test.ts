import { describe, expect, it } from 'vitest';
import { QrError, armarPayloadQr, codificarQr, decodificarQr, urlQr, type QrComprobante } from '../src/index.js';

/** Ejemplo oficial de la especificación del QR de ARCA (versión 1). */
const OFICIAL: QrComprobante = {
  fecha: '2020-10-13',
  cuit: 30000000007,
  ptoVta: 10,
  tipoCmp: 1,
  nroCmp: 94,
  importe: 12100,
  moneda: 'DOL',
  ctz: 65,
  tipoDocRec: 80,
  nroDocRec: 20000000001,
  tipoCodAut: 'E',
  codAut: 70417054367476,
};

const OFICIAL_B64 =
  'eyJ2ZXIiOjEsImZlY2hhIjoiMjAyMC0xMC0xMyIsImN1aXQiOjMwMDAwMDAwMDA3LCJwdG9WdGEiOjEwLCJ0aXBvQ21wIjoxLCJucm9DbXAiOjk0LCJpbXBvcnRlIjoxMjEwMCwibW9uZWRhIjoiRE9MIiwiY3R6Ijo2NSwidGlwb0RvY1JlYyI6ODAsIm5yb0RvY1JlYyI6MjAwMDAwMDAwMDEsInRpcG9Db2RBdXQiOiJFIiwiY29kQXV0Ijo3MDQxNzA1NDM2NzQ3Nn0=';

describe('QR', () => {
  it('reproduce byte a byte el ejemplo oficial de ARCA', () => {
    expect(codificarQr(OFICIAL)).toBe(OFICIAL_B64);
  });

  it('arma la URL con el parámetro p', () => {
    expect(urlQr(OFICIAL)).toBe(`https://www.arca.gob.ar/fe/qr/?p=${OFICIAL_B64}`);
    expect(urlQr(OFICIAL, 'https://www.afip.gob.ar/fe/qr/')).toContain('https://www.afip.gob.ar/fe/qr/?p=');
  });

  it('decodifica una URL completa y el valor suelto de p', () => {
    const dec = decodificarQr(urlQr(OFICIAL));
    expect(dec).toMatchObject({ ver: 1, fecha: '2020-10-13', cuit: 30000000007, codAut: 70417054367476 });
    expect(decodificarQr(OFICIAL_B64)).toEqual(dec);
  });

  it('el receptor es opcional ("de corresponder") pero se informa en par', () => {
    const { tipoDocRec, nroDocRec, ...sinReceptor } = OFICIAL;
    void tipoDocRec; void nroDocRec;
    const p = armarPayloadQr(sinReceptor);
    expect('tipoDocRec' in p).toBe(false);
    expect(() => armarPayloadQr({ ...sinReceptor, tipoDocRec: 96 })).toThrowError(QrError);
  });

  it('respeta el orden de claves de la especificación', () => {
    expect(Object.keys(armarPayloadQr(OFICIAL))).toEqual([
      'ver', 'fecha', 'cuit', 'ptoVta', 'tipoCmp', 'nroCmp', 'importe', 'moneda', 'ctz',
      'tipoDocRec', 'nroDocRec', 'tipoCodAut', 'codAut',
    ]);
  });

  it('redondea importe a 2 decimales y ctz a 6', () => {
    const p = armarPayloadQr({ ...OFICIAL, importe: 100.005, ctz: 1.23456789 });
    expect(p.importe).toBe(100.01);
    expect(p.ctz).toBe(1.234568);
  });

  it.each([
    ['fecha mal formada', { fecha: '13/10/2020' }],
    ['fecha inexistente', { fecha: '2021-02-30' }],
    ['cuit de 10 dígitos', { cuit: 3000000000 }],
    ['ptoVta de 6 dígitos', { ptoVta: 123456 }],
    ['nroCmp de 9 dígitos', { nroCmp: 123456789 }],
    ['moneda en minúsculas', { moneda: 'pes' }],
    ['tipoCodAut inválido', { tipoCodAut: 'X' as 'E' }],
    ['CAE de 13 dígitos', { codAut: 7041705436747 }],
    ['importe negativo', { importe: -1 }],
  ])('rechaza %s', (_n, parche) => {
    expect(() => armarPayloadQr({ ...OFICIAL, ...parche })).toThrowError(QrError);
  });

  it('decodificar rechaza basura y versiones distintas de 1', () => {
    expect(() => decodificarQr('no-es-base64-json')).toThrowError(QrError);
    expect(() => decodificarQr(btoa(JSON.stringify({ ver: 2 })))).toThrowError(QrError);
  });
});
