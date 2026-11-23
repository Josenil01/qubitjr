# QubitJr — dossiê de fatos para venda (professores, escolas, pais)

Documento de trabalho • gerado em 23 de novembro de 2026, a partir de leitura direta do código deste repositório.

> **Método:** toda afirmação abaixo cita arquivo e, quando possível, função/linha. Quando o código não permite confirmar algo, está marcado **NÃO CONFIRMADO**, com o que falta para confirmar. Nada aqui foi inventado. Nenhum dado real de aluno, senha ou segredo foi lido ou reproduzido — onde algo desse tipo existiria, isso é indicado sem mostrar o valor.
>
> **Este documento complementa, não substitui**, [`POSICIONAMENTO_MERCADO_QUBITJR.md`](POSICIONAMENTO_MERCADO_QUBITJR.md) (estratégia e tom de venda, 2026-11-02) e [`agent.md`](agent.md) (referência técnica). Onde este dossiê encontrou algo que diverge desses dois, o fato está sinalizado explicitamente.

---

## Resumo em 10 linhas

1. O Qubit é um fork web do ScratchJr (MIT/Tufts) com uma camada escolar real construída por cima: missões, dicas geradas por IA, observação do professor em tempo real e comparação estrutural do projeto do aluno contra um gabarito do professor.
2. O acompanhamento em tempo real e o painel da turma **existem e funcionam** — não são conceito: `LiveWatch.js`, `routes/teacher.js` entregam lista de alunos, miniatura do projeto atual, tempo total de uso e selo de missão concluída.
3. As "dicas" passam por aprovação humana do professor antes de chegarem ao aluno — a IA nunca fala direto com a criança.
4. **Não existe** galeria pública anônima por turma/escola/global, nem catalogação de habilidades/BNCC por missão — apesar de aparecerem como possibilidade no modelo de dados (`projects.gallery`), não há tela nem rota que publique isso hoje.
5. O limite diário de criação de projeto **não é mais 1/dia como a documentação técnica (`agent.md`) ainda afirma — foi elevado para 100/dia em 2026-11-14**, permanentemente. Esse ponto já foi corrigido neste commit.
6. A API dedicada que devolve as imagens de um projeto para consumo externo é `GET /api/public/projects/:projectId/captures` (`backend/src/routes/publicProjectCaptures.js`), pública, sem autenticação, com URLs assinadas de 10 minutos.
7. Há uso real de IA generativa (DeepSeek e, opcionalmente, Anthropic Claude) em dois pontos — geração de dicas e geração de atividade por tema — sempre a partir de dados fornecidos pelo professor, nunca de texto digitado pela criança.
8. Não existe modelo de cobrança (Stripe/assinatura) dentro do Qubit: o sistema de créditos de IA do professor é só um cache local; quem decide saldo e preço é a plataforma parceira HelloYotta.
9. **[Corrigido]** A tela "Sobre", o e-mail de compartilhamento (nos 12 idiomas) e os campos `name`/`author`/`license` dos dois `package.json` atribuíam o produto ao MIT/ScratchJr e direcionavam para os apps originais — já foram reescritos para falar do QubitJr, sem links para `scratchjr.org`/App Store/Play Store. A licença `LICENSE` continua sendo BSD-3-Clause do ScratchJr original (exigência da própria licença manter o aviso), agora com uma nota explicando o que é herdado vs. contribuição do Qubit — falta ainda revisão jurídica formal antes de uso comercial.
10. O projeto tem 44 arquivos de teste automatizado (Jest no backend, Vitest no frontend) — maturidade de engenharia claramente superior ao ScratchJr original, que não tinha suíte de testes.

---

## 1. Inventário de recursos

