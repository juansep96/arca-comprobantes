import { describe, expect, it } from 'vitest';
import { digitoVerificador, formatearCuit, limpiarCuit, tipoPersonaDeCuit, validarCuit } from '../src/index.js';

describe('CUIT', () => {
  // 30000000007 y 20000000001 son los CUIT de ejemplo de la especificación oficial del QR.
  it.each(['30000000007', '30-00000000-7', '20000000001', 30000000007])('%s es válido', (c) => {
    expect(validarCuit(c)).toBe(true);
  });

  it.each(['30000000008', '3000000000', '300000000070', 'abc', '', null, undefined])('%s es inválido', (c) => {
    expect(validarCuit(c as never)).toBe(false);
  });

  it('digitoVerificador: caso normal, resto 0 → dv 0, resto 1 → sin dígito válido', () => {
    expect(digitoVerificador('3000000000')).toBe(7); // resto 4 → 11 - 4
    expect(digitoVerificador('2000000006')).toBe(0); // suma ≡ 0 (mod 11) → dv 0
    expect(digitoVerificador('2000000001')).toBeNull(); // resto 1 → dv 10
    expect(digitoVerificador('abc')).toBeNull();
    expect(validarCuit('20000000060')).toBe(true);
  });

  it('limpia y formatea', () => {
    expect(limpiarCuit('30-00000000-7')).toBe('30000000007');
    expect(formatearCuit('30000000007')).toBe('30-00000000-7');
    expect(formatearCuit('123')).toBeNull();
  });

  it('tipo de persona por prefijo', () => {
    expect(tipoPersonaDeCuit('20000000001')).toBe('fisica');
    expect(tipoPersonaDeCuit('27000000000')).toBe('fisica');
    expect(tipoPersonaDeCuit('30000000007')).toBe('juridica');
    expect(tipoPersonaDeCuit('99000000000')).toBeNull();
  });
});
