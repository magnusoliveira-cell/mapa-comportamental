# Mapa comportamental

Plataforma de perfil comportamental (4 fatores, base DISC) para várias empresas.

- **Consultor (login):** cadastra empresas e cargos (competências, nível, importância e perfil ideal), gera links do teste, vê relatórios com match, painel do time e monta PDI.
- **Quem responde (sem login):** abre o link `#/t/<token>`, marca as palavras em duas etapas e envia. Não vê o resultado.

## Stack
Vite + JavaScript, Supabase (schema `mapa`, isolado), hospedagem na Vercel.

## Banco
`supabase/schema.sql` e `supabase/002_competencias_pdi.sql`. Toda tabela tem RLS: só quem está em `mapa.admins` lê e grava. O envio público passa apenas pelas funções `mapa.convite_info` e `mapa.enviar_resposta`.

## Rodar
    npm install
    npm run dev
