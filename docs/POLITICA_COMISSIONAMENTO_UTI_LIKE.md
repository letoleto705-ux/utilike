# Política de Comissionamento, Elegibilidade, Acumulação e Pagamentos — Uti Like

Documento técnico interno para revisão administrativa e jurídica futura. Não é regulamento publicado nem declaração de aprovação jurídica.

## Escopo implementado

O programa prevê participação gratuita, cadastro sujeito a aprovação administrativa, vendas genuínas, comissão direta, comissões indiretas nos dois níveis preservados pela genealogia e Comissão Extra separada, custeada pela Central e versionada pela Precificação Central.

O ledger financeiro registra beneficiário, origem da venda, nível, valor, regra aplicada e histórico de transições. Dados fornecidos pelo navegador não autorizam crédito financeiro.

## Estados e validação

Uma comissão passa por aguardando pagamento, em processamento, entrega confirmada, habilitada ou acumulada. Também pode ser bloqueada para análise ou cancelada. Em pagamento só ocorre depois da habilitação, do fechamento e das validações aplicáveis. Paga somente existe após confirmação administrativa de uma transferência Pix externa com referência verificável. Pedido com status pago, isoladamente, não habilita nem paga comissão.

Entrega exige evento com pedido, data, origem e, quando houver, identificador externo. O prazo de proteção padrão é de sete dias completos. Registro manual é aceito apenas como evento administrativo identificado de homologação; não cria evento fictício para produção.

## Metas e ciclos

Meta A é o mínimo configurável para pagamento e não exige rede. Meta B é a meta configurável de comissões diretas qualificadas para liberar comissões indiretas; deve ser maior ou igual à Meta A e é reiniciada a cada ciclo. Comissões indiretas não liberadas acumulam, não são apagadas, transferidas à Central ou redistribuídas.

O ciclo mensal vai do dia 22 ao dia 21 seguinte, em política única de horário de Brasília. Entra no ciclo a comissão habilitada, não a venda. O fechamento guarda a versão da política e os resultados por afiliado. A data prevista de pagamento considera o quinto dia útil posterior, com feriados configuráveis.

## Cancelamento, estorno e pagamentos

Cancelamento ou estorno preserva o lançamento e torna a comissão pagável igual a zero. Pagamentos são administrativos, individuais ou em lotes selecionados, sem transferência bancária automática. Cada operação possui idempotência, lançamentos vinculados, responsável, referência e estado; falhas preservam o saldo devido.

## Governança, privacidade e contestação

Suspensão, exclusão, bloqueio cadastral, chave Pix inválida, correções e transições devem ter responsável, motivo e auditoria. A área do afiliado exibe apenas dados necessários da própria conta e indicadores agregados da rede; a busca de rede é paginada e limitada à genealogia autorizada. Contestações devem ser tratadas pela administração com preservação do histórico e correção auditável.

## Dependências protegidas

Checkout, Mercado Pago, webhooks, vitrine pública, página de status, robôs, cronjob, Neon e Render permanecem fora desta implementação. A integração definitiva de pagamento e a fonte automática de entrega dependem de autorização e contratos próprios; a homologação local pode usar adaptadores administrativos identificados.
