# Pipeline de Arquitetura e Desenvolvimento — Rede de Redistribuição Logística de Alimentos

> **Nota de consolidação:** documento derivado da conversa do Gemini e do texto fornecido. Os quatro requisitos de resiliência da demo incorporados nesta revisão prevalecem sobre trechos antigos que indiquem modalidade, validade de rota ou dependência do OSRM sem fallback. A implementação posterior descrita no starter kit tem precedência para os outros nomes de endpoints. O SQL foi transcrito do material; o código TypeScript do ZIP não está presente integralmente no texto. Não foram executados testes nem verificadas as referências legais/sanitárias. A triagem por IA e os parâmetros sanitários descritos são exclusivamente hipóteses para uma demo sintética, não autorização para consumo ou distribuição real. Para operação real, exigir validação de profissional habilitado e normas vigentes.

Documento de referência técnica para o desenvolvimento do MVP voltado à trilha Logística & Automação do hackathon, orientado pelo regulamento reproduzido no material (prazo de submissão até 30/11 às 23h59, uso exclusivo de dados sintéticos como decisão do projeto para atender ao item 6.9 e congelamento pós-submissão conforme item 8.4).

## 1. Visão Geral do Problema e Enquadramento

O projeto resolve o gargalo logístico de redistribuição de excedentes alimentares perecíveis (amparado pela Lei nº 14.016/2020) entre estabelecimentos doadores (restaurantes, padarias, mercados) e pontos de atendimento a famílias vulneráveis e pessoas em situação de rua (CRAS, abrigos, cozinhas comunitárias).

### Foco na Trilha: Logística & Automação

Para garantir forte enquadramento (itens 5.2 e 5.4) e alta pontuação em Execução Técnica, Implementação Técnica e Impacto (item 9.1), o núcleo do sistema concentra-se em:

- Triagem automatizada por IA para classificação de risco sanitário e janela de perecibilidade.
- Match automatizado entre oferta (porções/tipos disponíveis) e demanda (déficit de atendimento por região vulnerável).
- Roteirização inteligente (VRP simplificado) com restrição de tempo máximo de transporte para garantir integridade sanitária.

## 2. Stack Tecnológica Definida

Arquitetura monolítica full-stack serverless para máxima velocidade de desenvolvimento, com intenção de utilizar planos gratuitos e deploy simplificado, sujeitos a limites dos provedores.

| Camada | Tecnologia | Papel no Projeto | Por que foi escolhida |
|---|---|---|---|
| Framework Full-Stack | Next.js (App Router) + TypeScript | Frontend + API Routes no mesmo repositório | Reduz overhead de configuração e integra deploy direto na Vercel. |
| Estilização & UI | Tailwind CSS + shadcn/ui | Interface responsiva, tabelas, cards e alertas | Componentes acessíveis e prontos para uso rápido. |
| Banco de Dados | Supabase (PostgreSQL) | Armazenamento de organizações, doações e rotas | Setup rápido, SDK simples e suporte a atualizações em tempo real. |
| Visualização Geográfica | Leaflet (react-leaflet) + OpenStreetMap | Mapa interativo de pinos e traçado de rotas | Proposta de uso de serviços gratuitos para a demo, sujeitos a limites e condições. |
| Motor de Roteirização | OSRM API (`router.project-osrm.org`) com fallback local obrigatório | Cálculo de distância real, tempo e geometria da rota; em falha ou timeout de 4 s, Haversine × 1,3, velocidade urbana média configurável e GeoJSON `LineString` válido. OSRM é best-effort, nunca dependência crítica da demo. |
| Inteligência Artificial | Gemini Flash API (ou GPT-4o-mini) | Triagem sanitária e estruturação de dados livres | Baixa latência e suporte nativo a Structured Outputs (JSON). |
| Hospedagem / Deploy | Vercel | Ambiente de produção da demo pública | CI/CD automático via GitHub (mantendo demo estável durante a avaliação). |

## 3. Estrutura de Diretórios do Projeto

Estrutura-alvo consolidada. O starter kit descrito contém somente schema, tipagens, cliente Supabase, duas rotas, variáveis de ambiente e guia de setup. Páginas, componentes e módulos auxiliares são itens previstos, não entregues comprovadamente.

```text
food-logistics-mvp/
├── supabase/
│   └── schema.sql               # Criação das 4 tabelas + seed sintético
├── src/
│   ├── app/
│   │   ├── layout.tsx           # Layout global + seletor de perfil (1 clique para jurados)
│   │   ├── page.tsx             # Dashboard principal com Mapa + KPIs logísticos
│   │   ├── donor/
│   │   │   └── page.tsx         # Painel do Estabelecimento (cadastro de excedentes)
│   │   ├── distribution/
│   │   │   └── page.tsx         # Painel do Ponto de Entrega (recebimento e baixa)
│   │   └── api/
│   │       ├── triage/route.ts  # Endpoint de triagem sanitária via LLM
│   │       ├── donations/route.ts # CRUD de doações (previsto; não consta do ZIP)
│   │       └── routes/route.ts  # Motor de Match + Roteirização OSRM
│   ├── components/
│   │   ├── MapView.tsx          # Componente Leaflet (carregado via dynamic ssr: false)
│   │   ├── DonationForm.tsx     # Formulário do doador com feedback da IA
│   │   ├── RouteSidebar.tsx     # Lista de paradas, alertas sanitários e status
│   │   └── RoleSwitcher.tsx     # Alternador de perfil sem login bloqueante
│   ├── lib/
│   │   ├── supabase.ts          # Cliente Supabase
│   │   ├── ai-triage.ts         # Prompt estruturado e validação sanitária
│   │   ├── osrm.ts              # Integração com OSRM (cálculo de rota e GeoJSON)
│   │   └── matcher.ts           # Lógica de pareamento oferta x demanda vulnerável
│   └── types/
│       └── logistics.ts         # Tipagens TypeScript compartilhadas
├── .env.example                 # Variáveis de ambiente documentadas
├── SETUP_DIA1.md                 # Guia de configuração e testes
└── README.md                    # Documentação técnica + aviso de dados sintéticos
```

## 4. Pipeline e Fluxo de Dados (End-to-End)

### Diagrama de Arquitetura

