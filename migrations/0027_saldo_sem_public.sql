-- 0027 — As funções de saldo da Serper deixam de ser executáveis pela chave pública.
--
-- A 0002 tirou `execute` de `anon` e `authenticated`, mas não de `PUBLIC`. No
-- Postgres, toda função nasce executável por `PUBLIC`, e `anon` e
-- `authenticated` herdam esse grant: o revoke da 0002 não tirava nada.
--
-- As duas são `security definer`, então passam por cima da RLS de `api_saldo`.
-- Com a chave pública, direto no PostgREST (`/rest/v1/rpc/...`), dava para:
--   - `reservar_saldo('serper', 99999, …)`: zerar o saldo no banco, e a coleta
--     passa a achar que o crédito acabou;
--   - `devolver_saldo`: "devolver" crédito, e a trava do banco deixa de valer;
--   - criar linhas novas em `api_saldo`.
--
-- Quem chama de verdade é o coletor (`src/quota/store.ts`), com a chave
-- secreta, que é `service_role`. O grant explícito abaixo garante que ele não
-- dependia do `PUBLIC`.
--
-- Mesmo padrão de `limpar_visitantes` (0010) e `sugestoes_nas_24h` (0014).
--
-- Idempotente: pode rodar duas vezes.

revoke execute on function public.reservar_saldo(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.devolver_saldo(text, integer)          from public, anon, authenticated;

grant execute on function public.reservar_saldo(text, integer, integer) to service_role;
grant execute on function public.devolver_saldo(text, integer)          to service_role;

-- Conferência depois de aplicar (as duas primeiras colunas devem ser false):
--
--   select p.proname,
--          has_function_privilege('anon', p.oid, 'execute')          as anon,
--          has_function_privilege('authenticated', p.oid, 'execute') as authenticated,
--          has_function_privilege('service_role', p.oid, 'execute')  as service_role
--     from pg_proc p
--    where p.pronamespace = 'public'::regnamespace
--      and p.proname in ('reservar_saldo', 'devolver_saldo');
