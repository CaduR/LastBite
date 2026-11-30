# LastBite — resgate alimentar

## Problema e objetivo

Estabelecimentos geram excedentes perecíveis enquanto organizações de apoio precisam de alimentos. O LastBite organiza ofertas, aceite, coleta ou entrega e confirmação de recebimento. A operação inicial conecta parceiros convidados em Bauru; a rede pública permite descobrir locais de ajuda por cidade.

## Público e papéis

- **Restaurante:** oferece alimento a um receptor parceiro e escolhe entrega própria ou coleta.
- **Receptor:** avalia a oferta, registra aceite ou recusa e confirma o recebimento.
- **Equipe de transporte:** assume coletas disponíveis e registra a retirada.
- **Central:** convida e revoga participantes da operação.
- **Público:** pesquisa locais de ajuda em fontes públicas, sem que esses pontos sejam tratados como parceiros confirmados.

A apresentação pública pode contextualizar o desperdício alimentar com fontes oficiais, deixando claro que estatísticas globais ou nacionais não são resultados medidos pela plataforma.

Todos os nomes, quantidades, endereços, coordenadas e contatos da demo são fictícios. A aplicação não deve receber dados reais de beneficiários. A localização atual é opcional, depende de permissão explícita do navegador e serve apenas para centralizar o mapa; não é salva pelo LastBite. O navegador solicita ao OpenStreetMap os tiles da área exibida, e a busca manual envia o nome da cidade ao Photon.

## Rede pública e operação em Bauru

A rede pública consulta locais de ajuda por cidade brasileira ou pela área navegada no mapa, com filtros por tipo, nome e endereço. Mostra endereço e fonte quando disponíveis. A fonte pública tem cache de cinco minutos e não informa disponibilidade em tempo real. Esses pontos servem para descoberta e permanecem fora das rotas e dos receptores cadastrados.

A operação inicial em Bauru conecta restaurantes, receptores confirmados e equipes convidadas pela Central. O restaurante envia a oferta para um receptor específico. O receptor aceita ou recusa. A entrega fica a cargo do restaurante ou de uma equipe que assume a coleta. Os eventos e o recebimento são compartilhados no PostgreSQL. A operação não coleta dados de beneficiários e o aceite registra a decisão do parceiro, sem autorização sanitária pelo sistema.

## Fluxos iniciais

1. **Encontrar apoio:** consulte a rede pública por cidade, tipo de serviço ou nome. A listagem não confirma funcionamento, capacidade de recebimento ou vínculo com o LastBite.
2. **Registrar oferta:** o restaurante informa alimento, porções, horários, limite de entrega, receptor parceiro e modalidade de transporte.
3. **Confirmar a combinação:** o receptor aceita ou recusa. Quando há coleta, uma equipe convidada assume a oferta e registra a retirada.
4. **Registrar a chegada:** o receptor confirma o recebimento. Os participantes acompanham o status e o histórico compartilhado da oferta.
5. **Testar cenários:** os painéis antigos de demonstração continuam isolados e aceitam somente dados fictícios.

## MVP

1. Diretório público pesquisável por município, com mapa, filtros, fontes e limites de atualização explícitos.
2. Operação compartilhada de ofertas para parceiros convidados, com confirmação do receptor, gestão da coleta, eventos e recebimento.
3. Cenário sintético separado para demonstração dos painéis de triagem, central e rotas.

## Fora do escopo

- Cadastrar beneficiários, coletar seus dados ou decidir elegibilidade de pessoas.
- Declarar alimento seguro para consumo, garantir disponibilidade de transporte ou substituir confirmação dos parceiros.
- Abrir cadastro público de organizações sem convite e validação da Central.
- Tratar os pontos descobertos na rede pública como parceiros ou destinos da operação sem confirmação direta.

## Requisitos