```mermaid
flowchart LR
    A[Estabelecimento Doador] -->|1. Descrição do alimento| B[API /api/triage]
    B -->|2. Prompt estruturado| C[LLM - Triagem Sanitária]
    C -->|3. Risco, validade e elegibilidade| B
    B -->|4. Salva doação aprovada| D[(Supabase PostgreSQL)]
    E[Central Logística] -->|5. Aciona Otimização| F[API /api/routes]
    D -->|6. Lê doações pendentes + demanda CRAS| F
    F -->|7. Coordenadas de coleta e entrega| G[OSRM Routing API]
    G -->|8. Tempo, distância e GeoJSON| F
    F -->|9. Valida cada lote até seu dropoff e salva| D
    D -->|10. Renderiza rota e paradas| H[Mapa Interativo Leaflet]
    I[Ponto de Vulnerabilidade] -->|11. Confirma recebimento| D
```

### Detalhamento das Etapas do Fluxo

#### Etapa 1: Captação de Excedentes (Input)

O estabelecimento acessa o painel e informa: descrição do alimento em texto livre (ex.: "45 porções de arroz, feijão e carne de panela preparados às 11h30"), quantidade estimada de porções e modalidade `delivery_mode` (`municipal_pickup` para coleta municipal ou `self_delivery` para entrega pelo doador). Este campo não compartilha o enum de `route_stops.action`.

#### Etapa 2: Triagem Sanitária Automatizada (/api/triage)

O backend pode enviar os dados para um provedor de IA, mas a chave, a cota ou o próprio serviço podem falhar. `/api/triage` deve aplicar limite simples por IP ou cache para os dois exemplos fixos da demo e manter fallback heurístico determinístico. A triagem é somente uma simulação; não é autorização sanitária.

Payload conceitual de saída estruturada (JSON; exemplo original, não contrato confirmado do endpoint):

```json
{
  "elegivel": true,
  "categoria": "refeicao_pronta",
  "risco_sanitario": "medio",
  "janela_validade_horas": 2,
  "temperatura_recomendada": "> 60 C (quente) ou < 4 C (refrigerado)",
  "justificativa": "Sobra limpa apta para consumo imediato em caixa térmica."
}
```

Se `elegivel: false` (ex.: alimento exposto por horas no bufê ou fora da validade), a doação é bloqueada com explicação educativa ao estabelecimento.

#### Etapa 3: Persistência e Fila Logística

Doações elegíveis são gravadas na tabela `donations` com `status = 'pending'` e timestamp de expiração calculado (`expires_at`). Todas as colunas que representam instantes são `TIMESTAMPTZ`; comparar instantes em UTC e só formatar para o fuso local na apresentação. O schema também prevê `rejected` para registrar rejeições e `routed` para doações alocadas. O comportamento exato da API em rejeições precisa ser conferido no código.

#### Etapa 4: Motor de Match e Roteirização (/api/routes)

O motor consulta no Supabase:

- Todas as doações `pending`; `delivery_mode` indica se coleta municipal é necessária ou se o doador entrega.
- Os pontos de distribuição (`distribution_point`) avaliados por déficit de porções no dia e proximidade. O índice de vulnerabilidade estava na proposta conceitual, mas não consta no SQL posterior.

**Regra temporal por doação (Core Logístico):** Para cada lote, verificar o tempo previsto entre agora e sua própria parada `dropoff`:

$$T_{\text{chegada ao dropoff da doação } i} \le T_{\text{validade restante da doação } i}$$

O horário é calculado com a duração acumulada até o dropoff daquele lote, incluindo os tempos de serviço das paradas. Uma aprovação global pelo tempo total da rota não basta: cada doação precisa continuar dentro da própria validade quando sair do veículo.

Se o limite for excedido, o lote não deve ser atribuído a esse destino/ordem de paradas. Parâmetros sanitários são apenas valores sintéticos de demo, não recomendação de segurança alimentar.

**Resiliência do roteador:** a chamada OSRM pública recebe timeout de 4 s. Erro ou timeout produz distância aproximada em linha reta multiplicada por 1,3, duração pela velocidade urbana média configurada e GeoJSON válido para os pontos ordenados. Identificar a rota como estimada; não apresentar essa aproximação como trajeto rodoviário ou duração real.

A rota final (com o traçado `geometry_geojson`, distância em km e tempo em minutos) é salva em `routes` e `route_stops`.

#### Etapa 5: Execução, Baixa e Indicadores de Impacto

O mapa Leaflet exibe os pinos (restaurantes em azul, pontos de vulnerabilidade em laranja/vermelho conforme urgência) e desenha as rotas ativas.

O gestor do ponto de entrega confirma o recebimento no painel (`status = 'delivered'`).

O dashboard atualiza automaticamente os KPIs:

- Total de porções redistribuídas.
- Tempo médio entre oferta e entrega.
- Estimativa de resíduos desviados de aterros (kg) e emissões evitadas (kg de CO₂e).

## 5. Modelagem do Banco de Dados (Supabase)

**Referência de implementação:** schema SQL gerado posteriormente pelo Gemini, reproduzido integralmente no Apêndice A. Todos os registros da demo serão sintéticos. O modelo anterior era conceitual e não deve ser misturado ao schema abaixo.

| Tabela | Campos |
|---|---|
| `organizations` | `id`, `name`, `type`, `address`, `neighborhood`, `lat`, `lng`, `capacity_or_demand`, `current_stock_portions`, `contact_synthetic`, `is_synthetic`, `created_at` |
| `donations` | `id`, `donor_id`, `description`, `portions`, `prepared_at`, `expires_at`, `validity_window_hours`, `risk_level`, `transport_notes`, `eligible`, `triage_reason`, `delivery_mode`, `status`, `created_at` |
| `routes` | `id`, `vehicle_label`, `total_duration_minutes`, `total_distance_km`, `total_portions`, `estimated_co2_saved_kg`, `sanitary_window_ok`, `routing_engine`, `status`, `geometry_geojson`, `created_at` |
| `route_stops` | `id`, `route_id`, `organization_id`, `donation_id`, `stop_order`, `action`, `portions_delta`, `eta_minutes`, `completed_at` |

### Valores permitidos no SQL

- `organizations.type`: `donor`, `distribution_point`.
- `donations.delivery_mode`: `municipal_pickup`, `self_delivery`.
- `donations.risk_level`: `baixo`, `medio`, `alto`.
- `donations.status`: `pending`, `routed`, `in_transit`, `delivered`, `rejected`.
- `routes.status`: `planned`, `active`, `completed`.
- `route_stops.action`: `pickup`, `dropoff`.

### Diferenças em relação à proposta inicial

