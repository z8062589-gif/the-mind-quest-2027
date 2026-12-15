-- READ-ONLY diagnostics. Run only as the project owner in Supabase SQL Editor.
-- Does not retrieve progress payloads, user identifiers, email, tokens or passwords.
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as force_rls
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname='mind_quest_progress';

select policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname='public' and tablename='mind_quest_progress'
order by cmd, policyname;

select grantee, privilege_type
from information_schema.role_table_grants
where table_schema='public' and table_name='mind_quest_progress'
  and grantee in ('anon','authenticated','PUBLIC')
order by grantee, privilege_type;

select conname, contype, pg_get_constraintdef(oid) as constraint_definition
from pg_constraint
where conrelid=to_regclass('public.mind_quest_progress')
order by contype, conname;