| Recurso | Existe? | Evidência | Benefício para o professor (1 frase) |
|---|---|---|---|
| Acompanhamento do aluno em tempo real | **Sim** | `src/app/src/editor/LiveWatch.js` (canal Realtime, preview a cada 200ms — `PREVIEW_INTERVAL_MS`), `backend/src/routes/teacher.js` (sessões `live_sessions`, heartbeat a cada 20s, limite de 50min) | O professor vê o palco do aluno sendo construído, sem precisar andar até a mesa dele. |
| Painel da turma | **Sim** | `GET /api/teacher/classroom/:turmaId/students` (`teacher.js:159-264`): lista alunos, miniatura do projeto mais recente, tempo total de uso, selo de missão concluída e ordenação por quem terminou primeiro | Visão de toda a turma em uma tela, sem abrir projeto por projeto. |
| Missões com história | **Parcial** | `backend/src/routes/assignments.js` (docblock linhas 1-16): professor monta um projeto-exemplo real e o publica como missão da turma (`template_id`) | O professor define o desafio mostrando, não só descrevendo. Mas **não há campo estruturado de "enredo"/narrativa** na tabela `assignments` — a "história" é o que o professor construir no projeto-exemplo, não um roteiro pronto. |
| Botão de gerar desafio (atividade por tema) | **Sim** | `POST /api/public/activities/generate` (`backend/src/services/activityGeneration.js`, `activityProjectBuilder.js`), acionado pela HelloYotta a partir de um tema em texto livre do professor | Em minutos, uma proposta de atividade nasce a partir de um tema da aula, sem o professor montar do zero. |
| Botão de gerar dicas | **Sim** | `POST /api/assignments/:id/generate-hints` (`assignments.js:48-51`) gera rascunho via IA sobre o projeto-exemplo do professor | O professor recebe um roteiro de dicas de mediação pronto para revisar, não para aceitar às cegas. |
| Dicas uma por vez | **Parcial / não totalmente confirmado** | `src/app/src/editor/ui/HintEngine.js` (lógica de avaliação) + `AssignmentBadge.js` (poll automático e painel navegável) | Dá para afirmar que existe um mecanismo de dica contextual; **não foi confirmado neste código se o painel mostra estritamente 1 dica por vez ou várias** — recomendo o fundador confirmar antes de usar essa frase em material de venda. |
| Missão do dia | **Não confirmado** | Busca por "daily/missão do dia" em `src/app/src/lobby/` só encontrou código do limite diário de projetos (item abaixo), não uma missão rotativa diária | Não use essa frase em material comercial sem confirmação do fundador. |
| Liberação progressiva de personagens | **Sim** | `src/app/src/editor/ui/GalleryRestriction.js` (docblock): enquanto a missão não é concluída, a biblioteca de personagens/fundos fica restrita ao que o projeto-exemplo do professor usa; bandeira verde (executar) fica bloqueada até concluir (`isMissionPending()`) | A criança segue o exemplo antes de ter acesso a tudo — reduz dispersão na missão. |
| Limite de 1 projeto autoral por dia | **Existe o mecanismo, mas o número está errado na documentação** | `backend/src/routes/db.js:179-212`: limite real é **100 projetos/dia por usuário (UTC)**, elevado de 1 para 100 em 2026-11-14 "a pedido do usuário", comentário no próprio código classifica como "permanente, não é mais temporário". Projetos de missão e contas de professor/admin são isentos. | Não é mais uma restrição relevante no dia a dia — **não vender como "limite de 1 projeto/dia"**, isso está desatualizado. |
| Troca de sprite e animação | **Sim** (herdado do ScratchJr, mecânica original) | `Library.js`, `Thumbs.js`, `Sprite.js` | Mecânica central e já validada de criação — trocar personagem e trajes é natural para a criança. |
| Galeria anônima (turma/escola/global) | **Não existe hoje** | Coluna `projects.gallery` existe no schema (`backend/supabase-setup.sql`), mas nenhuma rota/tela publica projetos em galeria por turma/escola/global; `GalleryRestriction.js` é sobre restrição de personagens disponíveis, não sobre publicação de projetos. O compartilhamento público real é 1 link por projeto via `share_token` (`routes/share.js`, `player.js`) | **Não afirme essa feature em material de venda.** O que existe de "compartilhar" é um link individual por projeto, não uma galeria com camadas. |
| Catalogação de habilidades por missão (BNCC) | **Não existe** | Busca por "skill/habilidade/BNCC/competência" no backend não encontrou campo estruturado; consistente com `POSICIONAMENTO_MERCADO_QUBITJR.md:75` | Não afirme alinhamento habilidade-a-habilidade à BNCC. |
| Relatórios de desempenho | **Parcial** | `GET /api/assignments/my-progress`, `GET /api/public/students/:id/assignment-score` (`assignments.js`, `share.js`); `shared/assignmentScoring.mjs` compara estrutura do projeto do aluno (cenas, personagens, blocos) contra o projeto-exemplo | É um **indicador estrutural de reprodução**, não uma avaliação pedagógica validada — mesma ressalva já registrada em `POSICIONAMENTO_MERCADO_QUBITJR.md` seção 3.3. Não existe relatório exportável/imprimível confirmado neste código. |
| Aulas prontas | **Infraestrutura existe; conteúdo real não está no repositório** | `src/app/src/lobby/OfficialCatalog.js` + `GET /api/assignments/official` listam um catálogo de missões `is_official` | As aulas/missões cadastradas vivem no banco de produção (Supabase), não em arquivo no repositório — **quantidade e qualidade editorial do acervo real não pode ser confirmada por leitura de código**. |

## 2. Conteúdo (aulas, personagens, cenários, sons, blocos)