- `capacity_or_demand` representa capacidade média de doação ou demanda diária, conforme o tipo de organização. O SQL não contém `daily_demand_portions` nem `vulnerability_score`.
- `sanitary_window_ok` é booleano, substituindo o campo conceitual `sanitary_status`.
- `completed_at` registra a data/hora de conclusão da parada, substituindo o campo conceitual `completed`.
- `route_stops.donation_id` aceita nulo.
- A rota de otimização no starter é `POST /api/routes`, e não `/api/routes/optimize`.
- O seed efetivamente reproduzido contém seis doadores, quatro pontos de distribuição e quatro doações pendentes; oito doadores era uma sugestão inicial.

## 6. Experiência de Avaliação para os Jurados

Como os jurados podem testar a demo diretamente pelo link sem rodar o código localmente (item 7.4):

**Zero barreira de autenticação:** Adicionar uma barra superior fixa (RoleSwitcher) permitindo alternar instantaneamente entre:

- Visão Central Logística (Mapa + botão "Otimizar Rotas" + KPIs)
- Visão Restaurante Doador (Formulário com botões de "Preencher Exemplo Seguro" e "Preencher Exemplo Impróprio" para testar a IA em 5 segundos)
- Visão Ponto de Entrega (Lista de chegadas previstas e botão de confirmação de recebimento)

**Botão "Resetar Cenário da Demo":** Permite restaurar os dados sintéticos iniciais caso múltiplos jurados testem a aplicação simultaneamente.

## 7. Cronograma de Execução (Sprint de 3 Dias)

### Dia 1 (27-28/11) — Fundação, Dados e IA

- [ ] Criar repositório público no GitHub (pós-abertura, histórico limpo).
- [ ] Configurar Next.js + Tailwind + shadcn/ui + Supabase.
- [ ] Executar `supabase/schema.sql`, que inclui o seed de seis estabelecimentos, quatro pontos vulneráveis e quatro doações pendentes.
- [ ] Implementar e testar /api/triage com validação sanitária via LLM.

### Dia 2 (29/11) — Roteirização, Mapa e Fluxo Completo

- [ ] Integrar OSRM com timeout de 4 s e fallback Haversine; validar a janela restante de cada doação no horário de seu próprio dropoff.
- [ ] Construir MapView.tsx com Leaflet renderizando pinos customizados e polilinhas GeoJSON.
- [ ] Conectar painéis de Doador, Central Logística e Ponto de Entrega ao banco real.

### Dia 3 (30/11 até 23h59) — Polimento, Deploy e Submissão

- [ ] Implementar KPIs de impacto e botão de reset da demo.
- [ ] Fazer deploy na Vercel e testar todo o fluxo em aba anônima.
- [ ] Escrever README.md completo (arquitetura, variáveis de ambiente e nota de dados sintéticos).
- [ ] Gravar e hospedar vídeo de até 3 minutos (público/não listado, sem login).
- [ ] Submeter no painel oficial antes das 23h59 e congelar commits no repositório até o início da final presencial (12/12).

## 8. Possíveis Melhorias (Backlog / Stretch Goals)

Recursos divididos por prioridade caso haja folga antes da submissão ou para implementar durante a final presencial (12/12).

### Fase A — Se sobrar tempo antes de 30/11 (Alto impacto visual e técnico)

**Simulador de "Novo Alerta de Excedente" em Tempo Real:**

Usar Supabase Realtime para que, ao cadastrar uma doação na aba de Doador, o pino apareça instantaneamente no mapa da Central Logística sem recarregar a página.

**Explicabilidade da Rota com IA:**

Gerar um resumo curto em linguagem natural justificando a decisão logística (ex.: "Rota priorizou o Abrigo Central devido à janela de 90 min das refeições quentes e déficit de 60 porções").

**Cálculo de Impacto Ambiental Embutido:**

Estimar automaticamente kg de alimento salvo (ex.: 0,45 kg por porção) e emissões evitadas de gases de efeito estufa (≈2,5 kg de CO₂e por kg de alimento evitado do aterro).

**Exportação de Termo de Doação Sanitária (PDF):**

Gerar um recibo simplificado amparado na Lei nº 14.016/2020 contendo hora da coleta, temperatura declarada e destino, aumentando a segurança jurídica dos restaurantes.

### Fase B — Evoluções para a Final Presencial (12/12)

**Otimização Multi-Veículo com Janela de Tempo (VRPTW):**

Evoluir o algoritmo de roteirização para suportar múltiplos veículos simultâneos com restrições diferentes (ex.: motos para entregas rápidas de até 20 marmitas vs. vans refrigeradas para grandes volumes de hortifrúti).

**Previsão de Excedentes e Demanda (Machine Learning / Série Temporal):**

Utilizar histórico simulado por dia da semana e clima para prever quais restaurantes terão maior sobra e pré-alocar veículos antes mesmo do fechamento do almoço/jantar.

**Check-in de Entrega via QR Code + Modo Offline (PWA):**

Permitir que motoristas e agentes em regiões periféricas com sinal instável confirmem coletas e entregas offline, sincronizando quando a conexão retornar.

**Bot de WhatsApp / Telegram para Captação Rápida:**

Permitir que donos de pequenos restaurantes ou cozinheiros enviem apenas uma mensagem de áudio ou foto da sobra limpa pelo WhatsApp; o agente de IA transcreve, faz a triagem sanitária e aciona a coleta automaticamente.

**Painel de Políticas Públicas (Mapa de Calor):**

Heatmap georreferenciado comparando oferta de alimentos vs. densidade de insegurança alimentar por bairro para orientar prefeituras na abertura de novos pontos fixos de distribuição.


## 9. Contexto operacional e público atendido

Esta seção consolida as informações anteriores ao documento de arquitetura na conversa.

### Captação e logística híbrida

- Restaurantes, padarias, supermercados, cozinhas industriais e hortifrúti podem ser potenciais doadores.
- Dois fluxos: entrega direta pelo estabelecimento ou coleta programada pela prefeitura/parceiros.
- Triagem proposta: alimentos in natura íntegros, produtos industrializados dentro da validade e excedentes limpos de cozinha. Restos de pratos e alimentos mantidos em condições inadequadas devem ser bloqueados.
- A proposta menciona transporte térmico/refrigerado e controle de tempo/temperatura.
- Selo de responsabilidade social e eventuais incentivos municipais são possibilidades futuras, não compromissos ou benefícios existentes.

### Público-alvo e rede de assistência

- Famílias em situação de insegurança alimentar: possíveis integrações futuras com CadÚnico e CRAS, mediante autorização e proteção de dados.
- Pessoas em situação de rua: articulação futura com Centro POP, Consultório na Rua, abrigos e entidades assistenciais.
- Pontos fixos: CRAS, cozinhas comunitárias, associações e outros equipamentos públicos aptos.
- Pontos móveis: veículos adaptados e parcerias com acolhimento noturno.
- O MVP representa demanda agregada por ponto, não cadastro individual de beneficiários. Não importar CPF, NIS, nomes ou endereços de pessoas reais para a demo.

