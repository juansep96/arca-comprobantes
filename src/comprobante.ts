import { admitidasPorClase, type ClaseComprobante } from './condicion-iva.js';

export type TipoDocumentoComprobante = 'factura' | 'nota_debito' | 'nota_credito';

/** Subconjunto del catálogo `CbteTipo` de ARCA que usa la clase A/B/C. */
const CBTE: ReadonlyArray<{
  cbteTipo: number;
  clase: ClaseComprobante;
  tipo: TipoDocumentoComprobante | 'compra_bienes_usados';
}> = [
  { cbteTipo: 1, clase: 'A', tipo: 'factura' },
  { cbteTipo: 2, clase: 'A', tipo: 'nota_debito' },
  { cbteTipo: 3, clase: 'A', tipo: 'nota_credito' },
  { cbteTipo: 6, clase: 'B', tipo: 'factura' },
  { cbteTipo: 7, clase: 'B', tipo: 'nota_debito' },
  { cbteTipo: 8, clase: 'B', tipo: 'nota_credito' },
  { cbteTipo: 11, clase: 'C', tipo: 'factura' },
  { cbteTipo: 12, clase: 'C', tipo: 'nota_debito' },
  { cbteTipo: 13, clase: 'C', tipo: 'nota_credito' },
  { cbteTipo: 49, clase: '49', tipo: 'compra_bienes_usados' },
];

/**
 * Clase de un `CbteTipo`: A (1,2,3) · B (6,7,8) · C (11,12,13) · 49 (bienes usados).
 *
 * Devuelve `null` para los que la tabla de condición IVA del manual no discrimina
 * (M, E, factura de crédito MiPyME…): en ese caso no se valida la clase, sólo que el código exista.
 */
export function claseDeComprobante(cbteTipo: number): ClaseComprobante | null {
  return CBTE.find((c) => c.cbteTipo === cbteTipo)?.clase ?? null;
}

/** `CbteTipo` para una clase y tipo de documento, o `null` si no existe en el subconjunto. */
export function cbteTipoDe(clase: 'A' | 'B' | 'C', tipo: TipoDocumentoComprobante): number | null {
  return CBTE.find((c) => c.clase === clase && c.tipo === tipo)?.cbteTipo ?? null;
}

export type CondicionEmisor = 'RESPONSABLE_INSCRIPTO' | 'MONOTRIBUTO';

/**
 * Letra de comprobante que corresponde emitir, a partir de la condición del emisor y del
 * código de condición IVA del receptor.
 *
 *  - Responsable Inscripto: A si el receptor admite A, si no B.
 *  - Monotributo: siempre C.
 *
 * Devuelve `null` si el receptor no admite la letra resultante según la tabla de ARCA.
 * Otros emisores (exento, etc.) no están modelados: no se adivinan.
 */
export function letraParaEmision(
  emisor: CondicionEmisor,
  condicionReceptor: number,
): 'A' | 'B' | 'C' | null {
  const receptor = admitidasPorClase(null).find((c) => c.codigo === condicionReceptor);
  if (!receptor) return null;
  const letra: 'A' | 'B' | 'C' =
    emisor === 'MONOTRIBUTO' ? 'C' : receptor.clases.includes('A') ? 'A' : 'B';
  return receptor.clases.includes(letra) ? letra : null;
}

/** `DocTipo` de ARCA más usados (verificados en el manual de WSFEv1). */
export const DocTipo = {
  CUIT: 80,
  CUIL: 86,
  CDI: 87,
  DNI: 96,
  /** "Doc. (Otro)": consumidor final sin identificar. */
  SIN_IDENTIFICAR: 99,
} as const;
