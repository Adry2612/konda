-- Orígenes sociales admitidos: TikTok e Instagram.
-- Aditivo e idempotente: las recetas existentes conservan su source_kind.

alter type public.source_kind add value if not exists 'tiktok';
alter type public.source_kind add value if not exists 'instagram';