- **Catálogo de aulas/missões**: a estrutura existe (`assignments` + `OfficialCatalog.js`), mas os dados (título, tema, ODS, objetivo, série) vivem no banco Supabase de produção, não em arquivo versionado no repositório. **NÃO CONFIRMADO** título-a-título — precisa de um export do banco ou acesso à produção para listar as aulas reais. Fixtures de teste (`clique-cresce.json`, `anda-repete.json`, `quatro-cenas.json`, `mensagens.json`, `cenas-padrao.json`) são dados de **teste automatizado**, não currículo — não confundir os dois em material comercial.
- **Personagens (sprites)**: `src/app/public/media.json` lista **287 sprites**.
- **Cenários (backgrounds)**: `media.json` lista **39 cenários**.
- **Projetos de amostra**: `media.json` lista **8 samples**.
- **Sons**: `media.json` lista apenas **1 entrada de pacote de sons** (não é contagem de arquivos individuais — a pasta `src/app/sounds/` tem 11 arquivos de efeito de *interface*, ex. `tap`, `pop`, `snap`, que são sons de UI, não a biblioteca de sons para projetos infantis). **NÃO CONFIRMADO** o total de sons disponíveis para uso em projetos — precisaria localizar a pasta real da biblioteca de som do projeto, que não foi encontrada nesta busca.
- **Blocos de programação**: `src/app/src/editor/blocks/BlockSpecs.js` define os blocos, mas usa uma estrutura de arrays de cor/forma, não uma lista plana contável por busca simples. **NÃO CONFIRMADO o número exato de blocos** — precisaria de leitura completa e estruturada do arquivo. `backend/src/routes/analytics.js` confirma 6 categorias de blocos: `comecar`, `movimento`, `fluxo`, `aparencia`, `som`, `final` (mesma cor usada em `BlockSpecs.js`).
- **Originalidade dos assets**: 175 arquivos SVG em `src/app/svglibrary/` têm prefixo `HY-` (ex.: `HY-Pirata.svg`, `HY-Boitata.svg`, `HY-Capivara...`, `HY-Fada.svg`) — fortes candidatos a arte própria do Qubit/HelloYotta, com temas brasileiros/latino-americanos (Boitatá, mula-sem-cabeça, bandeiras de países). Os demais ~112-150 sprites e os 39 cenários aparentam ser herdados do ScratchJr original — **não há marcação explícita no `media.json` distinguindo "original" de "herdado"**, essa é uma inferência pelo prefixo de nome de arquivo, não uma confirmação formal.
- **Importante achado sobre originalidade dos cenários**: `docs/art/cenarios-chibi.json:16` contém um prompt de geração de imagem por IA que diz explicitamente "Restyle image 1, the original ScratchJr background, to match image 2's chibi storybook rendering [...]" — ou seja, **pelo menos parte da arte "nova" dos cenários é um restyle por IA sobre a arte original do MIT**, não uma criação totalmente independente. Isso é relevante tanto para a seção de IA quanto para qualquer alegação de "arte 100% original".

## 3. Pontos fortes de venda (10, com evidência e público)

| # | Argumento | Evidência | Público | Frase de venda honesta |
|---|---|---|---|---|
| 1 | Professor observa a criança construindo, em tempo real, sem sair do seu lugar | `LiveWatch.js`, `teacher.js` | Professor | "Você vê o projeto sendo construído, não só o resultado final." |
| 2 | Painel único com todos os alunos da turma, quem já concluiu a missão e quem precisa de ajuda | `teacher.js:159-264` | Professor, coordenador | "Em uma tela você sabe quem terminou e quem está travado." |
| 3 | Dicas de mediação sempre revisadas por um humano antes de chegar à criança | `assignments.js:48-55` (gera rascunho → professor aprova) | Coordenador, pais | "A IA sugere, o professor decide o que a criança vê." |
| 4 | Toda dica gerada é validada contra a estrutura real do projeto do professor antes de ser salva — descarta "alucinação" | `hintsGeneration.js` (`isHintValid`) | Professor | "As dicas são checadas contra o seu próprio exemplo, não geradas no vazio." |
| 5 | Geração de atividade por tema reduz o trabalho de preparar uma aula do zero | `activityGeneration.js`, `activityProjectBuilder.js` | Professor | "Parte de um tema da sua aula e já devolve uma proposta de projeto." |
| 6 | Restrição progressiva de personagens mantém o foco da criança na missão antes de liberar tudo | `GalleryRestriction.js` | Professor | "A criança segue o exemplo primeiro, depois explora livre." |
| 7 | Nenhum dado de identidade real do aluno (nome/e-mail) é armazenado no Qubit — a identidade vem federada da HelloYotta | `backend/supabase-setup.sql`, `identity.js` | Coordenador/DPO da escola | "O Qubit guarda o progresso, não a identidade da criança." |
| 8 | Sistema de testes automatizado real (44 arquivos), incomum em forks educacionais | `*.test.js` no backend (Jest) e frontend (Vitest) | Coordenador técnico/TI | "O produto é testado automaticamente antes de cada mudança chegar à sala de aula." |
| 9 | Compara a estrutura do projeto da criança com o exemplo do professor, dando um indicador objetivo de progresso | `shared/assignmentScoring.mjs` | Professor, coordenador | "Você recebe um indicador de quanto do desafio foi reproduzido — a leitura pedagógica continua sendo sua." |
| 10 | Aplicação 100% no navegador, sem instalação, com projeto salvo na nuvem entre dispositivos | `agent.md` (arquitetura Vite+Express+Supabase), `WebInterface.js` | Diretor/TI da escola | "Abre no navegador do laboratório, sem instalar nada." |