### Enquadramento

Logística & Automação é a trilha recomendada pelo Gemini: movimentação de bens perecíveis, restrições de tempo, roteirização e balanceamento de oferta/demanda. Meio Ambiente & Economia Verde foi considerada como alternativa, mas exigiria que o impacto ambiental fosse o núcleo da solução e não somente um indicador secundário.

## 10. Backend descrito no starter kit

### `POST /api/triage`

- Recebe descrição, identificador do doador, quantidade e modalidade logística.
- Usa Gemini (`gemini-2.5-flash`, conforme a descrição do starter) com saída estruturada para classificação de elegibilidade, risco, janela e transporte.
- Fallback heurístico se a chave estiver ausente ou a IA falhar; a descrição do starter menciona timeout.
- Bloqueio de exemplos manifestamente impróprios na demo.
- Não confundir a classificação simulada com laudo sanitário. Dados ausentes ou duvidosos devem impedir aprovação automática em uso real.

### `GET /api/routes` e `POST /api/routes`

O motor de Match & Roteirização é descrito no material da seguinte maneira:

1. Busca as doações pendentes e prioriza a menor data de expiração (Earliest Deadline First).
2. Separa refeições quentes/de maior risco em rotas expressas dedicadas.
3. Consolida alimentos com maior janela de validade em lotes.
4. Cruza déficit de estoque e proximidade para selecionar o destino.
5. Consulta OSRM para distância, duração e geometria GeoJSON.
6. Se OSRM falhar ou exceder 4 s, usa Haversine × 1,3, velocidade urbana média configurada e LineString GeoJSON válida; sinaliza estimativa que não equivale a distância/tempo reais por vias.
7. Valida a janela restante de cada doação no horário do seu próprio dropoff, registra a validade da rota e estima CO₂ evitado.
8. Persiste rotas e paradas, e disponibiliza os dados ao painel.

O SQL prevê `routed`; a descrição do starter não especifica integralmente as transições, atomicidade ou tratamento de todos os erros. O algoritmo é uma heurística de roteirização e não uma garantia de ótimo global.

### Indicadores

- Porções redistribuídas; para medir entregas efetivas, contar apenas doações confirmadas.
- Tempo médio entre oferta e entrega.
- Estimativa de massa e emissões evitadas, com fatores ilustrativos da proposta original: 0,45 kg por porção e 2,5 kg CO₂e por kg de alimento. Esses fatores não foram validados e devem ser identificados como estimativas da simulação.

## 11. Configuração e testes do starter kit

### Inicialização

```bash
npx create-next-app@latest redistribuicao-alimentos --typescript --tailwind --eslint --app --src-dir
cd redistribuicao-alimentos
npm install @supabase/supabase-js leaflet react-leaflet lucide-react
npm install -D @types/leaflet
```

Criar o repositório público novo conforme o regulamento. Criar o projeto Supabase e executar `supabase/schema.sql` no SQL Editor (somente em banco de desenvolvimento: o script contém `DROP TABLE`). Extrair os arquivos do starter kit na raiz, se disponíveis, e copiar `.env.example` para `.env.local`. Preencher as chaves localmente, sem versioná-las.

Variáveis esperadas (nomes propostos para a configuração; conferir os nomes efetivos no `.env.example` do ZIP):

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
OSRM_BASE_URL=https://router.project-osrm.org
```

As chaves privilegiadas, especialmente a service role, devem ficar exclusivamente no servidor.

### Testes manuais reproduzidos do texto

```bash
npm run dev
```

Exemplo de triagem de alimento:

```bash
curl -X POST http://localhost:3000/api/triage \
  -H "Content-Type: application/json" \
  -d '{
    "donor_id": "11111111-1111-1111-1111-111111111101",
    "description": "30 marmitas lacradas de arroz, feijão e carne de panela prontas agora na cozinha",
    "portions": 30,
    "delivery_mode": "municipal_pickup"
  }'
```

Exemplo de bloqueio sanitário simulado:

```bash
curl -X POST http://localhost:3000/api/triage \
  -H "Content-Type: application/json" \
  -d '{
    "donor_id": "11111111-1111-1111-1111-111111111101",
    "description": "Restos de pratos e comida exposta no bufê aberto há 5 horas",
    "portions": 15
  }'
