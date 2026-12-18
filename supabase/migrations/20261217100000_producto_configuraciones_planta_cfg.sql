-- ESTADO: APLICADA el 2026-12-17 (a petición de la dueña).
-- Guarda las medidas y opciones de la vista de planta de cada configuración (las del editor /admin/plantas),
-- para poder reabrir el dibujo, editarlo y volver a guardarlo. isometrico_url sigue siendo la imagen.
-- Solo aditivo: una columna nueva, nullable.
alter table public.producto_configuraciones add column if not exists planta_cfg jsonb;
comment on column public.producto_configuraciones.planta_cfg is 'Medidas y opciones de la vista de planta (isometrico_url) para poder reabrirla y editarla en /admin/plantas.';