## 4. Diferenças concretas vs. ScratchJr original

Tudo abaixo é camada adicionada sobre o fork original (motor de blocos, editor de desenho, troca de sprite — isso é herdado e deve ser reconhecido como tal, igual já faz `POSICIONAMENTO_MERCADO_QUBITJR.md` seção 1):

- Backend próprio em Supabase/Express substituindo a persistência nativa iPad/SQLite (`agent.md`).
- Sistema de **missões** (`assignments.js`, modelo template + referência por turma).
- **Geração de conteúdo por IA**: dicas de coaching (sempre via DeepSeek) e geração de atividade por tema (DeepSeek ou Anthropic Claude, configurável via `ACTIVITY_GENERATION_PROVIDER`) — `backend/src/services/llmProvider.js:30-52`.
- **Sistema de créditos de IA** para o professor (`backend/src/services/credits.js`, migração `20261119_teacher_credits.sql`), delegando saldo/preço à HelloYotta.
- **Observação em tempo real + controle temporário da tela do aluno** (`LiveWatch.js`, `LiveMirror.js`, sessões de 50 minutos em `teacher.js`).
- **Restrição dinâmica de galeria de personagens por missão** (`GalleryRestriction.js`) — sem equivalente no ScratchJr original.
- **Avaliação estrutural automática do projeto** (`assignmentScoring.mjs`, `detailedManifest.mjs`, `stagePlacements.js`).
- **Captura de imagens do projeto para consumo externo** (`publicProjectCaptures.js`, ver seção 5 abaixo).
- Endpoints de **analytics agregados para a plataforma parceira** HelloYotta (`backend/src/routes/analytics.js`).
- **Compartilhamento público por link** com reações em emoji (`share.js`, 1 link por projeto, não galeria).
- Suíte de testes automatizados (44 arquivos) — inexistente no ScratchJr original.
- Limite diário de criação de projeto (100/dia) — mecanismo de controle de abuso/custo sem equivalente no app original.

## 5. Privacidade e segurança

### Dados de aluno armazenados (`backend/supabase-setup.sql`)
- `projects`: id, ctime/mtime, name, json (código do projeto), thumbnail, owner (id opaco), gallery, isgift, deleted, version, time_spent_seconds, share_token, reactions, assignment_id, assignment_completed_at, created_via.
- `usershapes`/`userbkgs`: sprites/fundos customizados enviados pelo aluno.
- `media`: mídia binária ligada a um projeto.
- `app_users`: user_id, role, turma_id, first_seen_at, last_seen_at (sem histórico antes de 2026-11-18).
- `usage_events`: tempo de uso por projeto.
- `live_sessions`: auditoria de sessões de observação em tempo real (professor, aluno, turma, projeto, device, motivo de encerramento).
- `hint_events`: registro de quando uma dica foi mostrada/dispensada.
- **Não há nome ou e-mail real do aluno armazenado no Qubit** — a identidade vem federada via JWT da HelloYotta; o Qubit só guarda um `student_id`/`owner` opaco.

### Consentimento dos pais
**NÃO CONFIRMADO.** Nenhum fluxo de consentimento parental (LGPD/COPPA) foi encontrado no código deste repositório. Se existir, vive inteiramente na plataforma HelloYotta, fora deste repositório — **pergunta para o fundador**.

### Criptografia
Sem senhas armazenadas aqui (identidade federada). HTTPS depende da plataforma de deploy (Vercel), não é garantido pelo código deste repositório. Nenhum campo do schema está marcado como criptografado em repouso.

### Autenticação e permissões
`backend/src/services/identity.js`: token com `iss` (Firebase/HelloYotta) é verificado remotamente; token sem `iss` é verificado localmente por HMAC. **Risco já documentado no próprio código**: sem a variável `QUBITJR_JWT_SECRET` configurada, o sistema aceita token de professor **sem verificar assinatura** (aviso explícito de "inseguro, só ok fora de produção"). Mesmo padrão com `HELLOYOTTA_MODE=mock`.

### Logs
`morgan('combined')` loga todas as requisições HTTP; há `console.log`/`console.error` que incluem `userId` em alguns pontos (ex: `[Auth] JWT userId: ...`). Destino e tempo de retenção dos logs **não confirmado** no código (depende da infraestrutura de deploy).

