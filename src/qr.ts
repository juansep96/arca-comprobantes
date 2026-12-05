/**
 * QR de la factura electrónica, versión 1 del formato.
 * Especificación: https://www.arca.gob.ar/fe/qr/documentos/QRespecificaciones.pdf
 *
 * El QR codifica `{URL}?p={JSON en Base64}`.
 */

export const QR_URL_BASE = 'https://www.arca.gob.ar/fe/qr/';

export interface QrComprobante {
  /** Fecha de emisión, `YYYY-MM-DD`. */
  fecha: string;
  /** CUIT del emisor (11 dígitos). */
  cuit: number | string;
  /** Punto de venta (hasta 5 dígitos). */
  ptoVta: number;
  /** Tipo de comprobante (hasta 3 dígitos). */
  tipoCmp: number;
  /** Número de comprobante (hasta 8 dígitos). */
  nroCmp: number;
  /** Importe total, en la moneda del comprobante (se redondea a 2 decimales). */
  importe: number;
  /** Código de moneda de ARCA, 3 caracteres ("PES", "DOL"…). */
  moneda: string;
  /** Cotización en pesos (1 si la moneda es pesos). Hasta 6 decimales. */
  ctz: number;
  /** Tipo de documento del receptor, "de corresponder". */
  tipoDocRec?: number;
  /** Número de documento del receptor, "de corresponder". */
  nroDocRec?: number | string;
  /** "E" si se autorizó por CAE, "A" si por CAEA. */
  tipoCodAut: 'E' | 'A';
  /** CAE/CAEA, 14 dígitos. */
  codAut: number | string;
}

export class QrError extends Error {
  readonly campo: string;
  constructor(campo: string, mensaje: string) {
    super(`QR inválido — ${campo}: ${mensaje}`);
    this.name = 'QrError';
    this.campo = campo;
  }
}

function entero(campo: string, valor: number | string, maxDigitos: number, exacto = false): number {
  const texto = String(valor).trim();
  if (!/^\d+$/.test(texto)) throw new QrError(campo, 'debe ser un número entero positivo');
  if (exacto ? texto.length !== maxDigitos : texto.length > maxDigitos) {
    throw new QrError(campo, exacto ? `debe tener ${maxDigitos} dígitos` : `máximo ${maxDigitos} dígitos`);
  }
  const n = Number(texto);
  if (!Number.isSafeInteger(n)) throw new QrError(campo, 'excede el rango seguro de un número JSON');
  return n;
}

function fechaValida(fecha: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
  if (!m) throw new QrError('fecha', 'formato YYYY-MM-DD');
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    throw new QrError('fecha', 'no es una fecha real');
  }
  return fecha;
}

const redondear = (n: number, decimales: number): number => {
  const f = 10 ** decimales;
  return Math.round((n + Number.EPSILON) * f) / f;
};

/** Valida y arma el objeto del JSON, con las claves en el orden de la especificación. */
export function armarPayloadQr(c: QrComprobante): Record<string, string | number> {
  if (c.tipoCodAut !== 'E' && c.tipoCodAut !== 'A') {
    throw new QrError('tipoCodAut', 'debe ser "E" (CAE) o "A" (CAEA)');
  }
  if (!/^[A-Z]{3}$/.test(c.moneda)) throw new QrError('moneda', 'código de 3 letras mayúsculas');
  if (!Number.isFinite(c.importe) || c.importe < 0 || c.importe >= 1e13) {
    throw new QrError('importe', 'hasta 13 enteros y 2 decimales');
  }
  if (!Number.isFinite(c.ctz) || c.ctz <= 0 || c.ctz >= 1e13) {
    throw new QrError('ctz', 'hasta 13 enteros y 6 decimales, mayor a 0');
  }
  if ((c.tipoDocRec === undefined) !== (c.nroDocRec === undefined)) {
    throw new QrError('nroDocRec', 'tipoDocRec y nroDocRec se informan juntos');
  }

  const out: Record<string, string | number> = {
    ver: 1,
    fecha: fechaValida(c.fecha),
    cuit: entero('cuit', c.cuit, 11, true),
    ptoVta: entero('ptoVta', c.ptoVta, 5),
    tipoCmp: entero('tipoCmp', c.tipoCmp, 3),
    nroCmp: entero('nroCmp', c.nroCmp, 8),
    importe: redondear(c.importe, 2),
    moneda: c.moneda,
    ctz: redondear(c.ctz, 6),
  };
  if (c.tipoDocRec !== undefined && c.nroDocRec !== undefined) {
    out.tipoDocRec = entero('tipoDocRec', c.tipoDocRec, 2);
    out.nroDocRec = entero('nroDocRec', c.nroDocRec, 20);
  }
  out.tipoCodAut = c.tipoCodAut;
  out.codAut = entero('codAut', c.codAut, 14, true);
  return out;
}

function aBase64(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function desdeBase64(b64: string): string {
  const bin = atob(b64);
  return new TextDecoder().decode(Uint8Array.from(bin, (ch) => ch.charCodeAt(0)));
}

/** JSON del comprobante en Base64 (el valor del parámetro `p`). */
export function codificarQr(c: QrComprobante): string {
  return aBase64(JSON.stringify(armarPayloadQr(c)));
}

/** Texto que debe codificar el QR: `https://www.arca.gob.ar/fe/qr/?p=…`. */
export function urlQr(c: QrComprobante, urlBase: string = QR_URL_BASE): string {
  return `${urlBase}?p=${codificarQr(c)}`;
}

/** Lee el payload de una URL de QR (o del valor de `p`). Lanza `QrError` si no es un JSON de la versión 1. */
export function decodificarQr(urlOP: string): Record<string, unknown> {
  const valor = urlOP.includes('p=') ? decodeURIComponent(urlOP.slice(urlOP.indexOf('p=') + 2).split('&')[0]!) : urlOP;
  let json: unknown;
  try {
    json = JSON.parse(desdeBase64(valor));
  } catch {
    throw new QrError('p', 'no es JSON en Base64');
  }
  if (typeof json !== 'object' || json === null || (json as { ver?: unknown }).ver !== 1) {
    throw new QrError('ver', 'sólo se soporta la versión 1');
  }
  return json as Record<string, unknown>;
}
