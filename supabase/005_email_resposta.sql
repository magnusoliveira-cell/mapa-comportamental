-- E-mail de quem responde: guardado na resposta e pré-preenchido a partir do convite pessoal.
alter table mapa.respostas add column if not exists email text not null default '';

drop function if exists mapa.convite_info(text);
create function mapa.convite_info(p_token text)
returns table(empresa text, cargo text, nome text, email text)
language sql stable security definer set search_path = mapa, public as
$$ select e.nome, c.nome, v.nome, v.email from mapa.convites v join mapa.empresas e on e.id = v.empresa_id
   left join mapa.cargos c on c.id = v.cargo_id where v.token = p_token and v.ativo $$;
grant execute on function mapa.convite_info(text) to anon, authenticated;

-- nova versão com e-mail (a de 6 parâmetros continua existindo para links já abertos)
create or replace function mapa.enviar_resposta(p_token text, p_nome text, p_cargo text, p_email text, p_secs int, p_nat text[], p_adp text[])
returns boolean language plpgsql security definer set search_path = mapa, public as
$$ declare v mapa.convites; begin
  select * into v from mapa.convites where token = p_token and ativo;
  if not found then raise exception 'convite inválido'; end if;
  if coalesce(trim(p_nome),'') = '' or coalesce(trim(p_cargo),'') = '' or coalesce(trim(p_email),'') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'
     or cardinality(p_nat) < 6 or cardinality(p_adp) < 6
     or cardinality(p_nat) > 64 or cardinality(p_adp) > 64 then raise exception 'resposta incompleta'; end if;
  insert into mapa.respostas(empresa_id, cargo_id, convite_id, nome, cargo_texto, email, secs, nat, adp)
  values (v.empresa_id, v.cargo_id, v.id, left(trim(p_nome),120), left(trim(p_cargo),120), left(lower(trim(p_email)),160),
          greatest(0, least(coalesce(p_secs,0), 86400)), p_nat, p_adp);
  update mapa.convites set respondido_em = now(), ativo = (email = '' and nome = '') where id = v.id;
  return true; end $$;
grant execute on function mapa.enviar_resposta(text,text,text,text,int,text[],text[]) to anon, authenticated;