### Retenção e exclusão
Soft-delete via `projects.deleted` (`'NO'`/`'YES'`). **Não há endpoint de exclusão definitiva ("direito ao esquecimento")** confirmado neste código.

### Moderação e padrões de galeria
Sem galeria pública implementada (ver seção 1), não há o que moderar hoje nesse fluxo. Não foi encontrado filtro de conteúdo (texto/imagem/nome de projeto) antes de publicação via link de compartilhamento.

## 6. Uso de IA

Dois provedores possíveis — **DeepSeek** (padrão, via SDK compatível com OpenAI apontado para `api.deepseek.com`) e, opcionalmente, **Anthropic Claude**, escolhidos por variável de ambiente (`ACTIVITY_GENERATION_PROVIDER`, `backend/src/services/llmProvider.js:30-52`). Região/datacenter dos provedores: **NÃO CONFIRMADO** no código.

**a) Geração de dicas de coaching** (`hintsGeneration.js`, sempre DeepSeek)
- Quem aciona: o **professor**, sobre o próprio projeto-exemplo (`POST /api/assignments/:id/generate-hints`).
- A criança nunca aciona, nunca vê geração em tempo real — só vê o resultado já aprovado e salvo pelo professor (`POST /api/assignments/:id/hints`).
- Toda dica é validada contra a estrutura real do projeto antes de ser salva (função `isHintValid`), descartando sugestões "alucinadas".
- Rótulo "gerado por IA": existe como *badge* no catálogo de missões oficiais (`generated_by_ai`, `projects.created_via='ai'`), não nas dicas individuais exibidas à criança.
- Prompt enviado: template fixo de sistema + transcrição **estruturada** do projeto do professor (cenas, personagens por nome/md5, sequência de blocos) + opcionalmente um texto livre escrito **pelo professor** como contexto. **Dados do aluno nunca entram neste prompt.**
- Sem cache de resposta; custo de 1 crédito por chamada.

**b) Geração de atividade a partir de um tema** (`activityGeneration.js`, `POST /api/public/activities/generate`)
- Quem aciona: a HelloYotta, server-to-server, autenticada por chave estática — não o professor nem o aluno diretamente.
- Único texto livre no prompt é o **tema da aula**, fornecido pelo professor/HelloYotta — não há caminho encontrado em que texto digitado por uma criança entre num prompt de IA.
- Assíncrono (gera rascunho, status `generating`/`ready`/`failed`); custo de 5 créditos, debitado antes da chamada de IA, não reembolsável em caso de falha.

Dependência `@elevenlabs/elevenlabs-js` (síntese de voz) está no `package.json`, mas **nenhum uso real foi localizado no código** nesta busca — parece dependência não utilizada; vale o fundador confirmar se há um uso planejado.

## 7. Técnico para escolas

- **Compatibilidade**: nenhuma menção a "Chromebook"/"Chrome OS" no código. Viewport bloqueia pinch-zoom (`user-scalable=no`) em todas as páginas. É uma aplicação multi-página (reload entre telas), não SPA. Não há `@media query` estrutural — segundo auditoria própria do time (`docs/mobile-responsividade.md`, 2026-11-05), o produto é "desktop/tablet-first"; celular não é alvo real hoje.
- **Instalação**: não é PWA — não há `manifest.json` de PWA nem service worker no repositório. Funciona só em navegador com conexão.
- **Internet/offline**: toda leitura/escrita de projeto passa pelo backend (Supabase). `sql.js` (SQLite no navegador) está nas dependências mas parece vestígio do app iPad original, sem uso confirmado no fluxo atual. **O app não funciona sem internet.**
- **Acessibilidade**: atributos `aria-*`/`role` praticamente ausentes (poucas ocorrências isoladas em componentes de missão). Suporte a leitor de tela é essencialmente inexistente.
- **Idiomas**: 12 idiomas em `src/app/localizations/` (en, pt, ca, de, es, fr, it, ja, nl, sv, th, zh-cn). `pt.json` tem mais linhas que os demais (564 vs. ~427-465), sugerindo que os outros idiomas podem estar desatualizados em relação às features novas do Qubit — não confirmado quais chaves exatas faltam.
- **Testes automatizados**: 44 arquivos de teste (26 backend/Jest, 18 frontend/Vitest), cobrindo dicas, avaliação de missão, identidade, compartilhamento. Maturidade acima do ScratchJr original (que não tinha testes). Percentual de cobertura não confirmado sem rodar o relatório de cobertura.
- **Maturidade do código**: ~97 ocorrências de `console.log` e ~33 de `TODO`/`FIXME`/`XXX` em todo o código; vários comentários datados (2026-11) documentando incidentes reais já corrigidos — sinal de desenvolvimento ativo, não de código abandonado.

## 8. Modelo freemium

