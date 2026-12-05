const PESOS = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2] as const;

/** Deja sólo dígitos: "30-00000000-7" → "30000000007". */
export function limpiarCuit(cuit: string | number | null | undefined): string {
  return String(cuit ?? '').replace(/\D/g, '');
}

/** Dígito verificador esperado para los primeros 10 dígitos (módulo 11), o `null` si no hay ninguno válido. */
export function digitoVerificador(primeros10: string): number | null {
  if (!/^\d{10}$/.test(primeros10)) return null;
  let suma = 0;
  for (let i = 0; i < 10; i++) suma += Number(primeros10[i]) * PESOS[i]!;
  const dv = 11 - (suma % 11);
  if (dv === 11) return 0;
  if (dv === 10) return null; // ARCA reasigna el prefijo (23) en estos casos; no hay dígito válido con este prefijo
  return dv;
}

/** ¿Es un CUIT/CUIL de 11 dígitos con dígito verificador correcto? Acepta guiones y espacios. */
export function validarCuit(cuit: string | number | null | undefined): boolean {
  const limpio = limpiarCuit(cuit);
  if (limpio.length !== 11) return false;
  return digitoVerificador(limpio.slice(0, 10)) === Number(limpio[10]);
}

/** "30000000007" → "30-00000000-7". Devuelve `null` si no tiene 11 dígitos. */
export function formatearCuit(cuit: string | number | null | undefined): string | null {
  const l = limpiarCuit(cuit);
  return l.length === 11 ? `${l.slice(0, 2)}-${l.slice(2, 10)}-${l.slice(10)}` : null;
}

/** Persona física (20, 23, 24, 27) o jurídica (30, 33, 34) según el prefijo; `null` si es otro. */
export function tipoPersonaDeCuit(cuit: string | number | null | undefined): 'fisica' | 'juridica' | null {
  const prefijo = limpiarCuit(cuit).slice(0, 2);
  if (['20', '23', '24', '27'].includes(prefijo)) return 'fisica';
  if (['30', '33', '34'].includes(prefijo)) return 'juridica';
  return null;
}
