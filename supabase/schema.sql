-- Mapa comportamental: tudo no schema "mapa", isolado do resto do projeto
create schema if not exists mapa;

create table if not exists mapa.admins(
  user_id uuid primary key references auth.users(id) on delete cascade,
  criado_em timestamptz not null default now());

create table if not exists mapa.empresas(
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  observacao text not null default '',
  criado_em timestamptz not null default now());

create table if not exists mapa.cargos(
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references mapa.empresas(id) on delete cascade,
  nome text not null,
  descricao text not null default '',
  e numeric not null default 25, i numeric not null default 25,
  p numeric not null default 25, a numeric not null default 25,
  criado_em timestamptz not null default now());

create table if not exists mapa.convites(
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references mapa.empresas(id) on delete cascade,
  cargo_id uuid references mapa.cargos(id) on delete set null,
  token text not null unique default replace(gen_random_uuid()::text,'-',''),
  ativo boolean not null default true,
  criado_em timestamptz not null default now());

create table if not exists mapa.respostas(
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references mapa.empresas(id) on delete cascade,
  cargo_id uuid references mapa.cargos(id) on delete set null,
  convite_id uuid references mapa.convites(id) on delete set null,
  nome text not null,
  cargo_texto text not null default '',
  data date not null default current_date,
  secs int not null default 0,
  nat text[] not null default '{}',
  adp text[] not null default '{}',
  pct jsonb,
  criado_em timestamptz not null default now());

create index if not exists cargos_empresa on mapa.cargos(empresa_id);
create index if not exists respostas_empresa on mapa.respostas(empresa_id);

create or replace function mapa.is_admin() returns boolean
language sql stable security definer set search_path = mapa, public as
$$ select exists(select 1 from mapa.admins where user_id = auth.uid()) $$;

alter table mapa.admins enable row level security;
alter table mapa.empresas enable row level security;
alter table mapa.cargos enable row level security;
alter table mapa.convites enable row level security;
alter table mapa.respostas enable row level security;

do $$ declare t text; begin
 foreach t in array array['empresas','cargos','convites','respostas'] loop
  execute format('drop policy if exists admin_tudo on mapa.%I', t);
  execute format('create policy admin_tudo on mapa.%I for all to authenticated using (mapa.is_admin()) with check (mapa.is_admin())', t);
 end loop; end $$;
drop policy if exists admin_le on mapa.admins;
create policy admin_le on mapa.admins for select to authenticated using (user_id = auth.uid());

-- quem responde pelo link não tem login: só estas duas funções ficam abertas
create or replace function mapa.convite_info(p_token text)
returns table(empresa text, cargo text)
language sql stable security definer set search_path = mapa, public as
$$ select e.nome, c.nome from mapa.convites v join mapa.empresas e on e.id = v.empresa_id
   left join mapa.cargos c on c.id = v.cargo_id where v.token = p_token and v.ativo $$;

create or replace function mapa.enviar_resposta(p_token text, p_nome text, p_cargo text, p_secs int, p_nat text[], p_adp text[])
returns boolean language plpgsql security definer set search_path = mapa, public as
$$ declare v mapa.convites; begin
  select * into v from mapa.convites where token = p_token and ativo;
  if not found then raise exception 'convite inválido'; end if;
  if coalesce(trim(p_nome),'') = '' or cardinality(p_nat) < 6 or cardinality(p_adp) < 6
     or cardinality(p_nat) > 64 or cardinality(p_adp) > 64 then raise exception 'resposta incompleta'; end if;
  insert into mapa.respostas(empresa_id, cargo_id, convite_id, nome, cargo_texto, secs, nat, adp)
  values (v.empresa_id, v.cargo_id, v.id, left(trim(p_nome),120), left(coalesce(p_cargo,''),120),
          greatest(0, least(coalesce(p_secs,0), 86400)), p_nat, p_adp);
  return true; end $$;

grant usage on schema mapa to anon, authenticated;
grant select, insert, update, delete on all tables in schema mapa to authenticated;
revoke all on all functions in schema mapa from public;
grant execute on function mapa.convite_info(text) to anon, authenticated;
grant execute on function mapa.enviar_resposta(text,text,text,int,text[],text[]) to anon, authenticated;
grant execute on function mapa.is_admin() to authenticated;
