# Qualidade, segurança e harness

## Portões locais

`pnpm check` executa ESLint Next/TypeScript, typegen + `tsc`, regras assíncronas tipadas, self-check das regras locais, Vitest e build. `pnpm db:generate` valida geração de SQL sem conexão; `db:migrate` é deliberadamente separado e nunca faz parte do build/check.

## Segurança e demo

- Dados de demonstração exclusivamente sintéticos; validar toda entrada, resposta de IA e resposta HTTP externa com Zod.
- Sem autenticação bloqueante, ainda assim limitar `/api/triage` por IP ou cachear os exemplos predefinidos. Fallback determinístico é necessário para chave ausente, cota ou falha do provedor.
- Não logar payloads completos, segredos, URLs de banco ou dados pessoais. `pino` remove campos estruturados sensíveis, mas não detecta segredo escrito em texto livre.
- O assistente de triagem não concede elegibilidade real nem substitui responsável técnico/profissional sanitário.
- Conferir janela de cada doação no horário de sua parada de entrega; persistir instantes PostgreSQL como `TIMESTAMPTZ`.
- Revisão de segurança reutilizável: prompt [13 do toolkit](https://github.com/soumatheusgomes/vibe-coding-toolkit/blob/7ef68dd7b00ddfc5cd464458855e4ab66dd2128f/docs/prompts/13-security-review.md). Invocação: revisão somente leitura do repositório ou de uma faixa de diff explicitada, report privado fora deste repositório, sem instalar scanners, corrigir código ou acessar sistemas externos automaticamente. Atualizar a origem ao adotar uma nova revisão do toolkit.

## Melhoria do harness

Modo adotado: adaptação nativa pequena e orientada a evidências, inspirada em Harness2; não instala nem executa o framework oficial. Para mudanças relevantes em instruções, recuperar `PRODUCT.md`, este guia e `docs/setup.md`, verificar comandos reais e registrar se a observação foi feita no cliente ou apenas em contexto novo. Comparações maiores usam casos sintéticos descartáveis do guia de avaliação; sem falha observada, não modificar instruções funcionais.

Procedimento reutilizável: definir comportamento esperado e arquivos graváveis; executar em cópia descartável; inspecionar ações e diff; rodar o mesmo avaliador independentemente; registrar pass/fail/not run e limites. Sem comparar resultados do harness neste bootstrap, não se afirma melhora de agente.

## Evidências pendentes

Registrar em `docs/setup.md` a execução dos portões, `skills list`, query Context7, smoke de retrieval/instruções e geração do grafo. A presença de um arquivo ou conexão configurada não comprova uso bem-sucedido.