```

Motor de roteirização:

```bash
curl -X POST http://localhost:3000/api/routes
```

### Inventário dos arquivos mencionados no ZIP

| Arquivo | Responsabilidade |
|---|---|
| `supabase/schema.sql` | Schema, índices e seed sintético |
| `src/types/logistics.ts` | Tipagens do banco, IA e GeoJSON |
| `src/lib/supabase.ts` | Cliente Supabase |
| `src/app/api/triage/route.ts` | Triagem com fallback heurístico |
| `src/app/api/routes/route.ts` | Match e roteirização com fallback Haversine |
| `.env.example` | Configuração |
| `SETUP_DIA1.md` | Guia de execução |

O material relata a geração do arquivo `mvp-logistica-alimentos-starter.zip`, mas o ZIP em si não foi anexado a esta revisão. O SQL está no Apêndice A; o restante do código não pode ser recuperado integralmente apenas do texto colado.

## 12. Regras relevantes para submissão e avaliação

Resumo do regulamento fornecido; a transcrição das seções 5 a 9 encontra-se no Apêndice B.

- Repositório novo, público, criado após 04/11 às 21h, com commits posteriores à abertura. Não copiar código privado anterior; código aberto permitido conforme licença e origem documentada.
- Manter o repositório público até pelo menos 15/12.
- Não expor dados pessoais reais de terceiros. Uso de dados inteiramente sintéticos é uma escolha do projeto, não uma exigência universal do item 6.9 para todas as trilhas.
- Submissão até 30/11 às 23h59: nome, frase de apresentação, descrição, trilha, links dos repositórios, demo funcional, vídeo de até três minutos sem login e aceite do regulamento (incluindo a autorização mencionada no item 13.1, que não foi fornecido).
- Manter demo no ar durante a avaliação; jurados não são obrigados a executar localmente.
- Finalistas em 02/12; confirmação até 04/12 às 23h59; final em São Paulo em 12/12.
- Congelar commits após o prazo de submissão até o início da final presencial. Preparação de slides e ensaios é permitida; código só volta a ser desenvolvido no local da final.
- Todos os integrantes devem comparecer à final, salvo exceção justificada e aceita pela organização. Custos de deslocamento, hospedagem e alimentação são dos participantes.

| Critério | Pontuação |
|---|---|
| Execução técnica | 0–10 |
| Implementação técnica | 0–10 |
| Impacto | 0–10 |
| Comunicação | 0–10 |

Nota total por jurado: 0–40. Cinco projetos elegíveis por trilha podem avançar, com nota mínima de 20/40 e regras de redistribuição de vagas. As notas da fase online não contam na final. Desempate: execução técnica, depois impacto, depois maioria do júri.

## 13. Lacunas e decisões pendentes — recomendações adicionais desta revisão

Os itens abaixo não foram fechados no material e não devem ser interpretados como funcionalidades implementadas.

| Questão | Recomendação para implementação do MVP |
|---|---|
| Entrega direta | Definir como o doador escolhe o ponto, confirma entrega e atualiza estoque sem gerar rota de coleta. |
| Ciclo da doação | Formalizar `pending → routed → in_transit → delivered`, rejeições e tratamento de expiração; os enums existentes não incluem `expired`. |
| Capacidade | Evitar enviar volume superior ao déficit do ponto; definir como tratar excesso e dividir lotes. |
| Estoque e demanda | Definir quando reservar, receber e dar baixa; evitar dupla contagem. |
| Restrições de rota | Avaliar tempo restante de cada doação até a entrega, incluindo carga/descarga; não liberar rotas inviáveis. |
| Concorrência | Impedir duas otimizações simultâneas de alocar a mesma doação; persistir rota, paradas e alocação de modo atômico. |
| Fallback | Mostrar o motor utilizado e identificar trajetos estimados; fallback de IA não comprova segurança do alimento. |
| Segurança | Validar payloads, manter segredos no servidor, restringir acesso ao banco (RLS ou backend autorizado), limitar abusos e isolar dados da demo. |
| Reset da demo | Evitar que um jurado apague o cenário de outro; isolar sessões ou definir política explícita. |
| Testes | Cobrir cenário válido, rejeição, expiração, ausência de demanda, falta de doações, falha externa, duplo clique e confirmação de entrega. |
| Operação real | Exigir validação sanitária humana, rastreabilidade, controle de temperatura, regras de privacidade e verificação da legislação vigente antes de qualquer piloto real. |

### Critérios de aceite sugeridos para a demonstração

- [ ] O jurado abre o link público sem cadastro complexo e alterna entre três perfis.
- [ ] O doador registra um exemplo elegível e visualiza o retorno da triagem; um exemplo impróprio é bloqueado.
- [ ] A central logística encontra a doação, calcula destino e exibe a rota no mapa com tempo, distância e paradas.
- [ ] A central não libera rota incompatível com a validade restante.
- [ ] O ponto confirma recebimento; estoque, status e indicadores são atualizados sem dupla contagem.
- [ ] Falha de serviço externo tem tratamento visível sem apresentar estimativas como medições reais.
- [ ] README explica execução, decisões técnicas, limitações, dados sintéticos e variáveis de ambiente.
- [ ] A demo e o vídeo mostram o fluxo completo e o impacto estimado.

## Apêndice A — SQL original do starter kit

**Transcrição do texto fornecido, sem execução nem correção silenciosa.** Este script apaga as quatro tabelas existentes; use apenas em ambiente de desenvolvimento descartável. Os dados e regras de validade são fictícios e não devem orientar decisões sanitárias reais.

```sql
-- ============================================================================
-- SCHEMA INICIAL + DADOS SINTÉTICOS (MVP HACKATHON - LOGÍSTICA & AUTOMAÇÃO)
-- ============================================================================
-- AVISO DE CONFORMIDADE (Item 6.9 do Regulamento):
-- Todos os estabelecimentos, endereços, contatos, volumes e pontos de entrega
-- inseridos abaixo são 100% SINTÉTICOS (FICTÍCIOS), criados exclusivamente
-- para fins de demonstração técnica e simulação de roteirização.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Limpeza segura para reexecução em ambiente de desenvolvimento
DROP TABLE IF EXISTS route_stops CASCADE;
DROP TABLE IF EXISTS routes CASCADE;
DROP TABLE IF EXISTS donations CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- 1. Organizações (Restaurantes Doadores e Pontos de Distribuição Vulneráveis)
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('donor', 'distribution_point')),
  address TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  -- Para 'donor': capacidade média diária de doação (porções)
  -- Para 'distribution_point': demanda diária estimada (porções / famílias)
  capacity_or_demand INTEGER NOT NULL DEFAULT 50 CHECK (capacity_or_demand >= 0),
  current_stock_portions INTEGER NOT NULL DEFAULT 0 CHECK (current_stock_portions >= 0),
  contact_synthetic TEXT NOT NULL DEFAULT 'contato-ficticio@exemplo.org',
  is_synthetic BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Doações de Alimentos (com Triagem Sanitária via IA)
CREATE TABLE donations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  donor_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  portions INTEGER NOT NULL CHECK (portions > 0),
  prepared_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  validity_window_hours NUMERIC(5,2) NOT NULL,
  risk_level TEXT NOT NULL CHECK (risk_level IN ('baixo', 'medio', 'alto')),
  transport_notes TEXT NOT NULL,
  eligible BOOLEAN NOT NULL DEFAULT TRUE,
  triage_reason TEXT NOT NULL,
  delivery_mode TEXT NOT NULL DEFAULT 'municipal_pickup'
    CHECK (delivery_mode IN ('municipal_pickup', 'self_delivery')),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'routed', 'in_transit', 'delivered', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Rotas Otimizadas (Calculadas via OSRM + Restrição Sanitária)
CREATE TABLE routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_label TEXT NOT NULL,
  total_duration_minutes NUMERIC(6,2) NOT NULL,
  total_distance_km NUMERIC(6,2) NOT NULL,
  total_portions INTEGER NOT NULL DEFAULT 0,
  estimated_co2_saved_kg NUMERIC(8,2) NOT NULL DEFAULT 0,
  sanitary_window_ok BOOLEAN NOT NULL DEFAULT TRUE,
  routing_engine TEXT NOT NULL DEFAULT 'osrm',
  status TEXT NOT NULL DEFAULT 'planned'
    CHECK (status IN ('planned', 'active', 'completed')),
  geometry_geojson JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Paradas da Rota (Sequência de Coleta e Entrega)
CREATE TABLE route_stops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  route_id UUID NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  donation_id UUID REFERENCES donations(id) ON DELETE SET NULL,
  stop_order INTEGER NOT NULL CHECK (stop_order >= 1),
  action TEXT NOT NULL CHECK (action IN ('pickup', 'dropoff')),
  portions_delta INTEGER NOT NULL,
  eta_minutes NUMERIC(6,2) NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ
);

