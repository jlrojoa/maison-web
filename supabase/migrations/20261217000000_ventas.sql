-- ESTADO: SIN APLICAR (solo se aplica cuando la dueña diga "aplícalo").
--
-- Ventas (primer paso del ERP de Brendell). Una venta es un pedido confirmado: nace de una cotización (botón
-- "Convertir en venta") o se captura a mano, y se puede editar: quitar o sumar muebles, cambiar tela, tono y color.
-- De la venta sale la orden de producción (PDF sin precios).
--
--   ventas       : encabezado (cliente, fechas, estado, notas de producción, totales).
--   venta_items  : los muebles o conceptos de la venta. Mismas columnas que cotizacion_items para poder copiar las líneas tal cual.
--
-- Es solo aditivo: no se borra ni se modifica ninguna tabla existente. La tabla ordenes_produccion (vacía) no se toca.
-- Seguridad: solo el admin (es_admin()) lee y escribe, igual que en cotizaciones.

create table public.ventas (
  id uuid primary key default gen_random_uuid(),
  folio bigint generated always as identity unique,
  cotizacion_id uuid references public.cotizaciones(id) on delete set null,
  cliente_id uuid references public.cotizacion_clientes(id) on delete set null,
  cliente_nombre text,
  cliente_datos jsonb not null default '{}'::jsonb,
  nombre_proyecto text,
  estado text not null default 'nueva' check (estado in ('nueva', 'en_produccion', 'lista', 'enviada', 'entregada', 'cancelada')),
  fecha_venta date not null default current_date,
  fecha_entrega date,
  ajustes jsonb not null default '{}'::jsonb,
  subtotal numeric,
  descuento numeric,
  iva numeric,
  total numeric,
  notas_produccion text,
  notas_internas text,
  creado_por text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ventas_cotizacion on public.ventas (cotizacion_id);
create index ventas_estado on public.ventas (estado);

create table public.venta_items (
  id uuid primary key default gen_random_uuid(),
  venta_id uuid not null references public.ventas(id) on delete cascade,
  producto_id uuid,
  producto_nombre text not null,
  imagen_url text,
  configuracion_nombre text,
  medidas text,
  medidas_cm jsonb,
  isometrico_url text,
  textil_nombre text,
  precio_unitario numeric not null default 0,
  precio_cliente numeric,
  cantidad integer not null default 1 check (cantidad >= 1),
  descuento_pct numeric not null default 0,
  es_libre boolean not null default false,
  orientacion text,
  requisito_especial text,
  notas text,
  orden integer not null default 0,
  created_at timestamptz not null default now()
);
create index venta_items_venta on public.venta_items (venta_id);

alter table public.ventas enable row level security;
alter table public.venta_items enable row level security;

create policy ventas_admin on public.ventas for all to authenticated using (public.es_admin()) with check (public.es_admin());
create policy venta_items_admin on public.venta_items for all to authenticated using (public.es_admin()) with check (public.es_admin());
