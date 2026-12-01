# Direção MOVI+

O [redesign operacional](REDESIGN.md) registra o plano por módulo, as composições adotadas e as evidências de verificação.

## Filtros de consulta

Os selects de listagens e do EcoWork usam rótulo integrado, valor em destaque e a mesma superfície da busca. O estado aplicado usa a tinta institucional. A altura compartilhada é de 52 px. A faixa de busca e filtros mantém uma linha quando há espaço e redistribui os controles em telas estreitas.

A seleção usa o elemento HTML nativo. Em navegadores compatíveis, o menu aberto herda o tema e marca a opção selecionada. A interação por toque mantém o seletor da plataforma. [Seletores HTML personalizáveis](https://developer.chrome.com/blog/a-customizable-select)

No Edge, foram verificadas 60 combinações de rota, largura e tema em Pessoas, Leads, Matrículas, Aulas, Financeiro e EcoWork. Conferidos foco, setas, Escape, limpeza de filtros, preservação do período financeiro e atualização em emulação de toque. [Menu desktop](../docs/screenshots/redesign/filtros-pessoas-desktop.jpg) · [Menu mobile escuro](../docs/screenshots/redesign/filtros-pessoas-mobile-escuro.jpg)

## Cadastro central e consultas — 05/11/2026

Intenção: secretaria identifica a pessoa e verifica vínculos e dívidas anteriores antes de registrar outra operação. Domínio: cadastro, matrícula, contratação, parcela, vigência, vencimento e quitação. Assinatura preservada: cobertura do plano e saldo financeiro são informações distintas, com resumo de todo o histórico ao lado da ficha. Evitados novos indicadores decorativos, paleta adicional e controles customizados.

Hierarquia: nome da pessoa abre a ficha; resumo destaca os valores em lista de definições; filtros precedem contratos e não ocultam parcelas históricas dentro de cada contrato. Paleta/superfícies: branco, preto, cinza dos controles, vermelho da marca e vermelho suave de impedimentos, herdando tokens e temas existentes. Profundidade: bordas discretas, sem sombras novas. Manrope e pesos existentes; base 4px, campos separados por 16px e seções por 24px. Filtros em grid responsivo, controles nativos e Field/Button/Notice existentes. Inspeção desktop e celular sem overflow; detalhes em `docs/ecowork-implementacao.md`.

## EcoWork — 04/11/2026

Intenção: secretaria localiza o frequentador, confere validade e pendências e registra somente recebimentos confirmados. Domínio: pessoa, condomínio associado, residência conferida, plano, parcela, cobertura e quitação. Assinatura: condição associativa → desconto preservado → primeira parcela → vigência, com cobertura sempre separada do saldo financeiro.

Paleta existente: branco/papel, preto/texto, cinza dos controles, vermelho da marca e vermelho suave dos impedimentos; temas claro/escuro herdam os tokens existentes. Hierarquia: busca da pessoa e contratação no topo, nome do frequentador em 20px/600, condições em quatro colunas, parcelas logo abaixo. Evitados cards genéricos de indicadores, nova paleta verde e controles customizados. Manrope, base 4px, cartões 24px (16px no celular), intervalo 24px e controles existentes preservados; bordas discretas e superfícies sem sombras novas.

Componentes novos `EcoWork`, contratação, recebimento e manutenção de vínculos reutilizam Button/Field/Modal/Notice e elementos nativos. Tabela usa `.table-scroll`, região nomeada acessível por teclado. Preço confirmado aparece em 28px; pagamento exige conferência explícita, com erro preservado no formulário. Desktop/celular inspecionados em Chrome; overflow corrigido e página 390/390px. Evidências e limites em `docs/ecowork-implementacao.md`.

## Contratos e chamada — 03/11/2026

Mantida a direção branca/preta/vermelha, Manrope e componentes existentes. Contrato destaca vigência, parcelas, total e taxa separados; ações de regularizar/renovar usam flex com quebra e intervalo de 12px, margem superior de 16px. Chamada distingue bloqueio de marcação e oferece correção com motivo. Mensagem de cobrança preserva revisão do destinatário/texto e confirmação separada de envio manual. Formulário inspecionado em desktop e celular, ficha em celular; limites em `docs/verification.md`.

## Checkpoint — consultas e histórico — 08/10/2026

Histórico das condições comerciais acrescentado à ficha da matrícula com os componentes existentes: seção, lista de definição, datas locais e links para autoria/auditoria. As seções da coluna usam intervalo de 24px e mantêm a paleta e tipografia vigentes. Histórico vazio e erro de consulta possuem mensagens distintas e nova tentativa.

Matrículas do aluno, cobranças da matrícula e encontros da turma usam a paginação compartilhada. Listagens mantêm busca/filtros/página no endereço e oferecem “Limpar filtros”. Relatórios possuem caminhos separados para cobranças e recebimentos no período consultado; abas financeiras preservam as datas. Testes de componentes e build aprovados; inspeção visual destas alterações em navegador ainda pendente conforme `docs/progress.md`.

Direção vigente aprovada pelo usuário em 08/10/2026: sistema de gestão de **alunos, matrículas e leads**, com branco, preto e vermelho da marca em `favicon.ico`. Domínio: cadastro do aluno, lead, matrícula, condição comercial, cobrança, recebimento e chamada. Assinatura: Lead → Aluno → Matrícula → Participação, mantendo a distinção entre cadastro e elegibilidade. A paleta anterior marfim/verde/azul/âmbar foi substituída.

## Checkpoint — revisão de marca e interação

Intent: secretaria e demais perfis consultam alunos e leads e administram matrículas; apresentação objetiva de gestão. Hierarchy: título da rotina, ação principal e informações do vínculo preservam a ordem existente. Palette: branco `#ffffff` nas superfícies, preto `#111111` no texto e na área institucional do acesso, vermelho `#8a2527` extraído do favicon nas ações, links, navegação ativa e impedimentos. Cinzas neutros organizam metadados, controles e estados informativos/confirmados; fundo vermelho suave acompanha avisos. Depth: bordas pretas de baixa opacidade, sem sombras decorativas. Surfaces: branco e cinza neutro inset. Typography: Manrope local e escala existente. Spacing: base 4px, controles 44px, linhas 56px e áreas 24–40px preservados. Evitam-se cores adicionais, linguagem de portal estudantil e contorno de containers ao clicar.

Interação: pointerdown identifica uso de mouse/toque e suprime outlines de clique. Tab e teclas de navegação restauram o indicador vermelho de foco em controles; containers com tabindex=-1 não recebem contorno. Bordas estruturais dos campos permanecem. Favicon original publicado sem alterações em public/favicon.ico.

QA da revisão: navegador confirmou fundo branco e marca `#8a2527`; mouse em campo e abertura de diálogo produzem outline=none; Tab produz foco solid de 2px no botão seguinte. Em 390×844, a rolagem horizontal fica restrita à tabela: clientWidth/scrollWidth da página iguais a 375px, tabela 669px dentro de área 333px. O container da tabela estabelece o contexto para labels acessíveis posicionados; navegação móvel fechada fica invisível e fora da ordem de foco. Menu abre e fecha pela seleção da rotina. Evidências em docs/screenshots/tema-leads-desktop.jpg e tema-leads-mobile.jpg.

## Checkpoint — estrutura, autenticação, painel, alunos, matrícula

Intent: secretaria conduz cadastros e matrículas com clareza. Hierarquia: agenda do dia é foco do painel; nome e vínculo focam o aluno; ação principal única em cada formulário. Palette: branco, preto e vermelho da marca. Depth: bordas sutis, sem elevação decorativa. Surfaces: branco e controles neutros levemente inset. Typography: Manrope local, corpo 14px, escala 14/16/20/28/36, peso e cor separados em quatro níveis. Spacing: base 4px, controles 44px, linhas 56px; seção 32px e área principal 40px.

Componentes compartilhados: Button 44px, radius 8px; Field labels 13px/600; Modal nativo com gestão de foco; Notice com resultado textual e IDs DN; tabela responsiva com overflow restrito à área de dados. Nenhum gráfico ou preenchimento artificial. Layout compacto em mobile com navegação colapsável.

## Checkpoint — fichas, oferta e conversão

Intent: secretaria confere identidade e oferta antes de confirmar vínculos. Hierarchy: nome da ficha e ação de próximo passo; informações estáveis em lista de definição e aulas em agenda. Palette: branco para documentos, preto para informações, vermelho para ação e impedimentos. Depth: somente bordas suaves. Surfaces: branco e controles inset neutros. Typography: mesma escala Manrope, título 28–32px, metadados 10–12px. Spacing: ficha 24px, informação 16px, controle 44px, base 4px. Conversão confirma identidade e informa separação entre aluno, matrícula e participação.

## Checkpoint — financeiro, diário, acesso e relatórios

Intent: registrar apenas recebimentos conferidos, observar elegibilidade e tomar decisões de acesso rastreáveis. Hierarchy: devido/recebido separados no documento financeiro; bloqueio institucional precede marcações do diário; função e vínculo focam o diálogo administrativo; período precede indicadores no relatório. Palette: preto/cinza para confirmação e informação, vermelho da marca para pendências e impedimentos, com ícones e texto identificando cada situação. Depth: bordas suaves e divisões consistentes. Surfaces: nenhuma sombra ou gradiente novo. Typography: valores tabulares em 24–36px, condições 12px e definições 10–11px. Spacing: mesma base 4px, controles 44px, seções 24px, colunas 24px. Relatório separa população comercial, contagem cadastral atual e datas financeiras; não inventa taxas, metas ou repasses.

## Verificação do marco representativo

Coordenador confirmou em navegador real: login administrativo → painel PostgreSQL → criar aluno → detalhe → matrícula → reload com persistência; desktop e viewport mobile 390×844 sem sobreposição. Ajustes decorrentes: identificação demo movida para o Shell e sugestão do valor padrão após selecionar turma. Manrope embutida com subset latin; nenhuma dependência remota de fonte.

Diário concluído consulta marcações originais em GET attendance; nenhuma frequência histórica é recalculada com a elegibilidade atual. Percentuais e alertas continuam condicionados. Navegação por pathname retorna ao início do conteúdo e move foco para o main; sidebar mantém rolagem independente. Sessão revalidada em403 de recursos, sem encerrar uma sessão aprovada por uma recusa operacional; troca de função/usuário e logout descartam cache privado.

QA por perfil: listagens do instrutor usam “SEU DIÁRIO” e descrevem consulta ao escopo autorizado, mantendo hierarquia, paleta, superfícies, Manrope e espaçamento existentes. Erros404 apresentam mensagem neutra em português e preservam a resposta estruturada para tratamento interno.

Histórico: ações e cadastros afetados têm apresentação centralizada em português, abrangendo os 24 códigos de ação e 10 tipos atualmente emitidos pelo backend. Filtros usam rótulos legíveis e preservam os valores técnicos no transporte; pesquisa orienta a consulta pelo motivo registrado. A ficha conserva os dados originais do evento.
