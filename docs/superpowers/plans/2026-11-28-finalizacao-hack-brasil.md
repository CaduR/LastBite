# LastBite — Plano de Finalização para o Hack Brasil

> **Para agentes de implementação:** usar `superpowers:executing-plans` e concluir cada tarefa com sua verificação antes de avançar.

**Objetivo:** entregar até 30/11/2026 uma demo pública, compreensível e testável do LastBite, alinhada ao briefing, ao regulamento do Hack Brasil e à trilha Logística & automação.

**Arquitetura:** manter o Next.js App Router, TypeScript, Tailwind, Route Handlers, Drizzle e PostgreSQL Supabase já existentes. Acrescentar uma landing page e telas de acesso por perfil sem bloquear o jurado: contas e dados da demo são sintéticos, com opção explícita de entrar como jurado; não coletar dados pessoais nem alegar operação real.

**Stack:** Next.js 16.4.6, React 19, TypeScript, Tailwind, Leaflet/OpenStreetMap, Drizzle/pg, Supabase PostgreSQL e Vercel.

**Especificação:** `PRODUCT.md`, `arquitetura_pipeline_mvp_completo.md` (especialmente seções 6, 7 e critérios de aceite), `docs/architecture.md`, `docs/submissao.md` e regulamento oficial do Hack Brasil, versão atualizada em 27/11/2026.

## Restrições globais

- Submissão até **30/11/2026 às 23h59, horário de Brasília**; o último commit avaliado é o que existir até o prazo.
- Código em repositório GitHub público elegível, com histórico e commits dentro das regras do evento; manter público até pelo menos 15/12.
- Demo pública deve abrir sem exigir instalação e permanecer no ar durante a avaliação.
- Vídeo público ou não listado, sem login, com até três minutos e o produto funcionando.
- Dados da demo exclusivamente sintéticos; não usar dados reais de beneficiários, saúde ou contatos.
- Nenhuma tela pode apresentar triagem demonstrativa como autorização sanitária ou estimativa de rota como garantia operacional.
- Preservar a regra de acesso rápido do briefing: contas de demonstração não podem impedir o acesso do jurado; oferecer entrada como jurado/visitante.
- No prazo de congelamento após a submissão, não fazer commits até o início da final, em 12/12.

## Foco de revisão

- Acesso de jurado sem cadastro e sem estado previamente salvo: deve chegar ao cenário guiado e aos três papéis.
- Empresa/doadores e ONG/pontos: dados e ações devem permanecer sintéticos e separados por papel/cenário.
- Banco indisponível, certificado TLS, variáveis ausentes ou deploy sem conexão: demo principal deve continuar utilizável em modo simulado e explicar o modo ativo.
- OSRM indisponível/timeout de 4 s: rota válida, GeoJSON válido e indicação visível de estimativa local.
- Lotes mistos com prazos diferentes, cliques repetidos e demanda/estoque insuficientes: validar cada lote até o próprio dropoff e impedir dupla contagem.

---

## Estado encontrado

- Há três rotas de painel (`/`, `/doador`, `/recebimento`) dentro de um componente client genérico; a Central tem um seletor de lote, não uma fila operacional visual completa. A tela raiz funciona como dashboard, não como landing page de apresentação.
- O briefing original pede **zero barreira de autenticação** e alternância imediata entre Central, Restaurante Doador e Ponto de Entrega. Não especifica login real, criação de conta, convite de ONG ou administração de usuários. A pedido mais recente, este plano acrescenta landing e telas de acesso com tipos de perfil, mantendo “Entrar como jurado” sem bloqueio.
- O estilo global está quase no padrão inicial do Next/Tailwind, sem identidade visual consistente; esta é a principal causa visível do aspecto cru.
- A última verificação do log local confirmou `migrations applied successfully`. Ainda falta confirmar no Supabase/Vercel a gravação end-to-end com a configuração do certificado e publicar a versão validada.
- `docs/architecture.md`, `docs/setup.md` e README contêm afirmações antigas sobre integrações pendentes ou não usadas; precisam ser reconciliadas com o estado real antes da submissão.
- Limitação observada: `pnpm check` no ambiente do agente falhou ao criar um symlink no armazenamento do pnpm (`EPERM`); repetir localmente em PowerShell ou resolver a instalação antes do gate final.

## Plano de trabalho

### Tarefa 1 — Fechar o fluxo de entrada e os papéis

**Arquivos:** `src/app/page.tsx`, novas rotas em `src/app/`, `src/components/workspace.tsx` ou componentes menores em `src/components/`, `src/app/globals.css`.

- [x] Criar landing page com proposta em uma frase, benefício logístico, CTA para explorar a demo e aviso de simulação/dados fictícios; incluir o contexto do MDS/PNUMA como estatística externa claramente atribuída.
- [x] Criar tela de acesso demonstrativa com tipos “Empresa doadora” e “ONG / ponto de distribuição”, seleção direta de perfil, mais “Entrar como jurado”. Não prometer autenticação persistente se Supabase Auth não estiver implementado e testado.
- [x] Preservar alternância imediata de perfil após entrada; não exigir cadastro para jurados.
- [ ] Verificar navegação por teclado, foco visível, rótulos dos formulários, contraste e layout mobile/desktop.