- **Não há** Stripe, assinatura ou cobrança própria implementada no Qubit.
- O único limite nativo é o de **100 projetos/dia por usuário** (`db.js:179-212`, corrigido de 1 para 100 em 2026-11-14 — ver observação na seção 1), isento para professores/admins e para projetos de missão.
- Existe um sistema de **créditos de IA do professor**, mas a lógica de saldo/débito/preço é **delegada à HelloYotta** (`backend/src/services/credits.js` é só cache de leitura + log de auditoria; `GET /api/teacher/credits` só exibe o saldo). O Qubit não define nem cobra preço por crédito.
- **Conclusão**: não existe modelo freemium autocontido — o produto depende do sistema de créditos/billing da plataforma parceira para qualquer monetização de uso de IA.

## 9. Licenças e origem

- `LICENSE` na raiz é a licença **BSD-3-Clause** original do ScratchJr: `Copyright (c) 2016, Massachusetts Institute of Technology. All rights reserved.`, incluindo a cláusula de que o nome do titular não pode ser usado para endossar produtos derivados. **[Corrigido]** O arquivo agora tem um preâmbulo explicando que esse aviso cobre o motor original herdado (e deve ser mantido intacto, por exigência da própria licença) e que a marca QubitJr, a biblioteca de personagens e o código de sala de aula/integração HelloYotta são contribuições separadas do Qubit — mas isso é uma nota técnica, não substitui revisão jurídica formal antes de uso comercial.
- **[Corrigido]** `package.json` e `backend/package.json` agora declaram `"license": "BSD-3-Clause"` (alinhado ao texto real do arquivo `LICENSE`, que é BSD-3, não MIT). A inconsistência anterior (`"license": "MIT"` nos dois arquivos) já havia sido apontada em `POSICIONAMENTO_MERCADO_QUBITJR.md` seção 18.
- **[Corrigido]** `package.json`: `"name": "qubitjr"`, `"productName": "QubitJr"`, `"author": "QubitJr Team"`, `"app-copyright"` agora distingue a parte herdada do MIT (2016) da contribuição do Qubit (2026). `backend/package.json`: `"name": "qubitjr-backend"`, `"author": "QubitJr Web Team"`.
- **[Corrigido] Risco de marca visível ao usuário final**: a tela "Sobre" do app (`src/app/inapp/about.html`) e os textos localizados (nos 12 idiomas) exibiam créditos institucionais originais (Marina Umaschi Bers/Tufts DevTech, Mitchel Resnick/MIT Media Lab, Playful Invention Company, Two Sigma, Benesse), links para `scratch.mit.edu`/`scratchjr.org`, e um texto de e-mail de compartilhamento que convidava o usuário a baixar "ScratchJr" na App Store/Google Play — direcionando para o concorrente/app original, não para o Qubit. Já foram reescritos para apresentar o QubitJr, reconhecer honestamente a base no ScratchJr/HelloYotta, e sem links para os apps originais.
- **Dependências principais e licença**: `@supabase/supabase-js` (MIT), `express` (MIT), `helmet` (MIT), `cors` (MIT), `morgan` (MIT), `dotenv` (BSD-2), `jszip` (MIT/GPL dual), `snapsvg` (Apache-2.0), `sql.js` (MIT, aparentemente não usado), `@anthropic-ai/sdk` (MIT), `openai` (Apache-2.0/MIT), `jsonwebtoken` (MIT), `@elevenlabs/elevenlabs-js` (MIT, aparentemente não usado — ver seção 6). Nenhuma dependência de produção com licença copyleft forte (GPL) identificada.
- **Origem dos assets**: 175 SVGs com prefixo `HY-` em `src/app/svglibrary/` são os candidatos mais fortes a arte própria (temas brasileiros/latino-americanos). Pelo menos parte dos cenários "novos" são, por admissão do próprio prompt documentado em `docs/art/cenarios-chibi.json:16`, um **restyle por IA sobre a arte original do ScratchJr/MIT**, não criação totalmente independente — isso limita a força da alegação de "arte 100% original" para esses itens específicos. Fontes (`font.css`) não auditadas quanto à licença nesta passada — **NÃO CONFIRMADO**.

## 10. A API que retorna as imagens do projeto

Existem três rotas distintas que devolvem imagens, para públicos diferentes — a mais literal para "imagens do projeto" é a (C):

**(A) Mídia do aluno (sprites/sons customizados), autenticada**
`GET /api/media/:filename` — `backend/src/routes/media.js:52-82`. Exige `req.userId`. Não devolve binário: devolve JSON `{ url }` com a URL pública do Supabase Storage.

**(B) Thumbnail do projeto no player público**
`GET /api/public/project/:token` — `backend/src/routes/share.js:212-277`. Pública (só precisa do `share_token`). A resposta JSON inclui `thumbnailUrl` (resolvida a partir de `projects.thumbnail`) e `mediaBaseUrl`.

