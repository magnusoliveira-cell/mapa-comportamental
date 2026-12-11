-- Cargo no modelo CHA: conhecimentos e habilidades técnicas exigidos pelo cargo
-- (as atitudes vêm do teste). Cada item: {"nome": "...", "peso": 1|2}
alter table mapa.cargos add column if not exists conhecimentos jsonb not null default '[]'::jsonb;
alter table mapa.cargos add column if not exists habilidades jsonb not null default '[]'::jsonb;
-- Avaliação do consultor sobre a pessoa, por cargo: {"<cargo_id>": {"C:nome": 0..3, "H:nome": 0..3}}
-- 0 não avaliado, 1 não atende, 2 atende parcialmente, 3 atende
alter table mapa.respostas add column if not exists cha jsonb not null default '{}'::jsonb;