**Aceite:** uma pessoa anônima entende o problema e entra no cenário em até dois cliques; papéis têm destinos e ações correspondentes sem dados pessoais.

### Tarefa 2 — Dar profundidade aos painéis operacionais

**Arquivos:** `src/components/workspace.tsx`, `src/components/route-map.tsx`, `src/app/globals.css` e componentes extraídos conforme responsabilidade.

- [ ] Transformar a Central em painel de operação: KPIs, fila com estados e vencimentos, demanda/estoque dos quatro pontos, mapa e resumo da rota selecionada.
- [ ] Melhorar o painel Empresa Doadora: cadastro demonstrativo curto, exemplos elegível/impróprio, retorno claro de triagem, status do lote e próximos passos.
- [ ] Melhorar ONG/Ponto de Distribuição: chegadas previstas, lotes e porções, detalhes da parada e confirmação simulada com estado concluído.
- [ ] Adicionar estados vazios, carregamento, erro, indisponibilidade de mapa e confirmação/undo quando houver ação destrutiva.
- [ ] Identificar claramente “simulação”, risco demonstrativo, ETA e rota estimada; não exibir linguagem de autorização sanitária.

**Aceite:** sem login, cenário inicial com seis doadores, quatro pontos e quatro lotes; os três papéis percorrem um fluxo coerente sem depender de conhecimento prévio do produto.

### Tarefa 3 — Validar integração real e resiliência

**Arquivos:** `scripts/connect-supabase.ps1`, `scripts/check-db-connection.mjs`, `certs/supabase-prod-ca-2021.crt`, `drizzle.config.ts`, `src/db/index.ts`, APIs em `src/app/api/`, testes associados.

- [ ] Confirmar que o certificado recebido é o CA raiz do projeto e que a conexão usa TLS com validação (`rejectUnauthorized: true`); não desligar verificação do certificado.
- [ ] Executar migrações no projeto Supabase; confirmar tabelas e índices em uso e guardar evidência sem salvar segredo no repositório.
- [ ] Configurar `DATABASE_URL` e CA no ambiente de produção da Vercel, publicar novo deploy e confirmar que POST de triagem, rota e recebimento retornam IDs persistidos.
- [ ] Garantir funcionamento da demo sem banco, sem chave de IA e com OSRM indisponível; documentar degradação no UI.
- [ ] Rever rate-limit/cache de `/api/triage`, timeout de roteamento e janela individual por lote nos testes já existentes.

**Aceite:** o deploy passa um smoke test anônimo ponta a ponta com dados sintéticos, e a demo continua operável quando as integrações opcionais falham.

### Tarefa 4 — Fazer documentação coincidir com o produto entregue

**Arquivos:** `README.md`, `PRODUCT.md`, `docs/architecture.md`, `docs/setup.md`, `docs/submissao.md`.

- [ ] Remover declarações obsoletas de “sem banco”, atualizar instruções para certificado/env Supabase e explicar modo sem credenciais.
- [ ] Documentar perfis e contas demonstrativas, modo jurado, limites sanitários, fontes de mapas/rotas, dados sintéticos e reset.
- [ ] Ajustar texto de apresentação e roteiro para refletir apenas comportamentos observados na versão pública.

**Aceite:** um jurado consegue entender o projeto e abrir a demo pelo README; nenhuma documentação promete recurso indisponível.

### Tarefa 5 — Gate final e submissão

**Arquivos:** projeto inteiro, deploy público e painel oficial do time.

- [ ] Rodar `pnpm check` em ambiente Windows com dependências válidas; se falhar, corrigir a causa antes do último commit.
- [ ] Fazer teste anônimo em Chrome desktop e celular: landing, entrada visitante, dois exemplos de triagem, cenário, otimização, fallback, confirmação e reset.
- [ ] Conferir GitHub público, data e autoria/histórico de todos os commits elegíveis, ausência de segredos, licença e README.
- [ ] Publicar deploy Vercel e manter URL estável; verificar cold start e APIs após o deploy.
- [ ] Gravar/publicar vídeo de até três minutos sem login mostrando produto, rota e recebimento; testar URL em janela anônima.
- [ ] Preencher painel do Hack Brasil: nome, frase, descrição, trilha, GitHub, demo, vídeo e aceite do regulamento; guardar confirmação de envio.
- [ ] Registrar o commit final antes de 30/11 23h59; se submetido, congelar código até 12/12.

## Dependências manuais do responsável pelo time

1. Digitar a senha do banco Supabase no prompt local quando o script pedir; nunca enviar a senha por chat.
2. Testar o fluxo real e anônimo em navegador próprio e confirmar que o deploy ficou acessível.
3. Gravar, hospedar e revisar o vídeo público de até três minutos.
4. Conferir composição e elegibilidade do time e submeter pelo painel oficial, aceitando o regulamento.
5. Guardar a confirmação da submissão e não fazer commit após o prazo se o time avançar para a final.

## Fontes oficiais do Hack Brasil

- Regulamento completo (última atualização indicada no site: 27/11/2026): https://hackbrasil.com/regulamento
- Itens relevantes: 5.2 (enquadramento da trilha), 6.1–6.2 (repositório e histórico), 6.7 (repositório público), 6.9 (dados reais), 7.1–7.4 (prazo, conteúdo da submissão e demo), 8.4 (congelamento), 9.1 (critérios de avaliação).
