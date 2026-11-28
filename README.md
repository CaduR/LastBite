# LastBite

Projeto da trilha **Logística & automação** do Hack Brasil 2026. O LastBite simula a redistribuição de excedentes alimentares, da avaliação de uma oferta à confirmação de recebimento.

## Executar localmente

Use Node.js 24 e pnpm 11.20.0. Instale as dependências e inicie o servidor:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Abra `http://localhost:3000` e navegue entre **Doador**, **Central logística** e **Recebimento**. Cadastre uma ou mais ofertas, selecione um lote na fila, confira o traçado e confirme a entrega. Escolha o cenário de registro incompleto para ver a recusa. Use **Reiniciar demonstração** para limpar o cenário da aba.

A demo roda sem credenciais. Quando o OSRM falha ou passa de quatro segundos, a Central logística exibe uma estimativa local. O estado da simulação fica na página de cada jurado.

Para gravar os eventos da demo no PostgreSQL, configure `DATABASE_URL` em um banco isolado e aplique a migração com `pnpm db:migrate` antes de ativar a variável na hospedagem. Para ativar a reformulação opcional da justificativa da triagem, configure `GEMINI_API_KEY` e `GEMINI_MODEL` no servidor.

## Publicar na Vercel

Importe o repositório como um projeto Next.js. Use a raiz do repositório e o comando de build `pnpm build`. A demo funciona com as variáveis de ambiente em branco. [Guia de deploy da Vercel](https://vercel.com/docs/git)

## Verificações

```bash
pnpm check
```

O comando verifica lint, tipos e testes, depois gera o build de produção.

## Documentação

- Escopo e critérios: [PRODUCT.md](PRODUCT.md)
- Arquitetura e dados: [docs/architecture.md](docs/architecture.md)
- Preparação local: [docs/onboarding.md](docs/onboarding.md)
- Qualidade e limites: [docs/quality.md](docs/quality.md)
- Evidências do bootstrap: [docs/setup.md](docs/setup.md)
- Texto, roteiro e checklist de entrega: [docs/submissao.md](docs/submissao.md)
- Referência consolidada da proposta: [arquitetura_pipeline_mvp_completo.md](arquitetura_pipeline_mvp_completo.md)

Todos os dados e resultados de triagem são fictícios e servem apenas à simulação logística.