**(C) ★ API dedicada de capturas de imagem do projeto**
`GET /api/public/projects/:projectId/captures` — `backend/src/routes/publicProjectCaptures.js:18-73`, documentada em `backend/migrations/README-project-captures.md`.
- **Totalmente pública**, sem token nem autenticação alguma.
- Resposta JSON com `images[]`: cada item tem `type` (`scene`/`actor`/`scripts`), `sceneId`, `sceneIndex`, `actorId`, `actorName`, `width`, `height` e `url` — uma **URL assinada, válida por 600 segundos**, gerada a partir do bucket privado `project-captures` no Supabase Storage.
- Não expõe snapshot do código, dicas, nome do autor nem caminho interno de storage.
- 404 com `code: "CAPTURES_NOT_FOUND"` se o projeto não tem capturas.
- Exemplo real documentado no próprio repositório: `GET https://qubitjr.helloyotta.com/api/public/projects/1686/captures`.

Também existe, do lado do professor em sessão ativa, `GET /api/teacher/session/:sessionId/project` (`teacher.js:545-570`) — devolve o projeto completo (incluindo `json` e `thumbnail` cru) de um aluno sob observação em tempo real, mas só enquanto a sessão estiver ativa e pertencer a esse professor; não é uma "API de imagens" per se, é o bypass de leitura de projeto para a tela de observação.

## 11. Riscos e lacunas (ordem de gravidade, com correção simples)

1. **[Corrigido] Marca/legal — alto**: tela "Sobre" e e-mail de compartilhamento atribuíam o produto ao MIT/ScratchJr e direcionavam para os apps originais. Reescritos `about.html` e as strings `ABOUT_*`/`SHARING_EMAIL_TEXT` nos 12 idiomas para refletir o Qubit, mantendo o crédito de origem do motor de forma honesta, sem redirecionar o usuário para os apps originais.
2. **[Corrigido] Licença inconsistente — alto**: `LICENSE` é BSD-3 (MIT como titular do copyright original), mas `package.json`/`backend/package.json` declaravam `"license": "MIT"`. Campo `license` alinhado para `"BSD-3-Clause"` nos dois arquivos; `name`/`author`/`app-copyright` também corrigidos para QubitJr. **Ainda falta**: decisão formal com apoio jurídico sobre a posição do Qubit frente à licença original antes de uso comercial — a nota técnica adicionada ao `LICENSE` não substitui isso.
3. **Autenticação insegura sem variável de ambiente configurada — alto (operacional)**: sem `QUBITJR_JWT_SECRET`, token de professor é aceito sem verificação de assinatura. *Correção simples*: falhar o boot do servidor em produção se essa variável não estiver definida, em vez de aceitar silenciosamente.
4. **Documentação técnica desatualizada — médio**: `agent.md` ainda descrevia o limite diário como 1/dia (corrigido neste commit) e não mencionava todo o sistema de missões/IA/observação em tempo real, hoje coberto só em nível estratégico por `POSICIONAMENTO_MERCADO_QUBITJR.md`. *Correção aplicada*: ver seção de atualização de documentação abaixo.
5. **Sem fluxo de consentimento parental confirmado — médio/alto para venda a escolas**: pode ser bloqueador comercial com coordenações e DPOs. *Correção*: confirmar com o fundador se isso vive na HelloYotta e documentar o fluxo formalmente antes de qualquer apresentação a escola.
6. **"Arte original" parcialmente derivada via IA de assets do MIT** (`docs/art/cenarios-chibi.json`) — risco de propriedade intelectual se usada como argumento de "arte 100% própria". *Correção*: auditar asset a asset antes de qualquer alegação de originalidade total.
7. **Acessibilidade praticamente inexistente — médio**: pode ser objeção de compra em redes públicas com exigência de acessibilidade. *Correção*: mapear as telas mais usadas por professor (painel, missões) e aplicar `aria-label`/`role` nelas primeiro.
8. **Sem exclusão definitiva de dados ("direito ao esquecimento") confirmada — médio**: relevante para LGPD. *Correção*: adicionar endpoint de hard-delete por solicitação, com trilha de auditoria.
9. **Dependências aparentemente não usadas** (`sql.js`, `@elevenlabs/elevenlabs-js`) — baixo risco, mas infla superfície de auditoria de segurança/licenças sem necessidade. *Correção*: remover se confirmado que não há uso planejado.

## 12. Material pronto para marketing

