# Arquitetura

## Estado atual

O MVP demonstra uma oferta por vez. A página apresenta Doador, Central logística e Recebimento. `POST /api/triage` valida a entrada e usa dois resultados sintéticos predefinidos. `POST /api/routes` escolhe o primeiro ponto com capacidade para o lote, consulta OSRM para coordenadas fixas, gera uma alternativa local quando necessário e compara a previsão de entrega com a expiração do lote. A confirmação é simulada na página.

O estado vive em memória no navegador e é reiniciado ao recarregar. Isso dá a cada jurado um cenário independente e elimina a dependência de um banco para a avaliação. Os endpoints usam datas ISO em UTC. O PostgreSQL segue preparado como extensão, com schema vazio e sem migração aplicada. A estimativa local usa 25 km/h. A tela apresenta a sequência de paradas em texto e a API retorna GeoJSON.

## Arquitetura planejada do MVP

Monólito Next.js: interface em Server Components com limites client pequenos; Route Handlers para triagem, ofertas e sugestão de rota; PostgreSQL hospedado no Supabase com Drizzle/`pg`; APIs de roteamento e IA opcionais e isoladas atrás de módulos de servidor. Nenhum token ou URL com segredo deve entrar em código de cliente ou `NEXT_PUBLIC_*`.

Fluxo planejado: doador → validação de entrada e triagem demonstrativa → lote elegível ou rejeitado → matcher de oferta/demanda sintética → roteamento com limite de 4 s e fallback → paradas, verificação temporal por doação até cada dropoff → confirmação simulada.

## Limites de domínio

- `delivery_mode` na doação: `municipal_pickup | self_delivery` (responsável pela logística da oferta).
- `action` em `route_stops`: `pickup | dropoff` (evento dessa parada na rota).
- Instantes persistidos usam `TIMESTAMPTZ`, são comparados como instantes UTC e formatados na apresentação conforme o fuso local.
- Perecibilidade pertence a cada lote: somar tempos de rota não substitui checar o horário previsto de dropoff do lote correspondente.
- Rota pública OSRM não é dependência crítica: timeout de 4 s ou erro aciona haversine × 1,3, velocidade média configurável e LineString GeoJSON entre pontos ordenados.
- Cada resposta de triagem é validada em runtime. Limite por IP/caching e fallback determinístico reduzem falhas e abuso, mas limite em memória local não garante cota global em funções serverless; esse limite deve ficar explícito até escolher armazenamento distribuído.

## Persistência e confiança

Supabase é o provedor planejado de PostgreSQL; o driver usado pela base é `pg`. Pool único por processo, máximo inicial de 5, criado sob demanda. Sem `DATABASE_URL`, build, lint e testes de fronteira não conectam. SQL/migrações só serão adicionados após derivar o esquema dos fluxos e revisá-lo; nada será aplicado a um banco nesta etapa.

## Decisões pendentes

Escolher conexão pooled vs direta conforme o projeto Supabase; validar limites concorrentes em Vercel; selecionar fornecedor de IA; confirmar a estratégia de limite/caching; definir origem de demanda e parâmetros sintéticos. OSRM, tiles e mapas dependem de termos, cota e disponibilidade dos respectivos serviços.
