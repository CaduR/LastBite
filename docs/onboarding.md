# Preparação local

## Requisitos observados

- Node.js 24.13.1 (Next.js requer pelo menos 20.9).
- pnpm 11.20.0; mantenha pnpm como gerenciador e atualize apenas pela tarefa responsável por versões.

## Primeiro uso

1. `pnpm install`
2. `pnpm dev`
3. Acesse `http://localhost:3000`.
4. Antes de alterar Next.js, leia a instrução em `AGENTS.md` e a documentação da versão instalada em `node_modules/next/dist/docs/`.

## Integrações

Não há credenciais configuradas. Copie os nomes de `DATABASE_URL`, `DATABASE_URL_UNPOOLED` e `LOG_LEVEL` de `.env.example` para um `.env.local ignorado apenas quando houver valores autorizados. Supabase, IA e serviços externos continuam opcionais no bootstrap. Não rode `db:migrate` sem identificar e revisar o banco destino. Nunca coloque segredos em variáveis `NEXT_PUBLIC_*`.

## Comandos úteis

- `pnpm check`: lint, geração de tipos de rotas, TypeScript, lint tipado, self-check, testes e build.
- `pnpm db:generate`: inspecionar SQL após haver schema.
- `pnpm db:migrate`: aplica migrações no banco indicado; exige revisão e alvo autorizado.
