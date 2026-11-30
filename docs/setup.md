# Evidências e estado atual do setup

## Estado atualizado em 28/11/2026

- O responsável pelo projeto executou `scripts/connect-supabase.ps1`; o log local registrou `migrations applied successfully` no Supabase.
- A conexão usa `certs/supabase-prod-ca-2021.crt`, certificado conferido como `Supabase Root 2021 CA`, com validação TLS ativa.
- A Vercel Production tem `DATABASE_URL` e `DATABASE_SSL_CA_BASE64` como variáveis Secret. O deploy `dpl_6QfdyxwSw5vvtJ6WRSRwfaK3bZT4` ficou `Ready` em `https://lastbite-roan.vercel.app`.
- Smoke HTTP anônimo retornou 200 para `/`, `/acesso`, `/central`, `/doador` e `/recebimento`. Smoke sintético confirmou triagem com ID persistido, rota com GeoJSON `LineString` e recebimento confirmado.
- A interface agora tem landing em `/`, escolha de perfil em `/acesso` e painéis em `/central`, `/doador` e `/recebimento`. A entrada do jurado continua sem login; não há autenticação persistente nem contas reais.
- A landing cita a página do MDS e informa separadamente que o dado de 28% é global, atribuído ao PNUMA pelo MDS, e não um indicador medido pela simulação.

As seções abaixo registram evidências históricas do bootstrap e devem ser lidas como registros da data indicada, não como estado atual quando divergirem desta seção.

## Revisão pelo briefing

- `pnpm check` passou com 13 testes e build de produção. A suíte cobre recusa, triagem Gemini simulada, fallback de roteamento, capacidade esgotada, consolidação e validade por lote.
- As migrações Drizzle foram aplicadas a um PostgreSQL 17 descartável. O fluxo em Chromium carregou quatro lotes, exibiu dez marcadores no Leaflet, planejou as rotas e confirmou recebimento. A consulta no PostgreSQL confirmou a atualização de estoque. Uma sessão separada começou com cenário independente.
- O provedor Gemini foi simulado na suíte. A demo também funciona sem credenciais.
- A URL pública da Vercel respondeu em Chrome sem sessão. A gravação percorreu os painéis, a recusa, a roteirização e a confirmação. Esse deploy usa o modo sem credenciais de banco.

## Validação do MVP

- `pnpm check` terminou com sucesso com Webpack e Tailwind via PostCSS. O Turbopack falhou ao iniciar seu processo de CSS no ambiente Windows. A suíte passou com 10 testes, incluindo recusa, carga inválida, fallback e expiração.
- O build servido localmente respondeu HTTP 200. A triagem aceitou o cenário fixo e a API de rotas retornou GeoJSON LineString com rota OSRM. A indisponibilidade do OSRM foi simulada pelos testes.
- O GitHub informou que `CaduR/LastBite` é público, não é fork e foi criado em 28/11/2026 às 00h33 UTC. A credencial do GitHub CLI local estava inválida.

Data: 2026-11-27. Projeto: `C:\Users\kadur\Documents\LastBite`.

## Revisões e versões

- Toolkit: `soumatheusgomes/vibe-coding-toolkit`, clone temporário limpo de `main`, revisão `7ef68dd7b00ddfc5cd464458855e4ab66dd2128f`; prompt, guias e templates lidos na mesma revisão.
- Fonte Next.js: `create-next-app@latest`, CLI observada 16.4.6; opção `--no-react-compiler` não existe nesta versão; compiler não foi ativado. Scaffold recebeu opções explícitas, foi gerado sem git e incorporado preservando `arquitetura_pipeline_mvp_completo.md`.
- Node `v24.13.1`; pnpm `11.20.0`; Next `16.4.6`; React `19.3.0`; `@next/env` `16.4.6`; `@types/node` 24.
- Pacotes do core incluem Drizzle + `pg`, Zod, server-only, Pino, `clsx`, `tailwind-merge`, Vitest e regras Drizzle de ESLint.

## Componentes e escopo

