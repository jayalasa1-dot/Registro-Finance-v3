-- Permite asignar gastos al "ingreso adicional con un fin" y guardar el desglose.
-- Ejecutar en el SQL Editor de Supabase (o `supabase db push`).

alter table public.expenses
  add column if not exists usa_ingreso_adicional boolean not null default false,
  add column if not exists del_adicional numeric(12, 2) not null default 0 check (del_adicional >= 0),
  add column if not exists del_saldo numeric(12, 2) not null default 0 check (del_saldo >= 0);

-- Los gastos ya registrados quedan con la opción B (false), todo descontado del saldo disponible.
update public.expenses
set
  usa_ingreso_adicional = false,
  del_adicional = 0,
  del_saldo = coalesce(monto, 0)
where usa_ingreso_adicional = false
  and del_adicional = 0
  and del_saldo = 0
  and tipo <> 'ingreso'
  and coalesce(monto, 0) > 0;
