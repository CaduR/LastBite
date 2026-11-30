# Arquitetura

## Estado atual

O MVP tem páginas separadas em `/` (landing), `/central`, `/doador` e `/recebimento`. Cada aba pode carregar quatro lotes iniciais, cadastrar ofertas em seis doadores, visualizar quatro pontos no Leaflet e confirmar os lotes individualmente. A Central prioriza a fila pela expiração, separa a coleta expressa e tenta consolidar coletas compatíveis. `POST /api/routes` cruza distância e demanda restante, consulta OSRM com alternativa local e compara a previsão de entrega com a expiração de cada lote. O mapa da Central solicita a localização apenas após ação explícita, ou pesquisa cidades brasileiras pelo Photon; essa localização serve apenas para recentralizar a tela e não é persistida.

A entrada pública inclui landing page e seleção de perfil (`/acesso`); o jurado pode abrir a Central sem cadastro. Empresa doadora e ONG/ponto de distribuição acessam os painéis sintéticos de `/doador` e `/recebimento`. Não há contas persistentes nem autenticação real nesta versão.

O estado de navegação fica no armazenamento da aba. Com `DATABASE_URL` e o esquema migrado, o servidor grava ofertas, rotas, paradas e confirmações no PostgreSQL. A reserva considera estoque e rotas anteriores, e o recebimento atualiza o estoque na mesma transação. Cada cenário usa reservas e estoque próprios. Sem a variável, a demo funciona por aba. Os endpoints usam datas ISO em UTC. A estimativa local usa 25 km/h.

## Transporte e recorrência da demonstração

O painel /transporte simula duas equipes municipais. Uma equipe assume a rota, pode pedir substituição antes da primeira coleta e registra as paradas na ordem planejada. Recebimento municipal exige coleta registrada nesta aba. A Central mostra atrasos estimados, substituições e lotes sem responsável.

A atribuição de equipe e a coleta usam armazenamento da aba e não integram o cenário compartilhado no PostgreSQL. Abra os painéis na mesma aba para demonstrar essas etapas. Entregas pelo doador seguem diretamente ao Recebimento.

O Doador pode guardar um modelo semanal fictício nesta aba. No dia correspondente em São Paulo, o modelo gera um lote por cenário com uma nova triagem. O horário previsto é uma referência para a coleta. O destino é uma preferência local usada no planejamento se houver prazo e capacidade.

## Arquitetura planejada do MVP

Monólito Next.js: interface em Server Components com limites client pequenos; Route Handlers para triagem, ofertas e sugestão de rota; PostgreSQL hospedado no Supabase com Drizzle/`pg`; APIs de roteamento e IA opcionais e isoladas atrás de módulos de servidor. Nenhum token ou URL com segredo deve entrar em código de cliente ou `NEXT_PUBLIC_*`.

Fluxo planejado: doador → validação de entrada e triagem demonstrativa → lote elegível ou rejeitado → matcher de oferta/demanda sintética → roteamento com limite de 4 s e fallback → paradas, verificação temporal por doação até cada dropoff → confirmação simulada.

## Limites de domínio

- `delivery_mode` na doação: `municipal_pickup | self_delivery` (responsável pela logística da oferta).
- `action` em `route_stops`: `pickup | dropoff` (evento dessa parada na rota).
- Instantes persistidos usam `TIMESTAMPTZ`, são comparados como instantes UTC e formatados na apresentação conforme o fuso local.
- Perecibilidade pertence a cada lote: somar tempos de rota não substitui checar o horário previsto de dropoff do lote correspondente.
- Rota pública OSRM não é dependência crítica: timeout de 4 s ou erro aciona haversine × 1,3, velocidade média configurável e LineString GeoJSON entre pontos ordenados.
- A busca manual de cidade consulta Photon (`photon.komoot.io`) somente após envio, limita resultados a cinco, consulta no máximo uma vez por segundo e mantém cache por tela. O serviço público é best-effort; em caso de falha, a Central mantém o cenário de São Paulo disponível. As coordenadas do navegador não são enviadas ao Photon nem ao backend do LastBite; o mapa carrega tiles do OpenStreetMap da área selecionada.
- Cada resposta de triagem é validada em runtime. Limite por IP/caching e fallback determinístico reduzem falhas e abuso, mas limite em memória local não garante cota global em funções serverless; esse limite deve ficar explícito até escolher armazenamento distribuído.

## Persistência e confiança

Supabase é o provedor PostgreSQL da demo. O driver `pg` usa um pool por processo com até cinco conexões, criado sob demanda, e valida TLS com a CA raiz do Supabase (`DATABASE_SSL_CA_BASE64`). O schema tem quatro tabelas e as migrações ficam em `drizzle/`. A aba mantém uma cópia da fila. Com o banco configurado, outro navegador pode abrir o cenário pelo código e sincronizar a fila com **Atualizar do banco**. O código do cenário dá acesso aos lotes sintéticos e, por meio deles, às ações. Contas e permissões por organização são requisitos de uma operação piloto.

## Decisões pendentes

O Gemini pode classificar dois exemplos fixos com saída validada de elegibilidade, risco, janela e condições de transporte. O limite da janela vem do cenário determinístico e a recusa do exemplo impróprio prevalece. A resposta ou falha é cacheada por cenário durante cinco minutos na instância. Credenciais e migração do banco hospedado e cota do Gemini dependem da configuração da equipe.
