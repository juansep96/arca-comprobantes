import { describe, expect, it } from 'vitest';
import { cbteTipoDe, claseDeComprobante, letraParaEmision } from '../src/index.js';

describe('claseDeComprobante', () => {
  it.each([
    [1, 'A'], [2, 'A'], [3, 'A'],
    [6, 'B'], [7, 'B'], [8, 'B'],
    [11, 'C'], [12, 'C'], [13, 'C'],
    [49, '49'],
  ])('%i → %s', (cbte, clase) => {
    expect(claseDeComprobante(cbte)).toBe(clase);
  });

  it('M y desconocidos → null (el manual no los tabula)', () => {
    expect(claseDeComprobante(51)).toBeNull();
    expect(claseDeComprobante(999)).toBeNull();
  });
});

describe('cbteTipoDe', () => {
  it('arma el CbteTipo', () => {
    expect(cbteTipoDe('A', 'factura')).toBe(1);
    expect(cbteTipoDe('B', 'nota_credito')).toBe(8);
    expect(cbteTipoDe('C', 'nota_debito')).toBe(12);
  });
});

describe('letraParaEmision', () => {
  it('RI → RI = A; RI → monotributo = A; RI → consumidor final = B', () => {
    expect(letraParaEmision('RESPONSABLE_INSCRIPTO', 1)).toBe('A');
    expect(letraParaEmision('RESPONSABLE_INSCRIPTO', 6)).toBe('A');
    expect(letraParaEmision('RESPONSABLE_INSCRIPTO', 5)).toBe('B');
    expect(letraParaEmision('RESPONSABLE_INSCRIPTO', 4)).toBe('B');
  });

  it('monotributo siempre C (todos los receptores de la tabla admiten C)', () => {
    for (const cod of [1, 4, 5, 6, 7, 8, 9, 10, 13, 15, 16]) {
      expect(letraParaEmision('MONOTRIBUTO', cod)).toBe('C');
    }
  });

  it('receptor desconocido → null', () => {
    expect(letraParaEmision('RESPONSABLE_INSCRIPTO', 2)).toBeNull();
  });
});
