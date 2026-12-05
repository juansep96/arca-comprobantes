import { describe, expect, it } from 'vitest';
import {
  CONDICIONES_IVA,
  CondicionIva,
  CondicionIvaError,
  ErrorArca,
  admitidasPorClase,
  codigoPorNombre,
  esValidaParaClase,
  resolverCondicionIva,
} from '../src/index.js';

describe('tabla de condición IVA (manual ARCA)', () => {
  it('tiene los 11 códigos del manual', () => {
    expect(CONDICIONES_IVA.map((c) => c.codigo)).toEqual([1, 4, 5, 6, 7, 8, 9, 10, 13, 15, 16]);
  });

  it('Consumidor Final admite B, C y 49 pero no A', () => {
    expect(esValidaParaClase(5, 'B')).toBe(true);
    expect(esValidaParaClase(5, 'C')).toBe(true);
    expect(esValidaParaClase(5, '49')).toBe(true);
    expect(esValidaParaClase(5, 'A')).toBe(false);
  });

  it('Responsable Inscripto y Monotributo admiten A y C, no B', () => {
    for (const cod of [1, 6, 13, 16]) {
      expect(esValidaParaClase(cod, 'A')).toBe(true);
      expect(esValidaParaClase(cod, 'C')).toBe(true);
      expect(esValidaParaClase(cod, 'B')).toBe(false);
    }
  });

  it('un código inexistente nunca es válido; clase null sólo exige que exista', () => {
    expect(esValidaParaClase(2, 'B')).toBe(false);
    expect(esValidaParaClase(5, null)).toBe(true);
    expect(esValidaParaClase(99, null)).toBe(false);
  });

  it('admitidasPorClase(A) lista sólo los que admiten A', () => {
    expect(admitidasPorClase('A').map((c) => c.codigo)).toEqual([1, 6, 13, 16]);
  });
});

describe('codigoPorNombre', () => {
  it.each([
    ['Responsable Inscripto', 1],
    ['  IVA Responsable   Inscripto ', 1],
    ['Resp. Inscripto', 1],
    ['Monotributista', 6],
    ['Monotributista Social', 13],
    ['CONSUMIDOR FINAL', 5],
    ['IVA Liberado – Ley N° 19.640', 10],
    ['Exento', 4],
  ])('%s → %i', (nombre, codigo) => {
    expect(codigoPorNombre(nombre)).toBe(codigo);
  });

  it('devuelve null si no lo reconoce', () => {
    expect(codigoPorNombre('algo raro')).toBeNull();
    expect(codigoPorNombre(null)).toBeNull();
  });
});

describe('resolverCondicionIva', () => {
  it('clase B sin datos ni receptor → Consumidor Final por default', () => {
    expect(resolverCondicionIva({ clase: 'B' })).toEqual({ codigo: 5, origen: 'default-consumidor-final' });
    expect(resolverCondicionIva({ clase: 'C' }).codigo).toBe(CondicionIva.CONSUMIDOR_FINAL);
  });

  it('clase B con receptor identificado pero sin condición NO adivina', () => {
    expect(() => resolverCondicionIva({ clase: 'B', receptorIdentificado: true })).toThrowError(CondicionIvaError);
  });

  it('clase A sin datos frena con error 10246', () => {
    try {
      resolverCondicionIva({ clase: 'A' });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(CondicionIvaError);
      expect((e as CondicionIvaError).motivo).toBe('FALTA');
      expect((e as CondicionIvaError).codigoArca).toBe(ErrorArca.CONDICION_IVA_OBLIGATORIA);
    }
  });

  it('el código explícito gana sobre el nombre', () => {
    expect(resolverCondicionIva({ clase: 'A', codigo: 6, nombre: 'Responsable Inscripto' })).toEqual({
      codigo: 6,
      origen: 'codigo',
    });
  });

  it('resuelve por nombre', () => {
    expect(resolverCondicionIva({ clase: 'A', nombre: 'Responsable Inscripto' })).toEqual({
      codigo: 1,
      origen: 'nombre',
    });
  });

  it('Consumidor Final en clase A → 10243 con la lista de admitidas', () => {
    try {
      resolverCondicionIva({ clase: 'A', codigo: 5 });
      expect.unreachable();
    } catch (e) {
      const err = e as CondicionIvaError;
      expect(err.motivo).toBe('INVALIDA_PARA_CLASE');
      expect(err.codigoArca).toBe(10243);
      expect(err.message).toContain('IVA Responsable Inscripto');
    }
  });

  it('código desconocido → 10242', () => {
    try {
      resolverCondicionIva({ clase: 'B', codigo: 2 });
      expect.unreachable();
    } catch (e) {
      expect((e as CondicionIvaError).codigoArca).toBe(10242);
    }
  });

  it('clase no tabulada (null): acepta cualquier código existente', () => {
    expect(resolverCondicionIva({ clase: null, codigo: 1 }).codigo).toBe(1);
  });
});
