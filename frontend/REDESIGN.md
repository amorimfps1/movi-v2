# Redesign operacional do MOVI+

## Auditoria e plano de implementação

A secretaria abre o MOVI+ para encontrar pessoas e conferir vínculos, horários e obrigações. A coordenação trata exceções e consulta indicadores. Instrutores precisam chegar à chamada e à elegibilidade de cada aula. Comunicação acompanha leads e conversões no seu escopo.

O vocabulário visual parte da ficha de cadastro, da agenda, do diário, do contrato, da parcela e do comprovante. Branco de papel, preto de escrita, cinza de superfícies, vermelho institucional e vermelho suave para impedimentos formam a paleta. A assinatura é a sequência Lead → Aluno → Matrícula → Participação, com a decisão de participação e suas razões junto da rotina de chamada. No EcoWork, o mesmo cuidado distingue vigência e dívida. A escala Manrope usa corpo de 14 px, títulos de seção de 20 px e títulos de página de 28–40 px. A base é de 4 px, com comandos de 44 px, intervalos de 12–16 px nos grupos e 24–40 px entre tarefas. Superfícies neutras e divisórias de linha organizam dados. O vermelho concentra ação, foco e impedimentos. A leitura editorial aparece na escala e na assimetria de agenda, ficha e análise. Movimento decorativo e mídia de campanha foram descartados para as rotinas transacionais.

| Ordem e módulo | Problema encontrado | Solução | Critério de aceitação |
| --- | --- | --- | --- |
| 1 · Shell e UI | Grupos acumulam informação, o perfil disputa espaço com a orientação, a gaveta móvel não trata Escape e faltam nomes nas regiões de tabelas roláveis. | Navegação lateral discreta, área corrente no topo, gaveta móvel com foco e Escape, controles nativos e região reutilizável de tabela. | Atalhos de navegação, indicação de rota e tema acessíveis. Cada perfil mantém seu escopo. Teclado pode abrir, percorrer e fechar o menu. |
| 2 · Dashboard | Totais aparecem antes da agenda. Comunicação recebe uma agenda sem aulas. | Agenda com eixo de horário e ações prioritárias, pendências no lado, indicadores após o trabalho do dia. Acesso comercial lidera para comunicação. | A primeira tarefa depende do perfil. Horários, contagem e valores vêm dos endpoints atuais. Vazio, falha, recarga e acesso à lista completa distinguíveis. |
| 3 · ResourceList | Filtros e tabela ficam encaixotados. Alguns filtros perdem contexto e alterações descartam o período herdado do financeiro. | Faixa de busca e filtros com rótulos, resultados em tabela e ações na linha. Manter parâmetros de contexto enquanto se altera a consulta. | Busca, ordenação, filtros, paginação, ações e confirmação de arquivamento acessíveis. Tabelas largas rolam na própria região. |
| 4 · RecordDetail e aluno | A identificação perde destaque e as seções têm peso equivalente. | Status no cabeçalho, índice de seções e ficha aberta, com dados cadastrais, vínculos e ações agrupados. Encontros lideram o recorte de turma. | Seções navegáveis por teclado. Lead, pessoa, aluno e matrícula mantêm seus rótulos, ligações e permissões. |
| 5 · EnrollmentDetail | Suspensões e comandos contratuais antecedem a decisão corrente. Histórico se parece com mais um formulário. | Situação administrativa no título, decisão de aula e contrato à frente, cobranças e histórico em sequência. Datas conduzem a linha do tempo. | Estado e motivo da participação continuam explícitos, inclusive em falha. Cobranças e datas, renovação, suspensão e cancelamento mantêm os contratos existentes. |
| 6 · Academic | Aula repete data e responsável antes da chamada. Experimentais aparecem antes dos alunos elegíveis. | Diário com faixa de data, horário e responsável, chamada como área principal, experimentais em seção própria. Agenda por data acessível a partir da lista. | Instrutor percorre alunos elegíveis, registros anteriores, bloqueios e experimentais. Confirmação, atualização e correção preservam regras e auditoria. |
| 7 · Finance e EcoWork | Resumos e contratos repetem painéis; parcelas e dívida competem com cobertura. | Extrato financeiro com valores alinhados, navegação de cobranças/recebimentos e ficha monetária. Contratos EcoWork em sequência, cobertura e dívida em regiões distintas, histórico por contrato. | Mesmas definições e datas. Pagamento, correção, devolução e cancelamento continuam sujeitos à conferência e aos controles atuais. |
| 8 · Reports | Vários painéis precedem o intervalo aplicado, e consultas de períodos diferentes têm peso igual. | Período aplicado no topo, índice analítico, seções abertas e tabela. Visual proporcional para dados de ocupação válidos. | Intervalos e métodos visíveis. Base atual, fluxo comercial e financeiro claramente identificados. Sem inferir valores ausentes. |

