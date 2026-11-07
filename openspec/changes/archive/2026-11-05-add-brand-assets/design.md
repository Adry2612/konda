# Design

## Context

Ver `proposal.md` - Why. La cabecera usa `<BrandSeal decorative size="sm" />` y la pantalla de acceso `<BrandSeal />`, ambos con el kanji 献 sobre carmesí. Los archivos de origen están en `~/Downloads`: `kanso-logo.png` (181×182, con transparencia) y `konda-red.png` (500×500, con transparencia).

## Goals / Non-Goals

**Goals:**

- Usar los logotipos oficiales sin degradar la nitidez ni inflar el HTML.
- Mantener el nombre accesible del enlace de inicio.

**Non-Goals:**

- Rediseñar la paleta ni el resto de la identidad.
- Generar un conjunto completo de iconos por plataforma más allá de los que sirve Next.

## Decisions

### 1. Recursos y tamaños

- `app/icon.png` a 512×512 y `app/apple-icon.png` a 180×180 desde el logotipo principal. Next genera los tamaños de favicon.
- `app/favicon.ico` regenerado a 48×48 para los navegadores que lo piden directamente.
- `public/konda-logo.png` a 128×128 para la pantalla de acceso (se muestra a 64 px, cubre 2x).
- `public/konda-red.png` a 128×128 para el encabezado (se muestra a 32 px, cubre 2x).

Se usa `next/image` con `width`/`height` explícitos y `priority` en el encabezado para evitar saltos de maquetación.

### 2. Composición

- Encabezado: logotipo rojo de 32 px, esquinas suaves, junto al nombre; `alt=""` y `aria-hidden` porque el nombre ya está en el enlace, visible o en `sr-only`.
- Acceso: logotipo principal de 64 px con `alt="Konda"`, sustituyendo el sello.
- `BrandSeal` se conserva como componente de reserva y sus pruebas siguen pasando, pero deja de usarse en las vistas.

## Risks / Trade-offs

- **Caché del favicon**: los navegadores conservan el anterior → se sirve con el nombre de archivo de Next y basta con recargar sin caché.
- **Peso**: el rojo original pesa 560 KB → se reduce a 128 px, suficiente para 32 px en pantallas 2x.
- **Pérdida del sello 献**: la spec de marca se actualiza; el logotipo rojo ya contiene el kanji.
