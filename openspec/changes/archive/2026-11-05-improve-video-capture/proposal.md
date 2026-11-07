# Proposal

## Why

La captura desde vídeo falla en casos reales: con `https://www.youtube.com/shorts/00RriFTC-no` existe una transcripción en español perfectamente utilizable, pero YouTube declara el idioma del vídeo como `ar`, Konda prioriza esa pista por fiarse del metadato, la descarga devuelve HTTP 429 y el flujo se rinde con "No pudimos leer la transcripción". Además, mientras se procesa un vídeo la interfaz solo muestra un botón deshabilitado, sin ninguna señal de avance. La captura es la puerta de entrada del producto: si falla, no hay nada que guardar ni cocinar.

## What Changes

- **Selección de pista de transcripción robusta**: preferir siempre la pista original (`*-orig`), después español e inglés, y no fiarse del campo `language` del vídeo, que YouTube detecta mal con frecuencia.
- **Reintento entre pistas**: si una pista falla (por ejemplo con HTTP 429 o 403), probar la siguiente candidata en lugar de abortar la extracción.
- **Cadena de respaldo completa**: transcripción → descripción del vídeo → vídeo directo al proveedor de IA, en ese orden, para maximizar la probabilidad de obtener una receta.
- **Errores diferenciados por causa**: sin subtítulos, YouTube limita la descarga, `yt-dlp` no está instalado y vídeo no disponible dejan de compartir un único mensaje genérico.
- **Pantalla de progreso durante la captura**: escenas ilustradas en SVG con el lenguaje visual de Konda (tabla de cortar, mortero, cazo y sartén), rotando según la etapa real de la extracción, con barra de progreso y texto de estado. Respeta `prefers-reduced-motion` y se traduce a ES/EN.
- **Modelo de IA fiable y rápido**: usar el alias vigente del modelo flash, reducir el razonamiento en la extracción, ampliar el tiempo de espera y reintentar con el alias si el modelo configurado ya no existe.
- **Progreso por etapas reales**: el endpoint de extracción emite el avance (buscando subtítulos, leyendo la transcripción, estructurando, validando) mediante streaming, para que la barra no invente porcentajes.

Fuera de alcance: la elección manual de modelo en Ajustes (se mantiene por variable de entorno), el aviso de conexión en la pantalla de acceso y la corrección de la URL de Supabase (son configuración del entorno, no comportamiento del producto), la edición de recetas y cualquier cambio en el modelo de datos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `recipe-ingestion`: cambia la obtención de la transcripción (selección y reintento de pistas), la cadena de respaldo, los errores accionables y se añade el progreso visible durante la extracción.

## Impact

- **Código**: `lib/ingestion/youtube-transcript.ts` (selección y reintento de pistas, descripción), `lib/ai/handler.ts` (orden de respaldos y etapas), `app/api/ai/extract/route.ts` (respuesta en streaming), `app/(app)/recipes/new/capture-flow.tsx` (estado de progreso), nuevos componentes en `components/capture/`, `components/ui/` y `messages/{es,en}.json`.
- **API**: `POST /api/ai/extract` añade un modo de respuesta por eventos. El modo JSON actual se conserva para clientes y pruebas existentes.
- **Dependencias**: ninguna nueva; `yt-dlp` y `deno` siguen siendo requisitos del sistema y se documentan sus fallos.
- **Datos**: sin cambios de esquema. La transcripción y la descripción no se persisten; solo la receta validada.
- **Privacidad**: la clave de IA sigue viajando solo por cabecera y sin registrarse; el streaming no debe incluirla ni en eventos ni en logs.
- **Riesgo**: YouTube cambia con frecuencia y puede limitar peticiones por IP; el diseño debe degradar con mensajes claros y nunca bloquear la interfaz.
