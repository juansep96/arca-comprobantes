# arca-comprobantes

Reglas de **comprobantes electrónicos de ARCA/AFIP** (Argentina), en TypeScript, **sin dependencias** (~8 kB). Corre en Node ≥ 18, Bun, Deno y navegadores.

No firma ni llama al web service: es la capa de **reglas y validaciones** que conviene correr *antes* de pedir el CAE, para frenar con un mensaje claro lo que ARCA rechazaría con un código críptico.

```bash
npm i arca-comprobantes
```

## Qué incluye

| Módulo | Para qué |
|---|---|
| **Condición IVA del receptor** (RG 5.616) | Tabla de `CondicionIVAReceptorId`, qué códigos admite cada clase de comprobante, y un resolvedor que replica los errores 10242 / 10243 / 10246 de ARCA antes de llamar al WS. |
| **Clase de comprobante** | `CbteTipo` → A / B / C / 49, y la letra que corresponde emitir según emisor y receptor. |
| **QR de la factura** | Arma y lee la URL `https://www.arca.gob.ar/fe/qr/?p=…` según la especificación v1. Reproduce byte a byte el ejemplo oficial. |
| **CUIT / CUIL** | Validación del dígito verificador, limpieza, formato y tipo de persona. |

## Uso

### Condición IVA del receptor

Desde la RG 5.616, ARCA exige `CondicionIVAReceptorId` en cada comprobante y rechaza el que no corresponde a la clase.

```ts
import { claseDeComprobante, resolverCondicionIva, CondicionIvaError } from 'arca-comprobantes';

const clase = claseDeComprobante(1); // 'A'  (Factura A)

try {
  const { codigo } = resolverCondicionIva({ clase, nombre: 'Responsable Inscripto' });
  // → { codigo: 1, origen: 'nombre' }  ·  informá `CondicionIVAReceptorId: codigo`
} catch (e) {
  if (e instanceof CondicionIvaError) {
    e.motivo;      // 'FALTA' | 'DESCONOCIDA' | 'INVALIDA_PARA_CLASE'
    e.codigoArca;  // 10246 | 10242 | 10243 — el error que devolvería ARCA
    e.message;     // texto accionable, con los códigos admitidos para esa clase
  }
}
```

Orden de resolución: código explícito → nombre del tipo de responsable → **Consumidor Final**, sólo para clases B/C sin receptor identificado. Una **clase A sin dato no tiene default**: entre Responsable Inscripto y Monotributo no se puede adivinar, así que lanza.

```ts
import { esValidaParaClase, admitidasPorClase, codigoPorNombre } from 'arca-comprobantes';

esValidaParaClase(5, 'B');           // true   Consumidor Final en Factura B
esValidaParaClase(5, 'A');           // false
admitidasPorClase('A').map(c => c.codigo); // [1, 6, 13, 16]
codigoPorNombre('Monotributista');   // 6
```

### Letra a emitir

```ts
import { letraParaEmision, cbteTipoDe } from 'arca-comprobantes';

letraParaEmision('RESPONSABLE_INSCRIPTO', 1); // 'A'
letraParaEmision('RESPONSABLE_INSCRIPTO', 5); // 'B'
letraParaEmision('MONOTRIBUTO', 5);           // 'C'
cbteTipoDe('B', 'nota_credito');              // 8
```

### QR

```ts
import { urlQr, decodificarQr } from 'arca-comprobantes';

const url = urlQr({
  fecha: '2020-10-13', cuit: 30000000007, ptoVta: 10, tipoCmp: 1, nroCmp: 94,
  importe: 12100, moneda: 'DOL', ctz: 65,
  tipoDocRec: 80, nroDocRec: 20000000001,
  tipoCodAut: 'E', codAut: 70417054367476,
});
// https://www.arca.gob.ar/fe/qr/?p=eyJ2ZXIiOjEs…   → renderizalo con tu lib de QR favorita

decodificarQr(url); // { ver: 1, fecha: '2020-10-13', cuit: 30000000007, … }
```

Valida longitudes, fecha real, redondeo (2 decimales el importe, 6 la cotización) y el orden de las claves; lanza `QrError` con el campo en falta.

### CUIT

```ts
import { validarCuit, formatearCuit, tipoPersonaDeCuit } from 'arca-comprobantes';

validarCuit('30-00000000-7');   // true
formatearCuit(30000000007);     // '30-00000000-7'
tipoPersonaDeCuit('20000000001'); // 'fisica'
```

## Fuentes y alcance

- **Tabla de condición IVA × clase**: *Manual para el desarrollador — WSFEv1*, sección "Condición Frente al IVA del receptor" (códigos 1, 4, 5, 6, 7, 8, 9, 10, 13, 15, 16; clases A/A-con-leyenda, B, C y 49).
- **QR**: [Especificaciones del QR](https://www.arca.gob.ar/fe/qr/documentos/QRespecificaciones.pdf), versión 1.
- **Códigos de error 10242 / 10243 / 10246**: manual WSFEv1.
- Sólo se modelan los `CbteTipo` de clase A, B, C y 49. M, E y factura de crédito MiPyME **no están tabulados** en la matriz del manual: para ellos `claseDeComprobante` devuelve `null` y sólo se valida que el código exista.
- Los emisores modelados son Responsable Inscripto y Monotributo. No se adivinan otros.

> ⚠️ **Manual vs. web service.** El manual marca al Consumidor Final (5) como válido en clase B, pero el método `FEParamGetCondicionIvaReceptor` devolvió en producción `Cmp_Clase = "C/49"` para ese código (omitiendo la B). Esta librería sigue **el manual**, porque validar contra el WS bloquearía todas las facturas B a consumidor final. Es una observación de uso real, no una garantía: contrastala en homologación y abrí un issue si ARCA cambia el comportamiento.

Esto **no** es asesoramiento impositivo ni un software oficial de ARCA. Las normas cambian: verificá contra la fuente.

## English

Zero-dependency TypeScript rules for Argentine electronic invoicing (ARCA, formerly AFIP): receptor VAT condition table and validator for RG 5.616 (`CondicionIVAReceptorId`, ARCA errors 10242/10243/10246), invoice class (A/B/C) helpers, invoice QR URL builder/parser (spec v1, matches the official example byte for byte), and CUIT/CUIL validation. It does not call ARCA web services — it is the pre-flight validation layer.

## Licencia

MIT © Juan Sepúlveda
