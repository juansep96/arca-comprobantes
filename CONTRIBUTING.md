# Contribuir

Los PRs son bienvenidos, sobre todo:

- Correcciones a las tablas **con cita a la fuente oficial** (manual del desarrollador WSFEv1, RG, página de ARCA).
- Nuevos `CbteTipo` / `DocTipo` verificados.
- Casos borde del QR o del CUIT.

```bash
npm ci
npm test          # vitest
npm run typecheck
npm run build
```

Reglas: sin dependencias de runtime; cada regla nueva lleva test y, si viene de ARCA, el enlace o sección de origen en el comentario.