- Interface em português, responsiva e navegável por teclado.
- Na rede pública, localização só após ação explícita; busca sem autocomplete e sem persistência da coordenada. No cenário de teste, a busca mantém controles para voltar ao mapa fictício de São Paulo.
- Usar exclusivamente dados sintéticos na demo do hackathon.
- IA é uma ajuda demonstrativa, nunca decisão sanitária, autorização ou substituto de profissional habilitado.
- OSRM é serviço opcional: se falhar ou exceder 4 s, estimar distância em linha reta multiplicada por 1,3, usar velocidade urbana média configurada e devolver geometria GeoJSON válida.
- Doação e parada têm conceitos distintos: `delivery_mode` da doação é `municipal_pickup | self_delivery`; `action` da parada é `pickup | dropoff`.
- Persistir instantes como PostgreSQL `TIMESTAMPTZ`/`timestamptz`; expor e comparar timestamps em UTC.
- Verificar a perecibilidade de cada doação até seu próprio horário de `dropoff`; uma rota aprovada no total não aprova todos os lotes.
- `/api/triage` precisa limitar abuso por IP ou atender exemplos fixos via cache e deve usar triagem determinística quando chave, cota ou provedor de IA falhar.
- Sem credenciais externas, a base deve instalar, testar e compilar.

## Restrições e decisões técnicas

- Next.js 16.4.6 estável, App Router, TypeScript, Tailwind, ESLint, `src/`, alias `@/*`; Node 24.13.1 e pnpm 11.20.0 observados no bootstrap.
- Drizzle + `pg` fornece acesso tipado ao PostgreSQL compartilhado. As migrações aplicadas ao ambiente da operação precisam incluir a versão 0004 antes de habilitar o piloto.
- OSRM e Gemini são opcionais; a rede pública usa tiles do OpenStreetMap e busca por cidade via Photon. Cada integração depende da disponibilidade e dos limites de seu provedor.
- Os painéis de teste mantêm um cenário fictício fixo em São Paulo; suas estimativas não descrevem a operação de Bauru.

## Premissas e pendências

- **Pendente:** aplicar e validar a migração 0004 no banco do ambiente aprovado para a operação antes de convidar organizações reais.
- **Pendente:** escolher e configurar fornecedor/modelo de triagem. O fallback determinístico deve manter a demo independente dessa decisão.
- **Pendente:** acompanhar limites, termos e disponibilidade dos provedores públicos de mapas e geocodificação.
- **Pendente:** confirmar regulamento oficial e entrega final da equipe. O documento de arquitetura contém transcrição não verificada.
- **Suposição:** velocidade urbana média inicial e parâmetros da triagem serão constantes sintéticas, documentadas e identificadas como estimativas.

## Critérios de aceite

- Um jurado consegue explorar os perfis e os fluxos de demonstração sem credenciais externas.
- Falha, timeout de 4 s ou indisponibilidade de OSRM produz estimativa local e GeoJSON válido.
- O modelo nunca confunde modo de entrega da doação com ação da parada.
- A elegibilidade temporal é validada por lote até o dropoff individual, com instantes em UTC.
- Uma falha/cota/ausência de chave de IA produz resposta determinística segura; chamadas de triagem são limitadas por IP ou cache.
- Os documentos distinguem claramente o que está implementado, planejado e pendente; `pnpm check` não depende de serviços externos.

## Recorte para submissão

A demo cobre vários lotes, três painéis, mapa Leaflet, otimização da fila e confirmação de recebimento. O cenário inicial tem seis doadores, quatro pontos e quatro lotes. O servidor pode gravar eventos no PostgreSQL e usar Gemini para classificar os dois exemplos de triagem com fallback determinístico. O roteiro e os passos manuais estão em `docs/submissao.md`.

## Manutenção

Atualizar este arquivo quando objetivo, escopo, regras de segurança ou critérios de aceite mudarem. Decisões técnicas e evidências ficam em `docs/architecture.md` e `docs/setup.md`.
