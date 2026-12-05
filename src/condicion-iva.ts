/**
 * Condición frente al IVA del receptor — campo `CondicionIVAReceptorId`
 * del web service de facturación electrónica de ARCA (RG 5.616).
 *
 * La matriz de validez por clase sale del "Manual para el desarrollador" de
 * ARCA (WSFEv1), sección "Condición Frente al IVA del receptor".
 */

/** Clase del comprobante, tal como la agrupa la tabla del manual. */
export type ClaseComprobante = 'A' | 'B' | 'C' | '49';

export const CondicionIva = {
  RESPONSABLE_INSCRIPTO: 1,
  SUJETO_EXENTO: 4,
  CONSUMIDOR_FINAL: 5,
  RESPONSABLE_MONOTRIBUTO: 6,
  SUJETO_NO_CATEGORIZADO: 7,
  PROVEEDOR_EXTERIOR: 8,
  CLIENTE_EXTERIOR: 9,
  IVA_LIBERADO_LEY_19640: 10,
  MONOTRIBUTISTA_SOCIAL: 13,
  IVA_NO_ALCANZADO: 15,
  MONOTRIBUTO_TRABAJADOR_INDEPENDIENTE_PROMOVIDO: 16,
} as const;

export type CodigoCondicionIva = (typeof CondicionIva)[keyof typeof CondicionIva];

export interface InfoCondicionIva {
  readonly codigo: CodigoCondicionIva;
  readonly descripcion: string;
  /** Clases de comprobante en las que ARCA acepta este código (la A incluye "A con leyenda"). */
  readonly clases: readonly ClaseComprobante[];
}

/** Tabla del manual de ARCA: código → descripción → clases admitidas. */
export const CONDICIONES_IVA: readonly InfoCondicionIva[] = [
  { codigo: 1, descripcion: 'IVA Responsable Inscripto', clases: ['A', 'C'] },
  { codigo: 4, descripcion: 'IVA Sujeto Exento', clases: ['B', 'C'] },
  { codigo: 5, descripcion: 'Consumidor Final', clases: ['B', 'C', '49'] },
  { codigo: 6, descripcion: 'Responsable Monotributo', clases: ['A', 'C'] },
  { codigo: 7, descripcion: 'Sujeto No Categorizado', clases: ['B', 'C'] },
  { codigo: 8, descripcion: 'Proveedor del Exterior', clases: ['B', 'C'] },
  { codigo: 9, descripcion: 'Cliente del Exterior', clases: ['B', 'C'] },
  { codigo: 10, descripcion: 'IVA Liberado – Ley N° 19.640', clases: ['B', 'C'] },
  { codigo: 13, descripcion: 'Monotributista Social', clases: ['A', 'C'] },
  { codigo: 15, descripcion: 'IVA No Alcanzado', clases: ['B', 'C'] },
  {
    codigo: 16,
    descripcion: 'Monotributo Trabajador Independiente Promovido',
    clases: ['A', 'C'],
  },
];

const POR_CODIGO = new Map<number, InfoCondicionIva>(CONDICIONES_IVA.map((c) => [c.codigo, c]));

/** Códigos de error de ARCA relacionados con este campo. */
export const ErrorArca = {
  /** El valor informado no es uno permitido. */
  CONDICION_IVA_NO_PERMITIDA: 10242,
  /** El valor no es válido para la clase de comprobante informada. */
  CONDICION_IVA_INVALIDA_PARA_CLASE: 10243,
  /** El campo es obligatorio (RG 5.616) y no se informó. */
  CONDICION_IVA_OBLIGATORIA: 10246,
} as const;

export type MotivoError = 'FALTA' | 'DESCONOCIDA' | 'INVALIDA_PARA_CLASE';

/** Error de resolución/validación. `codigoArca` es el error que devolvería ARCA. */
export class CondicionIvaError extends Error {
  readonly motivo: MotivoError;
  readonly codigoArca: number;

  constructor(motivo: MotivoError, mensaje: string) {
    super(mensaje);
    this.name = 'CondicionIvaError';
    this.motivo = motivo;
    this.codigoArca =
      motivo === 'FALTA'
        ? ErrorArca.CONDICION_IVA_OBLIGATORIA
        : motivo === 'DESCONOCIDA'
          ? ErrorArca.CONDICION_IVA_NO_PERMITIDA
          : ErrorArca.CONDICION_IVA_INVALIDA_PARA_CLASE;
  }
}

export function esCodigoValido(codigo: number): codigo is CodigoCondicionIva {
  return POR_CODIGO.has(codigo);
}

export function descripcionCondicionIva(codigo: number): string {
  return POR_CODIGO.get(codigo)?.descripcion ?? `código ${codigo}`;
}

/**
 * ¿ARCA acepta este código en un comprobante de esa clase?
 * Con `clase === null` (clase no tabulada, ej. M o E) sólo se verifica que el código exista.
 */