- Next App Router, Tailwind, ESLint e TypeScript: instalados no projeto.
- Supabase/PostgreSQL: driver genérico `pg` e Drizzle configurados; nenhum banco, migration ou conexão usados.
- OSRM, IA, mapa, Supabase SDK/Auth, Vercel/deploy, Sentry e GitHub Actions: pendentes de etapa/seleção ou conta; nenhuma integração externa chamada. A skill shadcn está instalada, mas o sistema de componentes não foi inicializado.
- Skills locais instaladas por `pnpm dlx skills@latest` com `--copy`; `skills-lock.json` versiona commits e hashes: `vercel-react-best-practices`, `vercel-composition-patterns`, `web-design-guidelines`, `writing-guidelines`, `vercel-react-view-transitions`, `vercel-optimize`, `deploy-to-vercel`, `vercel-cli-with-tokens`, `find-skills`, `supabase-postgres-best-practices` e `shadcn`. `pnpm dlx skills@latest list --agent codex` confirmou as 11 no projeto; discovery em uma nova sessão do cliente ainda não observado.
- `next-dev-loop` e `next-bundle-optimizer`: aplicáveis/avaliados; instalação pelo CLI não concluiu porque tenta clonar o repositório Next.js inteiro e permaneceu sem terminar após aproximadamente 60 s. Não adicionados manualmente. `agent-browser` não está no PATH; deixar a etapa de navegador pendente evita instalar requisito global automaticamente.
- `gh-fix-ci`: não selecionada porque o checkout não possui workflow GitHub Actions nem PR/run a investigar. Revisão diferencial: prompt manual reutilizável descrito abaixo; skill opcional não instalada, sem diff de implementação de segurança nesta etapa. Shadcn foi escolhido na arquitetura e a skill instalada; `components.json` e UI ainda não foram inicializados porque nenhuma tela do produto foi construída. Sentry não selecionado/nenhuma conta ou projeto designado.
- Context7: sem ferramenta/servidor ativo observado antes da configuração; config local `.codex/config.toml` adicionada sem segredo; conexão configurada, query real e trust/reload do projeto pendentes.
- RTK: binário global existente; hook não alterado. Usar `rtk` prefixo em comandos suportados; teste em novo cliente não disponível nesta sessão.
- Ponytail, Superpowers: skills disponíveis neste cliente e usadas no bootstrap. Caveman: não encontrado nesta sessão.
- Graphify: CLI ausente; `.graphifyignore` adaptado e versionado; grafo ainda não gerado por falta da CLI.
- Harness2: adaptação nativa documentada; framework/CLI não instalado. Recuperação por leitura dos documentos canônicos observada nesta sessão; casos descartáveis de autorização/stale handoff, novo contexto de agente e sessão de cliente reiniciada não foram executados, portanto permanecem **not run**.

## Evidência e validação

- `pnpm check`: passou — lint, typegen/TypeScript, lint tipado, self-check das regras, 3 arquivos/8 testes Vitest e build de produção Next 16.4.6/Turbopack.
- `pnpm db:generate`: passou sem credenciais; 0 tabelas e nenhum SQL para migrar. O journal vazio gerado na validação foi removido; schema continua intencionalmente vazio.
- Servidor Next iniciado em `http://localhost:3100`: HTTP 200, título LastBite e aviso de dados sintéticos confirmados; processo iniciado pelo setup foi encerrado após o smoke check.
- Auditoria pnpm: produção sem vulnerabilidades conhecidas. Dev reporta 1 moderada transitiva: `esbuild@0.18.20` via `@esbuild-kit/esm-loader` → `@esbuild-kit/core-utils` → `drizzle-kit@0.31.11`; `pnpm view` confirmou 0.31.11 como latest e ainda declarando essa cadeia. Não foi forçada atualização/override; acompanhar upstream. Outras versões esbuild usadas pelo kit incluem corrigidas.
- `pnpm-workspace.yaml` permite script apenas de `esbuild` (compilador WebAssembly necessário por tooling); scripts de `sharp` e `unrs-resolver` ficam negados pelo padrão de segurança observado no pnpm.
- RTK: `rtk git status` executado; binário informou que nenhum hook está instalado. Nenhum hook/configuração global foi alterado.
- Context7: `.codex/config.toml` contém conexão MCP local sem segredo, mas a ferramenta não apareceu na sessão; teste de trust/reload e query real ainda pendentes. Graphify: CLI ausente, nenhum grafo inventado ou gerado. Caveman não observado/disponível.
- Git: checkout `main` sem commits; remoto já configurado, mas não verificado quanto à data de criação do repositório. Nenhum commit, push, proteção de branch ou deploy foi feito.

Sem URL/contas, teste de banco, migração, IA, OSRM e mapa real permanecem pendentes. O setup não publica, não envia mensagens e não cria recursos externos.

## Memória e recuperação

Contrato de memória: este arquivo aponta para `PRODUCT.md`, `AGENTS.md` e os documentos canônicos em `docs/`; estes arquivos versionados são a fonte portátil. Verificar conteúdo atual antes de confiar em notas anteriores; substituir conclusões antigas quando código/configuração mudarem. Invalidar evidência após atualização de dependência, toolkit, instruções ou cliente. Smoke de recuperação: consultar as regras sintéticas de `PRODUCT.md` e confirmar `delivery_mode` separado de `route_stops.action`, datas `TIMESTAMPTZ`, fallback OSRM de 4 s e triagem determinística/limitada; marcar observado somente após leitura ou execução registrada.


## Habilitar a operação em Bauru

- Use o PostgreSQL configurado para o ambiente aprovado e aplique a migração 0004 antes de abrir o piloto. Para a operação real, use um ambiente separado do teste público.
- Configure o segredo LASTBITE_PILOT_ADMIN_KEY somente no servidor. Use no mínimo 32 caracteres aleatórios de alfabeto base64url.
- Entre em /operacao com a chave da Central. Cadastre e convide o restaurante, o receptor que confirmou a participação e a equipe de coleta, se aplicável. Envie cada chave de acesso em privado. Revogue as chaves de organizações que deixarem a operação.
- Teste a primeira oferta em sessões independentes. Recebedor aceita, transporte assume e registra retirada quando houver coleta, receptor confirma a chegada e restaurante atualiza a lista para conferir o histórico. Teste também dois transportadores tentando assumir a mesma oferta.
- A página /rede está pública, usa fontes públicas de locais de ajuda e não precisa de banco. A consulta ao OpenStreetMap usa apenas as coordenadas aproximadas do centro da cidade ou da área navegada, em uma região de aproximadamente 15 km em cada direção. A localização do dispositivo só reposiciona o mapa e não aciona essa consulta.
