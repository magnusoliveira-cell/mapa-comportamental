alter table mapa.cargos add column if not exists competencias jsonb not null default '[]';
create table if not exists mapa.pdis(
  id uuid primary key default gen_random_uuid(),
  resposta_id uuid not null references mapa.respostas(id) on delete cascade,
  cargo_id uuid references mapa.cargos(id) on delete set null,
  objetivo text not null default '',
  itens jsonb not null default '[]',
  observacoes text not null default '',
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now());
create index if not exists pdis_resposta on mapa.pdis(resposta_id);
alter table mapa.pdis enable row level security;
drop policy if exists admin_tudo on mapa.pdis;
create policy admin_tudo on mapa.pdis for all to authenticated using (mapa.is_admin()) with check (mapa.is_admin());
grant select, insert, update, delete on mapa.pdis to authenticated;
