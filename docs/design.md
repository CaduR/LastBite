# Direção visual e acessibilidade

## Direção

Demo operacional em português, com foco em leitura rápida pelos jurados: mapa e indicadores logísticos no dashboard; perfis de doador, central e ponto de distribuição; status de ofertas, paradas e prazos apresentados junto de texto explicativo. Interface limpa e responsiva, com destaque para prazo e estado sem depender apenas de cor.

Isso é uma direção reversível derivada da arquitetura proposta, não um catálogo de telas implementado. A UI atual é somente uma página mínima em português que identifica o projeto e avisa que os fluxos vêm depois.

## Acessibilidade

- Usar HTML semântico, foco visível, navegação por teclado e rótulos associados aos campos.
- Exibir validação, carregamento, sucesso, erro e fallback de serviço em texto próximo da ação.
- Manter contraste suficiente e não usar cor como único indicador de risco/estado.
- Respeitar movimento reduzido e garantir resumo textual equivalente para mapa e rota.
- Em telas estreitas, priorizar tarefas e prazos antes do mapa; evitar depender de interação exclusiva no mapa.
