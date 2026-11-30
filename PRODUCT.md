# LastBite — MVP do hackathon

## Problema e objetivo

Estabelecimentos geram excedentes perecíveis enquanto cozinhas comunitárias, abrigos e pontos de atendimento precisam de alimentos. LastBite demonstra como registrar ofertas sintéticas, aproximá-las de necessidades simuladas e organizar uma distribuição com prazo limitado.

## Público e papéis

- **Doador:** registra uma oferta e recebe o resultado da triagem demonstrativa.
- **Central logística:** revisa ofertas e solicita uma sugestão de pareamento e rota.
- **Ponto de distribuição:** acompanha paradas e registra o recebimento demonstrativo.
- **Jurado:** navega pela demo sem login bloqueante e pode alternar perfis de demonstração.

A apresentação pública pode introduzir o contexto do desperdício alimentar com fontes oficiais, deixando claro que estatísticas globais/nacionais não são resultados medidos pela simulação.

Todos os nomes, quantidades, endereços, coordenadas e contatos da demo são fictícios. A aplicação não deve receber dados reais de beneficiários. A localização atual é opcional, depende de permissão explícita do navegador e serve apenas para centralizar o mapa; não é salva pelo LastBite. O navegador solicita ao OpenStreetMap os tiles da área exibida, e a busca manual envia o nome da cidade ao Photon.

## Fluxos iniciais

1. **Registrar excedente:** o doador informa descrição, porções, horário de preparo e modalidade; recebe uma classificação demonstrativa com justificativa e janela estimada.
2. **Montar distribuição:** a central combina ofertas e demanda sintética; solicita uma rota e vê paradas, duração estimada, distância e estado da janela de cada lote. O mapa pode ser recentralizado na localização atual após ação explícita e permissão do navegador, ou em uma cidade pesquisada. A coordenada da pessoa fica somente na memória da tela e não é persistida no LastBite.
3. **Confirmar recebimento:** o ponto de distribuição visualiza sua parada e registra a conclusão simulada.
4. **Avaliar a demo:** o jurado troca de perfil e encontra dados de exemplo, estados vazios e explicações sobre estimativas.

## MVP

1. Dashboard de demonstração com indicadores logísticos e pontos/rotas sintéticos.
2. Cadastro de excedente e triagem com IA opcional, validação da resposta e fallback determinístico.
3. Pareamento simples de oferta e demanda e sugestão de rota com fallback local.
4. Painéis de doador e distribuição com estados explícitos e confirmação simulada.

## Fora do escopo

- Operar redistribuição real ou declarar alimento seguro para consumo.
- Login obrigatório, gestão real de organizações ou dados pessoais de beneficiários.
- Publicar a demo, provisionar provedores, comprar serviços ou aplicar migrações remotas.
- Implementar funcionalidades futuras além da base técnica nesta etapa de bootstrap.

## Requisitos

- Interface em português, responsiva e navegável por teclado.
- Localização somente após ação explícita; busca de cidades sem autocomplete, com resultados navegáveis e retorno ao cenário fictício quando a localização ou o provedor de busca não estiver disponível.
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
- Supabase é o destino PostgreSQL planejado; Drizzle + `pg` fornece acesso tipado via conexão PostgreSQL. Não há projeto/URL de banco configurado.
- OSRM, modelo de IA, mapas e deploy são integrações planejadas e permanecem indisponíveis até configuração e validação próprias.
- Suposição reversível: a demo inicial usa cenário fictício fixo em São Paulo; calibrar os parâmetros de estimativa antes de qualquer uso externo.

## Premissas e pendências

- **Pendente:** confirmar variáveis e projeto Supabase de desenvolvimento; não há credenciais nem permissão para criar/aplicar um banco remoto.
- **Pendente:** escolher e configurar fornecedor/modelo de triagem. O fallback determinístico deve manter a demo independente dessa decisão.
- **Pendente:** escolher/adicionar limites e parâmetros públicos de geocodificação/tiles e confirmar acessibilidade/termos dos provedores.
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
