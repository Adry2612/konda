# Proposal

## Why

Quien cocina acumula recetas en TikTok, Reels y Shorts que nunca vuelve a encontrar: el vídeo es un formato pésimo para ejecutar una receta y las listas de "guardados" se convierten en un cajón desastre. Konda convierte ese material caótico en recetas estructuradas y accionables, y decide qué cocinar cruzando lo que hay en la despensa con el tiempo y el ánimo disponibles.

Este cambio construye la primera rebanada vertical: el ciclo completo de punta a punta (capturar → estructurar → guardar → cocinar) con una cuenta real y la API key del propio usuario. Sin esa rebanada no hay producto que evaluar; las tres fases del documento de especificación se planifican después sobre una base ya demostrable.

## What Changes

- Arrancar la aplicación Next.js (App Router) con TypeScript y Tailwind CSS en este repositorio, hoy vacío.
- Permitir probar la aplicación sin registro mediante una sesión anónima de Supabase, además del acceso por enlace mágico.
- Establecer el sistema de diseño **dark editorial**: carbón `#121212`/`#1E1E20`, texto `#F4F4F5`, acento carmesí `#E63946` usado con parsimonia, tipografía editorial, bordes de 1px, rejilla bento asimétrica y microanimaciones sobrias.
- Añadir internacionalización ES/EN con español como idioma por defecto.
- Implementar la captura de recetas desde una URL de YouTube/Shorts (mejor esfuerzo, sujeta a los permisos del proveedor) y desde texto o transcripción pegada como vía garantizada.
- Introducir una capa de proveedores de IA con Gemini como única implementación, expuesta mediante una server route de Next.js que recibe la API key del usuario por cabecera y nunca la persiste.
- Crear el proyecto de Supabase, su esquema Postgres con RLS, autenticación por enlace mágico y el aislamiento de datos por usuario.
- Construir la biblioteca de recetas: listado tipo *Menu Board*, detalle estructurado, búsqueda y filtros por etiquetas.
- Construir la despensa: alta de ingredientes disponibles y sugerencias de recetas que se pueden cocinar, con sustituciones señaladas.
- Construir el **Service Mode**: ejecución paso a paso a pantalla completa con temporizador y checklist de *mise en place*.
- Dejar fuera de este cambio el recomendador emocional completo, la ingesta directa de TikTok/Instagram, la edición avanzada de recetas y el despliegue a producción.

## Capabilities

### New Capabilities

- `user-accounts`: acceso por enlace mágico o como invitado, sesión persistente y aislamiento de los datos de cada usuario.
- `ai-credentials`: gestión de la API key propia del usuario en el navegador, validación de la clave y contrato del adaptador de proveedores de IA.
- `recipe-ingestion`: obtención y normalización de una receta a partir de una URL de YouTube o de texto libre, con validación del resultado y errores accionables.
- `recipe-library`: persistencia, listado, búsqueda, filtrado y consulta del detalle de las recetas guardadas.
- `pantry`: inventario de ingredientes disponibles y cálculo de qué recetas se pueden cocinar, incluidas las sustituciones.
- `cooking-session`: ejecución guiada de una receta con navegación paso a paso, temporizadores y checklist de preparación previa.
- `interface-foundation`: armazón de navegación, tokens del tema dark editorial, tipografía y conmutación de idioma ES/EN.

### Modified Capabilities

Ninguna: el repositorio no contiene especificaciones previas.

## Impact

- **Código**: repositorio vacío; se crea la estructura completa de `app/`, `components/`, `lib/`, `messages/` y `supabase/`.
- **Dependencias nuevas**: `next`, `react`, `typescript`, `tailwindcss`, `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `zod`, `framer-motion`, `@phosphor-icons/react`.
- **Servicios externos**: proyecto de Supabase (Auth + Postgres) y Google AI Studio para la API key del usuario. Ambos requieren credenciales y variables de entorno documentadas.
- **Datos**: tablas `profiles`, `recipes`, `recipe_ingredients`, `recipe_steps`, `pantry_items` con políticas RLS por `auth.uid()`.
- **Seguridad**: la API key del usuario viaja en cada petición y no se almacena en servidor ni en logs; el contenido extraído se valida antes de persistirse.
- **Compatibilidad**: no hay API ni usuarios existentes que romper.
