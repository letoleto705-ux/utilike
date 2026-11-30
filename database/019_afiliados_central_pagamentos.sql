-- UTI LIKE | 019 | Índices da Central de Pagamentos.
-- Aditiva. Aplicar somente no PostgreSQL local autorizado, após backup.
BEGIN;
CREATE INDEX IF NOT EXISTS afiliado_ledger_ciclo_usuario_estado_idx
  ON public.afiliado_comissao_ledger(ciclo_chave, afiliado_usuario, estado, tipo);
CREATE INDEX IF NOT EXISTS afiliado_pagamentos_ciclo_estado_usuario_idx
  ON public.afiliado_pagamentos_pix(ciclo_chave, estado, afiliado_usuario);
CREATE INDEX IF NOT EXISTS afiliado_pagamento_lancamentos_ledger_idx
  ON public.afiliado_pagamento_lancamentos(ledger_id);
COMMIT;