-- Índices para consultas rápidas no dashboard
CREATE INDEX idx_organizations_type ON organizations(type);
CREATE INDEX idx_donations_status_expires ON donations(status, expires_at);
CREATE INDEX idx_route_stops_route_order ON route_stops(route_id, stop_order);

-- ============================================================================
-- SEED DE DADOS SINTÉTICOS (Coordenadas simuladas na malha urbana de SP)
-- ============================================================================

INSERT INTO organizations (id, name, type, address, neighborhood, lat, lng, capacity_or_demand, current_stock_portions, contact_synthetic)
VALUES
  -- 6 Estabelecimentos Doadores (Fictícios)
  ('11111111-1111-1111-1111-111111111101', 'Restaurante Sabor Paulista (Simulado)', 'donor', 'Rua Exemplo Central, 120', 'Bela Vista', -23.5587, -46.6520, 60, 0, 'doacao1@demo.local'),
  ('11111111-1111-1111-1111-111111111102', 'Padaria Aurora Urbana (Simulada)', 'donor', 'Av. Modelo Comercial, 450', 'Pinheiros', -23.5664, -46.6908, 45, 0, 'doacao2@demo.local'),
  ('11111111-1111-1111-1111-111111111103', 'Cozinha Industrial Vértice (Simulada)', 'donor', 'Rua Logística Teste, 88', 'Barra Funda', -23.5255, -46.6675, 120, 0, 'doacao3@demo.local'),
  ('11111111-1111-1111-1111-111111111104', 'Hortifrúti Campo Verde (Simulado)', 'donor', 'Rua dos Pomares Fictícios, 310', 'Vila Mariana', -23.5895, -46.6347, 90, 0, 'doacao4@demo.local'),
  ('11111111-1111-1111-1111-111111111105', 'Bistrô Praça Nova (Simulado)', 'donor', 'Praça da Demonstração, 15', 'República', -23.5431, -46.6428, 35, 0, 'doacao5@demo.local'),
  ('11111111-1111-1111-1111-111111111106', 'Supermercado Rede Sol (Simulado)', 'donor', 'Av. Teste Leste, 900', 'Mooca', -23.5542, -46.5985, 150, 0, 'doacao6@demo.local'),

  -- 4 Pontos de Distribuição em Áreas de Vulnerabilidade (Fictícios)
  ('22222222-2222-2222-2222-222222222201', 'Ponto Solidário Centro-Sé (CRAS Simulado)', 'distribution_point', 'Largo Fictício da Acolhida, 40', 'Sé', -23.5505, -46.6333, 140, 20, 'ponto.centro@demo.local'),
  ('22222222-2222-2222-2222-222222222202', 'Cozinha Comunitária Leste-01 (Simulada)', 'distribution_point', 'Rua Esperança Demo, 210', 'Brás', -23.5453, -46.6164, 110, 15, 'ponto.bras@demo.local'),
  ('22222222-2222-2222-2222-222222222203', 'Abrigo Temporário Oeste (Simulado)', 'distribution_point', 'Av. Acolhimento Teste, 75', 'Lapa', -23.5280, -46.7042, 80, 10, 'ponto.lapa@demo.local'),
  ('22222222-2222-2222-2222-222222222204', 'Associação de Famílias Sul-02 (Simulada)', 'distribution_point', 'Rua Comunidade Simulada, 512', 'Ipiranga', -23.5912, -46.6098, 95, 25, 'ponto.ipiranga@demo.local');

-- 4 Doações Pendentes Iniciais (para testar o botão "Otimizar Rotas" imediatamente)
INSERT INTO donations (
  donor_id, description, portions, prepared_at, expires_at,
  validity_window_hours, risk_level, transport_notes, eligible,
  triage_reason, delivery_mode, status
)
VALUES
  (
    '11111111-1111-1111-1111-111111111101',
    '45 marmitas lacradas de arroz, feijão e frango grelhado (sobra limpa de cozinha, não exposta em bufê)',
    45,
    NOW(),
    NOW() + INTERVAL '2 hours',
    2.0,
    'alto',
    'Transporte imediato em caixa térmica acima de 60°C. Limite máximo de 2h até consumo.',
    TRUE,
    'Alimento pronto próprio para consumo (sobra limpa sob controle térmico, conforme Lei 14.016/2020).',
    'municipal_pickup',
    'pending'
  ),
  (
    '11111111-1111-1111-1111-111111111103',
    '70 porções de macarrão ao sugo com carne moída embaladas a vácuo e resfriadas a 4°C',
    70,
    NOW(),
    NOW() + INTERVAL '4 hours',
    4.0,
    'medio',
    'Manter refrigerado entre 2°C e 5°C em veículo isotérmico ou caixa com gelo reciclável.',
    TRUE,
    'Refeição pronta resfriada corretamente em cadeia fria segura.',
    'municipal_pickup',
    'pending'
  ),
  (
    '11111111-1111-1111-1111-111111111102',
    '40 kits de pães franceses, bisnaguinhas e bolos simples produzidos hoje cedo',
    40,
    NOW(),
    NOW() + INTERVAL '18 hours',
    18.0,
    'baixo',
    'Embalagem fechada em temperatura ambiente, protegida de umidade.',
    TRUE,
    'Produtos de panificação secos sem recheio perecível; baixo risco microbiológico.',
    'municipal_pickup',
    'pending'
  ),
  (
    '11111111-1111-1111-1111-111111111104',
    '60 kits de hortifrúti (bananas, maçãs, cenouras e batatas) íntegros fora do padrão estético',
    60,
    NOW(),
    NOW() + INTERVAL '48 hours',
    48.0,
    'baixo',
    'Caixas plásticas higienizadas em temperatura ambiente arejada.',
    TRUE,
    'Alimentos in natura íntegros com ampla janela de distribuição.',
    'municipal_pickup',
    'pending'
  );
