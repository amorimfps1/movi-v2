# Verificações MOVI+

Registros de implementação e verificação desde 7 de outubro de 2026, em `America/Sao_Paulo`.

Este documento distingue execução técnica de homologação institucional. Nenhum teste aprova uma regra proposta ou resolve uma DN.

## Prévia da base de repasse — 01/12/2026

- **Backend.** `manage.py test billing.test_payout_basis billing.test_payout_allocation billing.test_payout_agreements --noinput` passou com 13 testes em PostgreSQL 16.15 e em SQLite. A cobertura inclui vínculo com cronograma, dois critérios de rateio, devoluções parciais e integrais, recibos de poucos centavos, pagamento posterior à prestação, dados em revisão, acordos incompatíveis e acesso da Coordenação. A checagem de migrations retornou `No changes detected`.
- **Frontend.** 49 testes aprovados, TypeScript e build concluídos. O bundle principal ficou em 515,07 kB minificados. O Vite registrou aviso de tamanho.
- **Edge.** Coordenação abriu a ficha de um recebimento sintético de R$ 100,01, selecionou um acordo e conferiu R$ 10,00 em devoluções e R$ 90,01 líquidos em três meses, todos anteriores ao recebimento. A ficha sinalizou a revisão de uma matrícula cancelada. Secretaria abriu o comprovante e recebeu HTTP 403 na consulta da base. Desktop de 1440 px e celular de 390 px renderizaram a prévia sem rolagem horizontal na página. Capturas locais em `.local/payout-basis-desktop.png` e `.local/payout-basis-mobile.png`.
- **OpenAPI.** A rota e seus tipos foram incluídos em `docs/openapi.yaml` e o arquivo passou na validação estrutural. A geração registrou o aviso já associado ao enum `StatusF0eEnum` dos catálogos. Esse aviso faz a opção `--fail-on-warn` encerrar com erro.

## Início do plano de 54 passos — 30/11–01/12/2026

- **Ambiente.** PostgreSQL portátil 16.15 com cluster sintético `.local/pgdata-plano-54` em `127.0.0.1:55434`, API em 8014 e Vite em 5184. Aplicadas todas as migrations ao banco `movi_plan54` e executado `seed_demo` com referência de 30/11/2026. `manage.py check` passou e `makemigrations --check --dry-run` retornou `No changes detected`. As verificações usaram configuração de processo e bancos exclusivos de teste.
- **Frontend.** `npm run test` passou com 49 testes em 12 arquivos e `npm run build` passou com TypeScript. Bundle principal de 511,62 kB minificados, com aviso do Vite. O sandbox recusou o subprocesso esbuild com `EPERM`; fora dele, as duas verificações concluíram.
- **Perfis no Edge.** Coordenação abriu os acordos de repasse. Secretaria abriu Financeiro e recebeu restrição em Acordos e Acessos. Instrutor abriu Aulas e recebeu restrição em Financeiro. Comunicação abriu Leads e recebeu restrição em Pessoas. As restrições de Acordos, Cobranças e Pessoas também retornaram HTTP 403 na API. A conta sintética Secretaria/Comunicação manteve acesso a Leads e Financeiro, com Acessos restrito.
- **Fluxos no Edge.** Coordenação agendou o cancelamento de uma matrícula com uma parcela futura, conferiu elegibilidade em 09, 10 e 11/12/2026 e confirmou a recusa de pagamento na parcela selecionada. Secretaria incluiu uma pessoa pela ficha da turma. Coordenação devolveu parcialmente um recebimento e invalidou outro, com justificativa.
- **Suíte PostgreSQL.** Na primeira rodada, os 211 testes passaram, sem skips. O processo retornou erro no teardown, pois o PostgreSQL iniciado no sandbox recebeu `could not signal for checkpoint: Operation not permitted` ao remover o banco de testes. A repetição usa outro cluster local, em `127.0.0.1:55435`, também com dados isolados. Os nomes dos bancos são distintos entre a suíte completa e os testes direcionados.
- **Correções de verificação.** Foram corrigidos o valor obrigatório em uma fixture histórica e a referência à turma em uma fixture de concorrência. Na virada do mês, o teste de recusa de parcela passou a usar o vencimento gerado pelo contrato para escolher a data de cancelamento. No Windows, `manage.py test --parallel 4` reiniciava o comando quando cada subprocesso importava `manage.py`. A entrada agora executa o comando apenas no processo principal. `check` e a verificação de migrations passaram após a mudança.
- **Resultado final dos testes.** A suíte `manage.py test core billing academic ecowork --noinput --parallel 4` aprovou 214 testes em 227,735 segundos em PostgreSQL 16.15, sem skips. A rodada direcionada aprovou oito testes, incluindo migração do histórico, prioridade da fila, cancelamento versus recebimento, devolução versus invalidação e disputa pela última vaga. Os testes simultâneos usam duas conexões independentes e conferem também os registros persistidos. As duas execuções finais retornaram código 0 e removeram seus bancos de teste.