export function esValidaParaClase(codigo: number, clase: ClaseComprobante | null): boolean {
  const info = POR_CODIGO.get(codigo);
  if (!info) return false;
  if (clase === null) return true;
  return info.clases.includes(clase);
}

/** Condiciones admitidas por una clase (todas si `clase` es null). */
export function admitidasPorClase(clase: ClaseComprobante | null): InfoCondicionIva[] {
  return CONDICIONES_IVA.filter((c) => clase === null || c.clases.includes(clase));
}

/** minúsculas, sin acentos, espacios colapsados. */
export function normalizarNombre(texto: string | null | undefined): string {
  return (texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[\u00b0\u00ba]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const POR_NOMBRE: Record<string, CodigoCondicionIva> = {
  'responsable inscripto': 1,
  'iva responsable inscripto': 1,
  'iva sujeto exento': 4,
  exento: 4,
  'iva exento': 4,
  'consumidor final': 5,
  'responsable monotributo': 6,
  monotributo: 6,
  monotributista: 6,
  'sujeto no categorizado': 7,
  'no categorizado': 7,
  'no inscripto': 7,
  'proveedor del exterior': 8,
  'cliente del exterior': 9,
  'iva liberado': 10,
  'iva liberado - ley n 19.640': 10,
  'ley 19640': 10,
  'monotributista social': 13,
  'iva no alcanzado': 15,
  'no alcanzado': 15,
  'monotributo trabajador independiente promovido': 16,
};

/**
 * Traduce el nombre con el que un sistema suele guardar al tipo de responsable
 * ("Monotributista", "Resp. Inscripto"…) al código de ARCA. `null` si no lo reconoce.
 */
export function codigoPorNombre(nombre: string | null | undefined): CodigoCondicionIva | null {
  const clave = normalizarNombre(nombre).replace(/^resp\.? /, 'responsable ');
  return POR_NOMBRE[clave] ?? null;
}

export interface ResolverCondicionIvaInput {
  /** Clase del comprobante a emitir (ver `claseDeComprobante`). `null` si no está tabulada. */
  clase: ClaseComprobante | null;
  /** Código ya conocido (por ejemplo, el que mandó el cliente de la API). Tiene prioridad. */
  codigo?: number | null;
  /** Nombre del tipo de responsable del cliente, si no hay código. */
  nombre?: string | null;
  /** ¿Hay un receptor identificado (cliente cargado / CUIT informado)? Para el default de Consumidor Final. */
  receptorIdentificado?: boolean;
}

export interface CondicionIvaResuelta {
  codigo: CodigoCondicionIva;
  origen: 'codigo' | 'nombre' | 'default-consumidor-final';
}

/**
 * Decide qué `CondicionIVAReceptorId` informar y verifica que ARCA lo va a aceptar,
 * ANTES de llamar al web service.
 *
 * Orden: código explícito → nombre del tipo de responsable → Consumidor Final
 * (sólo clases B/C y sin receptor identificado). Una clase A sin dato no cae a
 * ningún default: entre Responsable Inscripto y Monotributo no se puede adivinar.
 *
 * @throws CondicionIvaError
 */
export function resolverCondicionIva(input: ResolverCondicionIvaInput): CondicionIvaResuelta {
  const { clase } = input;
  let codigo: number | null = null;
  let origen: CondicionIvaResuelta['origen'] | null = null;

  if (input.codigo != null && input.codigo !== 0) {
    codigo = input.codigo;
    origen = 'codigo';
  } else {
    const porNombre = codigoPorNombre(input.nombre);
    if (porNombre !== null) {
      codigo = porNombre;
      origen = 'nombre';
    }
  }

  if (codigo === null && (clase === 'B' || clase === 'C') && !input.receptorIdentificado) {
    codigo = CondicionIva.CONSUMIDOR_FINAL;
    origen = 'default-consumidor-final';
  }

  if (codigo === null || origen === null) {
    throw new CondicionIvaError(
      'FALTA',
      'Falta la condición frente al IVA del receptor, obligatoria en todos los comprobantes (RG 5.616).',
    );
  }

  if (!esCodigoValido(codigo)) {
    throw new CondicionIvaError(
      'DESCONOCIDA',
      `El código ${codigo} no es una condición frente al IVA admitida por ARCA.`,
    );
  }

  if (!esValidaParaClase(codigo, clase)) {
    const admitidas = admitidasPorClase(clase)
      .map((c) => `${c.codigo} ${c.descripcion}`)
      .join(', ');
    throw new CondicionIvaError(
      'INVALIDA_PARA_CLASE',
      `"${descripcionCondicionIva(codigo)}" no se admite en un comprobante clase ${clase}. ` +
        `Para esa clase ARCA acepta: ${admitidas}.`,
    );
  }

  return { codigo, origen };
}
