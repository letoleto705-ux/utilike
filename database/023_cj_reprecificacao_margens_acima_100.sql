-- UTI LIKE | 023 | Permite margens individuais acima de 100% quando a fórmula financeira continua válida.
-- Migration aditiva. Criada para homologação; não executar automaticamente nem em produção.
BEGIN;

ALTER TABLE IF EXISTS public.cj_curadoria
  DROP CONSTRAINT IF EXISTS cj_curadoria_margem_percentual_check;
ALTER TABLE IF EXISTS public.cj_curadoria
  ADD CONSTRAINT cj_curadoria_margem_percentual_check
  CHECK (margem_percentual IS NULL OR (margem_percentual >= 0 AND margem_percentual <= 99999.99));

ALTER TABLE IF EXISTS public.cj_reprecificacao
  DROP CONSTRAINT IF EXISTS cj_reprecificacao_margem_percentual_check;
ALTER TABLE IF EXISTS public.cj_reprecificacao
  ADD CONSTRAINT cj_reprecificacao_margem_percentual_check
  CHECK (margem_percentual IS NULL OR (margem_percentual >= 0 AND margem_percentual <= 99999.99));

COMMIT;
