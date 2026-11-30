# Direção visual e acessibilidade

## Direção

Demo operacional em português, com foco em leitura rápida pelos jurados: mapa e indicadores logísticos no dashboard; perfis de doador, central e ponto de distribuição; status de ofertas, paradas e prazos apresentados junto de texto explicativo. Interface limpa e responsiva, com destaque para prazo e estado sem depender apenas de cor.

A navegação mantém as três áreas visíveis. A Central reúne indicadores, lotes e mapa Leaflet. O Doador traz exemplos preenchíveis e o Recebimento mostra chegadas e estoque confirmado.

## Acessibilidade

- Usar HTML semântico, foco visível, navegação por teclado e rótulos associados aos campos.
- Exibir validação, carregamento, sucesso, erro e fallback de serviço em texto próximo da ação.
- Manter contraste suficiente e não usar cor como único indicador de risco/estado.
- Respeitar movimento reduzido e garantir resumo textual equivalente para mapa e rota.
- Em telas estreitas, priorizar tarefas e prazos antes do mapa; evitar depender de interação exclusiva no mapa.
- Solicitar a localização do navegador somente depois de a pessoa acionar o controle; informar que a coordenada não é salva pelo LastBite e que o serviço de mapas recebe solicitações dos tiles visíveis.
- A busca por cidade é manual, sem autocomplete; seus resultados aparecem como botões acessíveis, com estado de carregamento/erro e uma ação para voltar ao cenário demonstrativo.
- Fornecer link para pular ao conteúdo principal, atalhos acessíveis nas larguras móveis, feedback de pressionamento e alvos de toque confortáveis.
