# Rendimiento

Medición sobre la compilación de producción (`npm run build` + `npm run start`), en local, con Supabase local y datos sembrados. Fecha: 25 de octubre de 2026.

## Lighthouse

Chrome headless (Chromium de Playwright), perfil móvil por defecto, sin caché previa.

| Vista | Rendimiento | Accesibilidad | Buenas prácticas | FCP | LCP | TBT | CLS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/login` | 90 | 100 | 100 | 0,9 s | 3,1 s | 240 ms | 0 |
| `/` (biblioteca) | 96 | 100 | 100 | 0,9 s | 2,6 s | 80 ms | 0 |
| `/recipes/[id]/cook` (Service Mode) | 84 | 100 | 100 | 0,8 s | 3,1 s | 410 ms | 0 |

Las vistas autenticadas se auditaron con la cookie de sesión de una cuenta de prueba. La biblioteca contiene una receta completa; el Service Mode, dos pasos.

## Tiempos de navegación

Medidos con `PerformanceNavigationTiming` en Chromium, mismas vistas y datos:

| Ruta | TTFB | DOMContentLoaded | Load | FCP | Tiempo de pared |
| --- | --- | --- | --- | --- | --- |
| `/` | 149 ms | 173 ms | 173 ms | 188 ms | 923 ms |
| `/recipes/[id]` | 124 ms | 145 ms | 156 ms | 168 ms | 878 ms |
| `/pantry` | 111 ms | 129 ms | 137 ms | 148 ms | 725 ms |
| `/recipes/[id]/cook` | 151 ms | 167 ms | 170 ms | 188 ms | 690 ms |

## Lectura

- El renderizado por petición (necesario para datos privados) mantiene el TTFB por debajo de 160 ms en local.
- No hay desplazamiento de layout: todos los contenedores reservan su espacio y las fuentes se cargan con `next/font`.
- El Service Mode es la vista más costosa: 410 ms de bloqueo total. Procede del JavaScript de cliente (proveedor de i18n, marca de hidratación y el propio estado de cocina), no de datos.

## Deuda aceptada y siguientes pasos

- **TBT del Service Mode** → cargar el estado de cocina de forma más perezosa y evitar re-renders cada segundo cuando no hay temporizador activo (el intervalo solo debería existir si algún temporizador corre).
- **LCP en móvil (~3 s)** → las fuentes editoriales pesan; si se despliega con tráfico real, valorar subsetting adicional o `font-display: swap` explícito por familia.
- **Sin CDN ni caché de borde en local** → las cifras de un despliegue real dependerán de la plataforma; volver a medir allí antes de fijar presupuestos.
- **Lighthouse solo cubre tres rutas** → biblioteca y cocina; las demás comparten el mismo armazón y no añaden JavaScript propio relevante.
