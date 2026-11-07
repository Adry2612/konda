# Proposal

## Why

La marca actual es un sello tipográfico de reserva (献 sobre carmesí). Ya existen los logotipos definitivos, y usarlos hace que la app se reconozca en el navegador, en la pestaña y en el encabezado.

## What Changes

- **Logotipo principal** para el icono de la app, el icono de iOS y el favicon.
- **Logotipo rojo** en el encabezado autenticado.
- **Logotipo principal** en la pantalla de acceso.
- Sin cambios de comportamiento más allá de la presentación de la marca.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `interface-foundation`: la marca pasa de un sello tipográfico a los logotipos oficiales, con variantes por contexto.

## Impact

- **Código**: `app/(app)/layout.tsx`, `app/(auth)/login/page.tsx`, `app/layout.tsx` si hiciera falta, y `components/ui/brand-seal.tsx` deja de usarse en producción.
- **Recursos**: `app/icon.png`, `app/apple-icon.png`, `app/favicon.ico`, `public/konda-logo.png`, `public/konda-red.png`.
- **Dependencias**: ninguna nueva; se usa `next/image`.