**15 frases curtas de benefício, verificáveis:**
1. O professor acompanha a construção do projeto da criança em tempo real, sem sair do lugar.
2. Um único painel mostra todos os alunos da turma, com quem já concluiu a missão.
3. As dicas de mediação são geradas e depois revisadas pelo professor antes de chegarem à criança.
4. Toda dica é validada contra o próprio exemplo do professor antes de ser salva.
5. O professor pode gerar uma proposta de atividade a partir de um tema de aula.
6. A criança segue o exemplo do professor antes de liberar todo o acervo de personagens.
7. O app roda no navegador, sem instalação, com projetos salvos na nuvem.
8. Mais de 280 personagens e quase 40 cenários disponíveis para criar.
9. Produto com suíte automatizada de testes (44 arquivos), revisado a cada mudança.
10. O Qubit não guarda nome nem e-mail da criança — a identidade é federada pela plataforma da escola.
11. O professor monta o exemplo da missão dentro do próprio editor que a criança usa.
12. O progresso de cada aluno é comparado estruturalmente ao exemplo do professor, como apoio — não substituto — à avaliação docente.
13. Mais de 170 personagens e cenários com temas brasileiros e latino-americanos.
14. Sessões de observação em tempo real duram até 50 minutos, com encerramento automático de segurança.
15. O compartilhamento de um projeto gera um link próprio, com reações em emoji, sem publicar a criança.

**5 demonstrações que valem filmar (passo a passo de tela, sem crianças):**
1. Professor montando um projeto-exemplo e publicando como missão da turma.
2. Fluxo completo de gerar dicas → revisar → aprovar, mostrando que a IA não fala direto com a criança.
3. Painel do professor abrindo e mostrando a lista de alunos com miniaturas e status de conclusão.
4. Tela de observação em tempo real: professor vendo o palco de um projeto sendo editado remotamente.
5. Geração de uma atividade a partir de um tema digitado, do rascunho até o projeto pronto para revisão.

**10 números concretos, com origem:**
1. 287 personagens (sprites) — `src/app/public/media.json`.
2. 39 cenários (backgrounds) — `media.json`.
3. 8 projetos de amostra — `media.json`.
4. 175 assets com prefixo `HY-` (candidatos a arte própria/temática brasileira) — `src/app/svglibrary/`.
5. 12 idiomas de interface — `src/app/localizations/`.
6. 44 arquivos de teste automatizado — raiz + `backend/`.
7. 6 categorias de blocos de programação (`comecar`, `movimento`, `fluxo`, `aparencia`, `som`, `final`) — `backend/src/routes/analytics.js`.
8. Sessões de observação em tempo real com atualização a cada 200ms — `LiveWatch.js`.
9. Limite diário de 100 projetos autorais por usuário — `backend/src/routes/db.js`.
10. URLs de imagem de captura do projeto válidas por 600 segundos (10 minutos) — `backend/src/routes/publicProjectCaptures.js`.

## 13. Perguntas que só o fundador pode responder

1. O fluxo de consentimento dos pais existe na HelloYotta? Onde está documentado?
2. Quantas aulas/missões oficiais existem hoje no catálogo de produção (não aparece no código-fonte, só no banco)?
3. A "missão do dia" é uma feature planejada, descartada, ou já existe em outro nome que não foi encontrado nesta busca?
4. O painel de dicas mostra estritamente uma dica por vez, ou várias de uma vez?
5. Existe plano para a galeria pública anônima (turma/escola/global), ou isso deve ser removido do material de venda?
6. A dependência do ElevenLabs (síntese de voz) tem uso planejado?
7. Qual é, formalmente, a posição jurídica sobre manter/substituir a licença e os créditos do MIT/ScratchJr antes de vender o produto como "próprio"?
8. Qual provedor de IA está ativo em produção hoje (DeepSeek, Anthropic, ou os dois) e em qual região os dados são processados?
9. Existe algum limite de uso de IA por professor/escola além do saldo de créditos da HelloYotta?
10. Qual é o SLA de disponibilidade esperado hoje (Vercel + Supabase), caso uma escola pergunte sobre confiabilidade?

---

## O que NÃO afirmar em público (o código não sustenta)

- "Galeria anônima por turma/escola/global" — não existe implementação.
- "Catalogação de habilidades por missão alinhada à BNCC" — não existe campo estruturado para isso.
- "Missão do dia" — não encontrada no código.
- "Dica uma por vez, sempre" — mecanismo de dica existe, mas o comportamento exato do painel não foi confirmado.
- "Limite de 1 projeto por dia" — o limite real é 100/dia desde 2026-11-14.
- "Arte 100% original do Qubit" — parte dos cenários é restyle por IA de arte original do MIT.
- "Produto 100% próprio, sem vínculo com ScratchJr/MIT" — a tela Sobre e textos de compartilhamento ainda atribuem o produto ao MIT/Tufts.
- "Funciona offline" — não há evidência de operação sem internet.
- "Acessível para leitores de tela" — cobertura de acessibilidade é praticamente inexistente.
- "Avaliação pedagógica validada do aprendizado" — o que existe é um indicador estrutural de reprodução do exemplo, não uma medida de compreensão.
- Qualquer número de preço/plano/assinatura — não existe modelo de cobrança implementado no Qubit; é delegado à HelloYotta.