As decisões seguem os contratos 2026, a matriz de requisitos e as decisões vigentes do EcoWork. A validação inclui os cinco tamanhos pedidos, zoom, temas, teclado, permissões e operações representativas em ambiente isolado. O registro de verificação discriminará os fluxos e estados observados.

## Implementação e heurísticas

As decisões abaixo seguem as [dez heurísticas de Jakob Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/).

| Heurística | Aplicação no MOVI+ |
| --- | --- |
| Visibilidade do status do sistema | Consultas anunciam carregamento, resultado e falha. Matrícula, diário e fluxos financeiros mostram o estado e o resultado da operação. |
| Correspondência com o mundo real | Agenda em São Paulo, diário de aula, vencimento, vigência, cobertura e saldo usam o vocabulário da rotina do MCJB. O horário normal é identificado como horário da turma. Reposições usam seu horário registrado. |
| Controle e liberdade | Fichas oferecem retorno e navegação por seções. Modais mantêm cancelar e Escape quando a operação permite fechar, com retorno de foco ao comando. |
| Consistência e padrões | Cabeçalhos, ações, avisos, paginação, status e regiões de tabela compartilham os componentes e tokens. A composição muda conforme a tarefa. |
| Prevenção de erros | Confirmações, justificativas, validações e permissões continuam ligadas às operações reais. Cobertura, dívida, situação administrativa e participação têm rótulos próprios. |
| Reconhecimento | Filtros nomeados, estado no título, área corrente, período aplicado e índices dão contexto durante a consulta. |
| Flexibilidade e eficiência | Agenda de hoje, pendências filtradas, atalhos por perfil, busca por Enter e links para cobranças e recebimentos no período. |
| Design estético e minimalista | Camadas neutras e divisórias de dados substituem o agrupamento repetido em caixas. A agenda, a ficha, o extrato e a análise usam eixos próprios. |
| Diagnóstico e recuperação de erros | Nova tentativa nas consultas principais e nas seções analíticas, recuperação de filtro vazio e retorno à primeira página quando disponível. |
| Ajuda e documentação | Motivos de elegibilidade, funcionamento dos filtros EcoWork, definições de indicadores e efeitos de operações aparecem junto ao contexto. |

O painel consulta o horário das turmas pelos endpoints autorizados. Para instrutores, aulas com substituição e sem horário de reposição podem aparecer com horário indisponível. O gráfico de ocupação usa a porcentagem da API e mantém o valor textual junto à escala. O EcoWork soma as parcelas abertas e vencidas em centavos para exibir o saldo da contratação. O nome na linha da tabela abre a ficha completa para consulta de vínculos, estado e histórico.

### Arquivos

| Área | Arquivos |
| --- | --- |
| Shell, componentes e estilos | `src/App.tsx`, `src/ui.tsx`, `src/main.tsx`, `src/styles.css`, `src/layouts.css` |
| Agenda operacional e dados | `src/Dashboard.tsx`, `src/resources.tsx` |
| Fichas e experiência acadêmica | `src/RecordDetail.tsx`, `src/EnrollmentDetail.tsx`, `src/EnrollmentConditions.tsx`, `src/Academic.tsx` |
| Financeiro, EcoWork e análise | `src/Finance.tsx`, `src/EcoWork.tsx`, `src/EcoWorkFinancialActions.tsx`, `src/ecowork.css`, `src/Reports.tsx` |
| Documentação e evidência | `DESIGN.md`, `REDESIGN.md`, `../docs/screenshots/redesign/` |