O acompanhamento de cada etapa está em [progress.md](progress.md#execução-do-plano-de-54-passos--301101122026).

## Cadastro central e consultas EcoWork — 05/11/2026

- PostgreSQL 16 já existente: **133 testes aprovados, nenhum skip**, em 119,964s. Banco temporário `test_movi_ecowork_tests` criado e destruído pela suíte. Nenhum container iniciado. Inclui migração de cadastro preexistente, referências, auditoria e concessão de permissões, filtros combinados na mesma parcela, resumo financeiro com dívida anterior, separação acadêmica sem duplicação e os testes concorrentes existentes.
- Frontend: **37 testes em nove arquivos aprovados**, 15,02s; TypeScript e build Vite aprovados. Novos cenários cobrem restauração de filtros, descarte de parâmetros desconhecidos, saldo consolidado e filtro acadêmico preservado na exportação. Um seletor de teste antigo tornou-se ambíguo ao introduzir a opção de cobertura; foi corrigido para conferir o estado no contrato.
- `makemigrations --check --dry-run`: nenhuma divergência. OpenAPI regenerado em `docs/openapi.yaml`, validado sem erros/avisos. `git diff --check`: sem erros.
- Chrome headless: login, ficha da pessoa, resumo de todas as contratações, navegação ao EcoWork com ID exato, filtro de parcela, recarga e lista acadêmica. Desktop 1440×1000 e celular 390×844; largura da página e do conteúdo 390/390, nenhum `pageerror`. Imagens em `.local/person-desktop.png`, `.local/person-mobile.png` e `.local/person-filters-mobile.png`.
- Prévia em 5177/8004 usou cópia do banco sintético antigo (`.local/person-preview.sqlite3`), migrada para a versão nova. Banco operacional preservado. PostgreSQL, esbuild e navegador exigiram execução fora do sandbox por restrições locais de acesso; verificações concluíram com sucesso.

Limites: correções financeiras, cancelamento/estorno e renovação dedicada não foram implementados nem homologados nesta entrega. O alias antigo foi removido; rotas, campos acadêmicos e identidade de auditoria mantidos são compatibilidade ativa. Aplicar migrations antes de usar o código no banco operacional. Próximo ponto de retomada em `progress.md`.

## Contratos 2026 — 03/11/2026

Implementação e decisões em [contracts-2026.md](contracts-2026.md). Migrations core 0002 e billing 0003/0004 aplicadas ao PostgreSQL de demonstração separado; banco original não migrado nesta execução.

Verificações durante implementação: suíte PostgreSQL de 97 testes aprovada sem skips; após confirmar ativação com taxa e renovação sem taxa, os 11 testes de `billing.test_contracts` passaram. Esses testes abrangem planos/parcelamentos, totais exatos, associados/taxas, vencimentos 29–31 e após dia 15, pagamentos atrasados, regularização, cobrança ausente, expiração/renovação, idempotência, chamada vazia/todos ausentes, correção e WhatsApp manual. Testes anteriores continuam cobrindo acesso por perfil e concorrência. As expectativas antigas de chamada indisponível e preço manual foram atualizadas porque o prompt substituiu essas regras.

Frontend: 31 testes em oito arquivos aprovados. Typecheck/build inicial aprovados; ajuste posterior no alvo configurável do Vite encontrou falta de tipos Node para `process`, corrigida usando `loadEnv` do próprio Vite. Resultado final registrado abaixo ao concluir a suíte.

Navegador: Chrome headless em serviços demo separados (interface 5174/API 8001, banco 55432). Login Secretaria sintética; criação de modalidade/turma/aluno sintéticos via API; criação da matrícula pelo formulário; quatro cobranças persistidas (três parcelas + taxa); recebimentos sintéticos da primeira parcela e taxa pela API autenticada; elegibilidade retornou `true` e a recarga exibiu a ficha regular. Formulário inspecionado em 1440×1000 e 390×844, ficha em celular. Sem `pageerror`. Evidências locais ignoradas pelo Git: `.local/contracts-desktop.png`, `.local/contracts-mobile.png`, `.local/contract-detail-mobile.png`; script `.local/check-contracts.cjs`. Ajustado espaçamento entre ações da ficha após inspeção. Não foi enviado WhatsApp nem testada entrega/leitura. Chamada/correção têm evidência automatizada backend; não se declara percurso completo dessas ações no navegador.

Limites: XLSX ausente, vínculos de categorias reais não definidos, Karatê/boleto/anos seguintes pendentes; vencimentos provisórios ainda exigem validação. Não houve deploy, migração do banco original ou habilitação de valores não definidos.

## Retomada no clone — 03/11/2026

- `manage.py check`: sem problemas; `npm run typecheck`: aprovado.
- `npm run test`: 31 testes em oito arquivos aprovados; `npm run build`: aprovado. Testes e build foram executados fora da restrição de leitura do sandbox após falha do esbuild ao acessar diretório ancestral.
- Backend com `TEST_SQLITE=1`: 87 testes executados, sete skips de concorrência. Em seguida, com PostgreSQL 16 isolado em Docker, migrações aplicadas e **87 testes aprovados sem skips**, incluindo os sete de concorrência. O banco de testes foi criado e destruído pela suíte.
- Banco `movi_demo` separado preenchido com `seed_demo`; `.env` original preservado, configuração demo em `.env.demo`. O contêiner `movi-codex-demo` usa porta local 55432 e não possui volume nomeado; remover o contêiner apaga seus dados.
- O PostgreSQL portátil falhou ao iniciar `initdb.exe` com código 3221225781, inclusive fora do sandbox. Docker foi usado como alternativa; a causa específica da falha não foi determinada.
- O inicializador reutilizou serviços preexistentes nas portas 5173/8000. Foi verificado que a API desses serviços conectava-se ao PostgreSQL na porta 5432, não ao banco demo; tentativa de login com a conta sintética retornou credenciais inválidas. Nenhum percurso integrado das novas consultas foi validado nesta etapa. A verificação de portas dentro do sandbox havia indicado incorretamente que estavam livres; para retomar, identificar os processos e usar serviços isolados apontados explicitamente ao banco demo, sem substituir serviços existentes.

Nenhuma decisão institucional foi habilitada. As evidências de navegador e homologação continuam com os limites indicados nas seções anteriores.

## Ambiente

Windows, Python 3.11, PostgreSQL oficial portátil 16.15 em loopback 55432, Node 22.14, React/TypeScript/Vite. Migrações de core/billing/academic aplicadas com êxito em banco PostgreSQL exclusivo de demonstração. `BUSINESS_APPROVALS` vazio na aplicação; overrides de políticas somente em testes isolados.

## Backend executado

- `manage.py test core billing academic --noinput`: **87 testes, 49,808 s, OK, exit 0, nenhum skip**, incluindo criação e destruição completas do banco de teste PostgreSQL. São 29 testes core, 22 billing e 36 academic; sete testes executam concorrência real com threads e conexões independentes.
- `manage.py check`: sem problemas.
- `manage.py makemigrations --check --dry-run`: nenhuma alteração detectada.
- `manage.py spectacular --file docs/openapi.yaml --validate --fail-on-warn`: exit 0, zero erros e zero avisos.
- Após explicitar a ordenação da consulta financeira agregada, o teste direcionado dos filtros open/overdue/paid foi repetido: 1 teste aprovado, exit 0 e limpeza PostgreSQL concluída.

Cobertura: conta pendente/rejeitada, CSRF, revogação inclusive sessão existente, alteração da própria autorização, vínculos instrutor, CPF, conversão repetida/conflitante e rollback, concorrência cadastral, matrícula sem liberação, taxa isolada, insuficiência/excesso, mudança da data local, cancelamento preservado, cobrança ausente, geração bloqueada, concorrência de obrigação avulsa e recebimento, conciliação de extratos, CSV seguro, escopo por perfil e motor da chamada com revalidação/assinatura/rollback/unicidade. A consulta do diário preserva marcações originais após alteração financeira e restringe o acesso por vínculo atual. Propostas e política da chamada são exercitadas em overrides técnicos isolados, sem homologação.

Durante a revisão foram corrigidos: soma NULL removendo cobranças sem recebimento dos filtros, motivo nulo no cancelamento, contagem de turmas de instrutor inativo, locks incidentais de joins e fechamento das conexões de teste. O PostgreSQL inicialmente iniciado sob sandbox apresentou falha de sinalização ao destruir o banco de teste; o processo portátil foi reiniciado fora dessa restrição e a execução completa terminou com exit 0. Não há falha de infraestrutura pendente nesse resultado.

## Frontend

`npm run test`, `npm run typecheck` e `npm run build` executados pelo coordenador com exit 0 após os ajustes finais: **18 testes em seis arquivos aprovados** (3,44s), verificação TypeScript sem erros e build Vite concluído. O sandbox bloqueou o subprocesso esbuild (EPERM); a verificação foi executada com autorização de execução local, sem falha pendente de build. Os testes incluem autenticação/CSRF, sessão e limpeza de cache, formulários, valores/datas, contrato de API, leitura do histórico da chamada e mensagens por perfil.

## Navegador — fluxo representativo executado

Conta sintética Secretaria: login → painel com registros PostgreSQL → listagem de alunos → cadastro de Participante 09 de teste → detalhe → matrícula na turma Música por R$ 120,00 → mensagem de sucesso. Recarga confirmou persistência. Em seguida foi cadastrada cobrança manual sintética de taxa de matrícula por R$ 20,00; o detalhe permaneceu após reinício dos servidores. Matrícula permaneceu sem liberação indevida, exibindo ausência de mensalidade e decisões DN-004/005/006.

Relatório consultado e CSV efetivamente baixado para conferência: período 01–07/10/2026, quatro obrigações totalizando R$ 320,00, recebimentos R$ 0,00 nessas obrigações. O indicador de caixa R$ 290,00 deriva de recebimentos pela data de pagamento e foi apresentado separadamente. Após a virada para 08/10, a taxa vencida em 07/10 passou a vencida na consulta e o saldo vencido do painel passou a R$ 320,00.

Diário da aula Música apresentou os impedimentos DN-004/005/006/014 e não ofereceu confirmação indevida. Consulta de contas mostrou solicitação pendente. Auditoria mostrou cadastro do aluno, matrícula e cobrança com responsável/data. Não houve alteração manual de funções.

Perfil Instrutor: navegação limitada, somente uma turma vinculada; URL direta do financeiro recusada pela interface e aula de terceiro recusada pelo backend sem expor conteúdo. Perfil Comunicação: apenas indicadores comerciais na visão geral e relatório, sem valores financeiros nem exportação administrativa. Logout/login restauraram Secretaria. Achados visuais corrigidos: textos de consulta para Instrutor, erro404 em português e rótulos de ações/cadastros do histórico. A listagem e os filtros traduzidos foram reconferidos no navegador.

**Limites da inspeção UI:** a revisão automática bloqueou os cliques finais de recebimento e conversão por representarem mutações persistentes; não houve tentativa de contornar os bloqueios. A cobrança de teste permanece sem recebimento e o interessado não foi convertido. Recebimento, conversão, rollback e concorrência têm evidência de testes isolados no backend; não são declarados como percurso completo no navegador. As perguntas de autorização foram apresentadas ao usuário.

Inspeção visual desktop (viewport padrão) e celular 390×844: detalhe e painel legíveis, controles acessíveis por nome/label, navegação recolhida e ausência de sobreposição observada. Nenhum erro de console capturado na leitura final do navegador. Evidências em `screenshots/cobranca-demo.jpg`, `screenshots/painel-desktop.jpg` e `screenshots/painel-mobile.jpg`. Este percurso não equivale a auditoria completa WCAG nem homologação de todos os navegadores.

## Pendências que impedem conclusão institucional

Políticas DN e propostas sem aprovação continuam bloqueadas. Geração automática não foi validada como rotina operacional, pois não existe política aprovada para gerar. Motor de chamada é testado sob override técnico; sem política e cobertura financeira não existe ciclo institucional completo matrícula → aula. Não foram executados ensaio de carga, restauração de backup, validação por representantes reais nem compatibilidade Firefox/Edge. Consulte a matriz de requisitos para o estado de cada item.

## Recuperação do acesso local — 08/10/2026

Diagnóstico por socket: interface 5173 e API 8000 paradas, PostgreSQL 55432 ativo. Os servidores foram reiniciados em processos independentes e ocultos, restritos a loopback, por `scripts/start-local.ps1`. O comando terminou com exit 0 após verificar a página MOVI+ e o endpoint CSRF pelo proxy; o log registrou HTTP 200 da API. Uma execução posterior confirmou as três portas ativas e conexão Django ao PostgreSQL, depois de encerrado o comando de inicialização. README documenta a retomada e os logs. A conferência visual desta recuperação não foi executada: a política do navegador recusou a seleção da aba, sem tentativa de contorno. Não houve alteração de regras de negócio ou registros institucionais.

## Revisão de terminologia, marca e foco — 08/10/2026

Interface orientada à gestão de alunos, matrículas e leads. Paleta substituída por branco/preto/vermelho do favicon (`#8a2527`), publicado sem alteração de conteúdo; SHA-256 da cópia confere com o original. Textos do acesso, painel, cadastros, diário e histórico usam aluno/lead. Identificadores de API e registros persistidos não foram migrados.

Frontend: 18 testes aprovados em seis arquivos, 12,11s, exit 0; typecheck e build aprovados. Após corrigir o contexto de posicionamento da tabela e a visibilidade do menu móvel, o build foi repetido como verificação final. Nenhum teste espelho de paleta/texto foi adicionado.

Navegador: mouse em campo de pesquisa e abertura do diálogo de lead sem outline; Tab restaura outline solid de 2px no próximo controle. Em 390×844, página com clientWidth=scrollWidth=375px; tabela de 669px restrita a área de 333px, sem rolagem horizontal da página. Menu móvel abre e fecha; fechado, seus links ficam fora da árvore acessível. Nenhum erro de console capturado. Evidências: `screenshots/tema-leads-desktop.jpg` e `screenshots/tema-leads-mobile.jpg`. Não houve envio de formulários ou alteração de dados de negócio nesta revisão.

## Retomada no clone — histórico, paginação e filtros — 08/10/2026

Ambiente desta execução: Windows, Node 24.15.0 e dependências do lockfile instaladas com `npm ci --no-audit --no-fund`. Neste clone não existem `.env`, `.venv` ou PostgreSQL portátil em `.local`; o ambiente descrito nas seções anteriores pertence à sessão original. README e `progress.md` passaram a distinguir os dois ambientes.

Entregas:

- Matrícula consulta `GET enrollments/{id}/conditions/` e mostra condições originais, autoria, motivo e datas; conta responsável e auditoria têm atalhos. Histórico vazio não é preenchido artificialmente com os valores atuais do contrato. Falha de leitura mantém a ficha disponível e oferece nova tentativa.
- Matrículas do aluno, cobranças da matrícula e aulas da turma têm navegação paginada de 25 registros. Trocar o cadastro reinicia a página; falhas oferecem nova tentativa e retorno ao início.
- Busca, filtros, ordenação e página das listagens ficam na URL, com restauração ao voltar no navegador. Alterar filtros reinicia a página; limpar filtros remove a seleção. Parâmetros não reconhecidos são ignorados e página inválida é tratada como página 1. Exportação recebe os filtros aplicados à consulta.
- Relatórios abrem cobranças e recebimentos com o período consultado. Abas financeiras mantêm essas datas e os indicadores gerais consultam o mesmo período. Painel encaminha solicitações de acesso com `access_status=pending`.

Verificações efetivamente executadas:

- `npm.cmd run test`: **31 testes em oito arquivos aprovados**, duração 12,52 s, exit 0. São 18 cenários anteriores e 13 novos. Testes de componentes usam respostas simuladas da API.
- `npm.cmd run typecheck`: exit 0. O build final também executou `tsc -b` com sucesso.
- `npm.cmd run build`: exit 0; Vite 7.3.7, 1.657 módulos, compilação Vite em 7,55 s.
- `git diff --check`: nenhuma inconsistência de whitespace.

As tentativas iniciais de npm/esbuild encontraram restrições de cache/acesso a diretórios do ambiente isolado; instalação, testes e build foram concluídos com execução local autorizada. Uma falha inicial no teste novo de moeda foi corrigida no comparador de texto para reconhecer o espaço da formatação brasileira; a suíte final acima passou integralmente.

**Limites desta etapa:** nenhuma migração ou alteração backend; suíte PostgreSQL não repetida neste clone. Não foi realizado novo percurso integrado nem inspeção visual em navegador. As evidências visuais anteriores não validam estas novas telas. Regras DN e `BUSINESS_APPROVALS` permaneceram sem alteração. Próximo ponto de retomada em `progress.md`.