```

## Apêndice B — Regulamento fornecido (seções 5 a 9)

Transcrição do texto do usuário, não verificada externamente. O item 13.1 referido na submissão não foi incluído na fonte.

5.1. O Evento tem 7 trilhas temáticas, descritas no item 5.2. Os exemplos de cada trilha não formam uma lista fechada. O que fica de fora de uma trilha não concorre nela (item 5.5). Projetos nos temas proibidos do item 6.8 são recusados em qualquer trilha, e as regras de dados reais do item 6.9 valem para todas.
5.2. As trilhas.
Meio ambiente & economia verde. Projetos cuja função principal é reduzir impacto ambiental, conservar recursos naturais ou viabilizar mercados da economia verde. Exemplos: mercados de créditos de carbono, de reciclagem e de energia renovável; monitoramento ambiental e climático; eficiência energética e hídrica; ferramentas de apoio à pesquisa ambiental. Ficam de fora projetos em que o tema ambiental é só um rótulo ou um recurso acessório, como uma loja comum com selo verde.
Cultura & economia criativa. Projetos de criação, circulação ou consumo de cultura. Exemplos: música, artes visuais e cênicas, audiovisual, literatura, redes sociais e comunidades criativas, ferramentas para artistas e criadores e formas de remunerar quem cria. Ficam de fora ferramentas de publicidade e marketing em geral, automação de perfis e de engajamento artificial (bots, seguidores e curtidas falsos) e projetos que reproduzam obras de terceiros sem autorização.
Acesso à educação. Projetos que ajudam pessoas a aprender ou a ensinar. Exemplos: ferramentas de aprendizado e ensino, assistentes pessoais de estudo, tradução e adaptação de conteúdo, inclusive para acessibilidade, e apoio a professores e escolas. Ficam de fora assistentes de uso geral sem foco em aprendizado e ferramentas para colar em provas ou burlar detectores de plágio.
Saúde & bem-estar. Projetos de cuidado com a saúde física e mental. Exemplos: chatbots de atendimento e triagem, ferramentas de busca de serviços e informações de saúde, marketplaces de serviços de saúde e bem-estar, saúde mental, atividade física, sono e nutrição. Ficam de fora diagnóstico ou prescrição automáticos apresentados como substitutos de profissional de saúde, venda de medicamentos sem a prescrição exigida e o uso de dados reais de pacientes.
Pagamentos & finanças. Projetos sobre como pessoas e empresas pagam, recebem, guardam e investem dinheiro. Exemplos: infraestrutura de pagamentos, trading bots, agentes financeiros, gestão financeira pessoal e de pequenas empresas e acesso a crédito. Ficam de fora apostas, cassinos e jogos de azar; promessas de rendimento garantido e esquemas de pirâmide; manipulação de mercado; e emissão de tokens ou criptoativos para captar dinheiro do público.
Cibersegurança. Projetos que protegem pessoas, dados e sistemas. Exemplos: ferramentas de proteção, agentes de monitoramento, detecção de fraude e de phishing, privacidade e gestão de identidade e acesso. Ferramentas de teste de invasão só entram com finalidade defensiva e testadas em sistemas próprios ou com autorização por escrito. Ficam de fora malware, exploits e ferramentas feitas para invadir, espionar ou escapar de detecção.
Logística & automação. Projetos que movem bens, informação ou trabalho de forma mais eficiente. Exemplos: conectores e integrações entre sistemas, automação de fluxos de trabalho, robótica, roteirização, estoque e cadeia de suprimentos. Ficam de fora automações de spam, de criação de contas falsas ou de burla de captchas e limites de plataformas, e coleta de dados que viole os termos do site de origem ou exponha dados pessoais.
5.3. Cada time escolhe uma trilha ao submeter o projeto, e cada projeto concorre em uma só trilha. Um projeto que toca mais de um tema concorre na trilha do seu foco principal.
5.4. Enquadramento. Para concorrer em uma trilha, o problema que o projeto resolve e o público que ele atende precisam estar dentro dela. Citar o tema ou acrescentar uma funcionalidade secundária ligada a ele não basta.
5.5. O júri avalia se cada projeto se enquadra o suficiente na trilha escolhida. Se não se enquadrar, o júri pode avaliá-lo na trilha em que ele se encaixa melhor ou, se ele não se enquadrar bem em nenhuma, considerá-lo inelegível para a final e para os prêmios. O enquadramento é uma condição para concorrer, não um critério de nota.
5.6. Os mesmos critérios de avaliação (item 9) e as mesmas regras valem para todas as trilhas.
6. O projeto

6.1. Repositório novo. Todo o código entregue deve estar em um ou mais repositórios públicos no GitHub, criados depois do fim da sessão de abertura (4 de novembro, às 21h), com todos os commits feitos a partir desse momento. Todo o código desenvolvido durante o Evento precisa estar nesses repositórios. Repositórios criados antes disso, forks de outros repositórios ou repositórios com histórico importado de antes disso desclassificam o projeto.
6.2. Trabalho anterior. O projeto pode dar continuidade a uma ideia ou a um produto que já existia, mas nenhum código anterior ao Evento que não seja público, inclusive código privado do próprio time, pode ser copiado para os repositórios entregues. A exceção é código aberto que já era público e acessível a todos os participantes antes do Evento, como starter kits, boilerplates, bibliotecas e frameworks. Esse código pode ser instalado como dependência ou copiado para o repositório novo, sem o histórico original e em um commit cuja mensagem indique a origem (por exemplo, o link do repositório copiado).
6.3. Ferramentas. A escolha das tecnologias é livre. Nenhuma ferramenta, produto ou serviço de patrocinador, parceiro ou terceiro é exigido para participar, ser avaliado ou receber qualquer prêmio. As tecnologias escolhidas contam só dentro do critério de implementação técnica (item 9.1), com o mesmo peso para qualquer ferramenta.
6.4. Inteligência artificial. Ferramentas de IA, como agentes, copilotos, modelos de linguagem e geração de imagem, são permitidas e recomendadas.
6.5. Código e conteúdo de terceiros. Bibliotecas, frameworks, APIs e código aberto podem ser usados, respeitadas as suas licenças. O time declara que tem o direito de usar tudo o que submete.
6.6. Licença. Uma licença open source não é exigida, mas é recomendada. Uma licença ou restrição que impeça os jurados de ler, executar e testar o código desclassifica o projeto, porque ele não pode ser avaliado.
6.7. Repositório público. Os repositórios precisam ficar públicos e acessíveis pelo menos até 15 de dezembro. Se ficarem privados ou forem apagados antes disso, o projeto perde a avaliação e os prêmios.
6.8. Temas proibidos. São recusados ou removidos, em qualquer trilha, os projetos cuja finalidade principal ou uso previsível seja:
conteúdo adulto: pornografia ou material sexualmente explícito; apps de namoro ou encontros casuais para adultos; ferramentas que gerem conteúdo NSFW ou burlem filtros desse conteúdo;
substâncias reguladas e ilegais: compra, venda ou fabricação de drogas ilícitas; apps que promovam o consumo abusivo de álcool, tabaco ou vaping; marketplaces de parafernália;
violência, armas e dano: software ligado a armas, como designs impressos de armas de fogo, munição ou marketplaces de armas; apps que incentivem ou facilitem autolesão ou suicídio; jogos ou agregadores de violência gráfica e gore;
assédio e discurso de ódio: ferramentas de cyberbullying, spam ou ataques anônimos a pessoas; projetos que promovam discriminação, racismo, sexismo ou xenofobia; ferramentas de doxxing, como scraping para expor dados pessoais;
software malicioso e fraude acadêmica: malware, ransomware, spyware ou ferramentas para danificar infraestrutura; ferramentas para colar em provas ou burlar detectores de plágio;
apostas e esquemas financeiros: apostas, cassinos e jogos de azar; esquemas de pirâmide; promessas de rendimento garantido; emissão de tokens ou criptoativos para captar dinheiro do público.
Um projeto que trata desses temas para proteger pessoas, como detecção de malware, combate ao discurso de ódio, prevenção ao suicídio ou apoio a quem quer parar de apostar, não é proibido. O critério é o que o projeto faz e o uso que ele facilita, não o assunto que menciona. Em caso de dúvida, a Comissão Organizadora decide, e o time pode consultá-la antes de submeter pelo e-mail oi@hackbrasil.com.
6.9. Dados reais. As demos não podem expor dados pessoais reais de terceiros. Projetos de saúde usam dados sintéticos; projetos de finanças podem fazer a demo em ambientes de teste ou simulação, em vez de transações reais; ferramentas de segurança só são testadas em sistemas próprios ou com autorização por escrito.
7. Submissão

7.1. A submissão é feita no painel do time até 30 de novembro, às 23h59. Vale a última versão enviada dentro do prazo. Na fase online, o júri avalia cada repositório no estado do último commit enviado ao GitHub até esse horário; commits posteriores não são considerados.
7.2. A submissão precisa ter:
nome, frase de apresentação e descrição do projeto;
a trilha escolhida;
o link de cada repositório no GitHub;
o link da demo funcionando;
o link de um vídeo de até 3 minutos, acessível sem login, que mostre o produto funcionando. O vídeo pode ser em português ou inglês, à escolha do time (item 9.8); e
o aceite deste Regulamento por quem envia, em nome do time, com a autorização para compartilhar os dados do time e do projeto descrita no item 13.1. Sem esse aceite, a submissão não é enviada.
7.3. A demo deve continuar no ar durante a avaliação. Se ela estiver fora do ar, o júri pode avaliar o projeto só pelo vídeo e pelo código.
7.4. Os jurados não são obrigados a instalar nem a executar o projeto e podem avaliá-lo com base no código, na demo e no vídeo.
8. Final presencial

8.1. Os finalistas são anunciados em 2 de dezembro. Os 5 projetos elegíveis mais bem avaliados de cada trilha vão para a final, desde que atinjam a nota mínima de 20 pontos (item 9.4). As vagas que sobrarem em uma trilha podem ir para os times mais bem avaliados de outras trilhas.
8.2. O time finalista confirma presença até 4 de dezembro, às 23h59. Sem confirmação, a Comissão Organizadora pode convidar o próximo time mais bem avaliado da mesma trilha.
8.3. Na final, em 12 de dezembro, em São Paulo, os times terminam o projeto presencialmente e o apresentam ao júri. O formato, os horários e as regras específicas da final são enviados aos finalistas por e-mail junto com o anúncio dos finalistas, antes do prazo de confirmação de presença.
8.4. Preparação para a final. Entre o fim do prazo de submissão (30 de novembro, às 23h59) e o início da final, os repositórios entregues ficam congelados: os times finalistas não podem fazer commits neles nem alterar o código. Nesse período, podem preparar a apresentação, como slides, roteiro e ensaios, e manter a demo no ar sem mudar o código. O desenvolvimento recomeça no local da final, em 12 de dezembro, nos mesmos repositórios. Commits feitos no período congelado podem levar à desclassificação.
8.5. Todos os integrantes do time precisam estar presentes. Um integrante pode faltar por motivo justificado e comprovado, como problema de saúde ou outro compromisso inadiável, aceito pela Comissão Organizadora, sem deixar de fazer parte do time. O time que não comparecer à final não concorre aos prêmios da final.
8.6. Viagem, hospedagem e alimentação são por conta de cada participante. Para entrar no local, é obrigatório apresentar documento oficial com foto e seguir as regras do prédio.
9. Avaliação

9.1. Critérios. Nas duas fases, o júri avalia quatro critérios, todos com o mesmo peso: execução técnica, ou seja, se o produto funciona e está completo; implementação técnica, ou seja, a arquitetura, a qualidade do código e a escolha e o uso das tecnologias, APIs e ferramentas; impacto do projeto, ou seja, o efeito sobre o problema e o público da trilha (item 5.2); e qualidade da comunicação do projeto, expressa no vídeo da fase online e na apresentação ao júri na final.
9.2. Notas. Cada jurado dá a cada critério uma nota de 0 a 10. A nota do jurado é a soma das quatro, de 0 a 40 pontos, e a nota do projeto é a média das notas dos jurados que o avaliaram.
9.3. Fases. Na fase online, a nota define só a classificação para a final (item 8.1). Na final, o júri dá novas notas, a partir do zero, com base no projeto e na apresentação feitos no dia; as notas da fase online não contam para o resultado final.
9.4. Nota mínima e júri. Para ir à final, o projeto precisa de pelo menos 20 de 40 pontos na fase online, o que equivale a uma média 5 por critério. Os jurados são anunciados até 30 de novembro. O jurado que tiver vínculo pessoal, profissional ou societário com integrante de um time não avalia esse time.
9.5. Desempate. Em caso de empate, dentro da mesma fase, decide a maior nota em execução técnica; persistindo o empate, a maior nota em impacto; e, depois disso, a maioria do júri.
9.6. Resultado. Os vencedores são anunciados em 12 de dezembro. As notas e decisões do júri são finais. Denúncias de descumprimento deste Regulamento podem ser enviadas para oi@hackbrasil.com até 3 dias depois de cada anúncio e são julgadas pela Comissão Organizadora.
9.7. Menções honrosas. Na final, o júri pode conceder menções honrosas a times finalistas que se destacarem, além dos três primeiros lugares. O número de menções é definido pelo júri, que também pode não conceder nenhuma.
9.8. Idioma. A submissão, o vídeo e a apresentação na final podem ser em português ou em inglês, à escolha do time. O idioma não influencia a nota. A Realizadora garante que cada projeto seja avaliado por jurados que entendam português.