## Verificação

Ambiente de 30/11/2026 em horário de São Paulo. Edge em Windows controlado pelo Playwright, com Vite local, API Django local e banco SQLite isolado preenchido pelo `seed_demo`. Os cadastros, aulas, pagamentos e devoluções criados para as verificações são sintéticos. A UI consultou os endpoints reais dessa instância.

- **Suíte frontend.** `npm run typecheck`, `npm run test` e `npm run build` passaram. A suíte executou 49 testes em 12 arquivos. O Vite emitiu aviso de bundle JavaScript acima de 500 kB minificados.
- **Navegador.** A matriz cobriu 150 combinações de rota, tema e largura. Foram exercitados 15 recortes, incluindo painel, pessoas, alunos, leads, matrículas, ficha de pessoa, ficha de matrícula, aulas, turma, chamada, financeiro, cobrança, recebimento, EcoWork e relatórios, nos temas claro e escuro em 320, 390, 768, 1024 e 1440 px. A medição final encontrou rolagem horizontal somente nas regiões de tabela. Ao longo da verificação, foram corrigidos o retorno de foco do modal e o overflow no painel em 768 px e no relatório em 320 px.
- **Teclado e estados.** Menu móvel aberto por Enter, foco movido para a navegação e Escape retornou ao botão. Escape no formulário retornou ao comando que abriu o diálogo. O índice de seções moveu o foco ao destino. Testados alternância e persistência do tema, foco visível, preferência por movimento reduzido e reflow da listagem de pessoas com zoom CSS de 200% em viewport de 1024 px. A consulta simulou uma resposta 503 para verificar erro, recuperação, vazio filtrado e limpeza da busca.
- **Coordenação.** Cadastro, busca, edição, recarga com texto longo e arquivamento de pessoa. Conversão de lead, nova matrícula, cronograma e consulta da elegibilidade bloqueada. Conclusão da chamada com e sem participantes e consulta da frequência. Registro de recebimento e abertura do comprovante. Contratação EcoWork, confirmação obrigatória de pagamento, vigência, histórico e devolução. Consulta de período, filtro, navegação para cobranças e recebimentos com datas, exportação CSV e ocupação por turma.
- **Outros perfis.** Secretaria acessou cadastro e agenda e recebeu restrição em contas e perfis. Instrutor acessou o diário sem criação de aula e recebeu restrição no financeiro. Comunicação abriu leads em leitura pelo painel e recebeu restrição no cadastro de pessoas.
- **Contraste.** Razões calculadas a partir dos tokens. Texto secundário sobre a tela, 7,23:1 no claro e 10,56:1 no escuro. Texto terciário, 5,16:1 e 7,30:1. Texto do botão primário, 8,84:1 e 7,84:1. Contorno do campo sobre a superfície do campo, 3,13:1 e 3,82:1. [WCAG 2.2](https://www.w3.org/TR/WCAG22/#contrast-minimum)

### Capturas

| Tela | Evidência |
| --- | --- |
| Agenda com aulas do dia | [Desktop claro](../docs/screenshots/redesign/painel-light-1440.jpg) · [Mobile claro](../docs/screenshots/redesign/painel-light-390.jpg) |
| Consulta de pessoas | [Desktop claro](../docs/screenshots/redesign/pessoas-light-1440.jpg) |
| Ficha de pessoa e matrícula | [Pessoa](../docs/screenshots/redesign/ficha-light-1440.jpg) · [Matrícula escura](../docs/screenshots/redesign/matricula-dark-1440.jpg) |
| Diário e formulário | [Chamada escura](../docs/screenshots/redesign/chamada-dark-390.jpg) · [Cadastro mobile](../docs/screenshots/redesign/formulario-mobile.jpg) |
| Financeiro e EcoWork | [Extrato](../docs/screenshots/redesign/financeiro-light-1440.jpg) · [Cobertura, saldo e histórico](../docs/screenshots/redesign/ecowork-mobile-pago.jpg) |
| Relatórios | [Financeiro por período](../docs/screenshots/redesign/relatorios-light-1440.jpg) · [Ocupação por turma](../docs/screenshots/redesign/ocupacao-desktop.jpg) |

### Revisão visual

Avaliação restrita às rotas, temas e estados da matriz acima. As notas usam a escala de 0 a 5 da rubrica da skill.

| Dimensão | Resultado e evidência |
| --- | --- |
| Layout | 4 J/T · Agenda, tabela, ficha, chamada e análise têm composições reconhecíveis nas capturas. |
| Alinhamento | 4 J · Eixos consistentes entre título, filtros, colunas e valores. |
| Hierarquia | 4 J · Rotina principal vem primeiro no painel e na chamada. A ficha destaca identidade e estado. |
| Proximidade | 4 J · Status e motivo juntos na matrícula, cobertura e vigência agrupadas no EcoWork. |
| Equilíbrio | 4 J · Agenda ocupa a maior parte do painel, e o resumo cadastral tem peso secundário no relatório. |
| Consistência | 4 J/T · Temas, estados, botões e navegação seguem os componentes compartilhados. |
| Cores | 4 J · Vermelho institucional marca ação e impedimentos. Status também têm texto. |
| Contraste | 4 J/T · Pares principais medidos nos dois temas. Revisão completa de estados e componentes pendente. |
| Espaçamento | 4 J/T · Escala de 4 px e mudanças de composição observadas nas capturas e nos cinco tamanhos. |
| Usabilidade | 4 J/T · Fluxos representativos concluídos, incluindo erro e recuperação da listagem. |
| Responsividade | 4 T · Matriz de larguras, tabelas roláveis e reflow de pessoas no zoom CSS. |
| Acessibilidade | 3 T · Foco, Escape, índices e rótulos verificados no Edge. Tecnologia assistiva e teclado móvel nativo pendentes. |
| Qualidade das animações | 4 J/T · Menu sem transição de layout. Preferência por movimento reduzido ativada na verificação do navegador. |
| Desempenho | NV · Build medido. Tempos e fluidez em dispositivos de uso ainda precisam de medição. |

### Checklist comercial

| Critério | Estado e evidência |
| --- | --- |
| Domínio profissional | NV · O ambiente verificado é local. |
| Ícones | Conforme no recorte · Lucide nos controles observados. |
| Favicon | Conforme no recorte · Resposta HTTP do ícone no Edge e artefato em `dist`. |
| Identidade visual | Conforme no recorte · Wordmark, marca, Manrope e dois temas observados. |
| Espaçamento | Conforme no recorte · Capturas desktop e mobile e matriz de larguras. |
| Selos de plataforma | Conforme no recorte · As telas observadas exibiram o aviso institucional do ambiente demo. |
| Teclado virtual | NV · Android e iOS com teclado nativo estavam fora do ambiente de teste. |
| Documentos legais e privacidade | NV · Revisão documental e configuração de produção fora do ambiente de teste. |
| Promessas | NA · Rotinas administrativas apresentam registros e definições do sistema. |
| Avaliações | NA · As rotinas verificadas não exibem avaliações ou depoimentos. |
| Enumeração | Conforme no recorte · A trilha usa nomes de etapas. Números do cadastro e de parcelas identificam registros. |

Permanecem pendentes teclado virtual em Android e iOS, tecnologia assistiva, zoom nativo em outros navegadores, medição de desempenho com dispositivos de uso e verificação em PostgreSQL ou produção. A cobertura de navegador é representativa e deixa variantes de cancelamento, correção e permissões combinadas para verificação adicional.
