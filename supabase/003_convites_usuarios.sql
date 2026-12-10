-- convites pessoais: nome, e-mail e status
alter table mapa.convites add column if not exists nome text not null default '';
alter table mapa.convites add column if not exists email text not null default '';
alter table mapa.convites add column if not exists enviado_em timestamptz;
alter table mapa.convites add column if not exists respondido_em timestamptz;

drop function if exists mapa.convite_info(text);
create function mapa.convite_info(p_token text)
returns table(empresa text, cargo text, nome text)
language sql stable security definer set search_path = mapa, public as
$$ select e.nome, c.nome, v.nome from mapa.convites v join mapa.empresas e on e.id = v.empresa_id
   left join mapa.cargos c on c.id = v.cargo_id where v.token = p_token and v.ativo $$;
grant execute on function mapa.convite_info(text) to anon, authenticated;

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
  -- convite pessoal vale uma vez
  update mapa.convites set respondido_em = now(), ativo = (email = '' and nome = '') where id = v.id;
  return true; end $$;

-- usuários do painel
create or replace function mapa.listar_admins()
returns table(user_id uuid, email text, ultimo_acesso timestamptz, criado_em timestamptz)
language sql stable security definer set search_path = mapa, public as
$$ select a.user_id, u.email::text, u.last_sign_in_at, a.criado_em from mapa.admins a join auth.users u on u.id = a.user_id
   where mapa.is_admin() order by a.criado_em $$;

create or replace function mapa.adicionar_admin(p_email text)
returns uuid language plpgsql security definer set search_path = mapa, public, auth as
$$ declare uid uuid; em text := lower(trim(p_email)); begin
  if not mapa.is_admin() then raise exception 'sem permissão'; end if;
  if em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'e-mail inválido'; end if;
  select id into uid from auth.users where lower(email) = em;
  if uid is null then
    uid := gen_random_uuid();
    insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change)
    values('00000000-0000-0000-0000-000000000000',uid,'authenticated','authenticated',em,'',now(),'{"provider":"email","providers":["email"]}','{}',now(),now(),'','','','');
    insert into auth.identities(id,user_id,provider_id,identity_data,provider,created_at,updated_at)
    values(gen_random_uuid(),uid,uid::text,jsonb_build_object('sub',uid::text,'email',em,'email_verified',true),'email',now(),now());
  end if;
  insert into mapa.admins(user_id) values (uid) on conflict do nothing;
  return uid; end $$;

create or replace function mapa.remover_admin(p_user uuid)
returns boolean language plpgsql security definer set search_path = mapa, public as
$$ begin
  if not mapa.is_admin() then raise exception 'sem permissão'; end if;
  if p_user = auth.uid() then raise exception 'você não pode remover o próprio acesso'; end if;
  if (select count(*) from mapa.admins) <= 1 then raise exception 'precisa sobrar ao menos um administrador'; end if;
  delete from mapa.admins where user_id = p_user; return true; end $$;

revoke all on function mapa.listar_admins() from public;
revoke all on function mapa.adicionar_admin(text) from public;
revoke all on function mapa.remover_admin(uuid) from public;
grant execute on function mapa.listar_admins() to authenticated;
grant execute on function mapa.adicionar_admin(text) to authenticated;
grant execute on function mapa.remover_admin(uuid) to authenticated;
