# LastBite

Projeto da trilha **Logística & automação** do Hack Brasil 2026. O LastBite simula a redistribuição de excedentes alimentares, da avaliação de uma oferta à confirmação de recebimento.

[Abrir a demo pública do LastBite](https://lastbite-roan.vercel.app)

## Executar localmente

Use Node.js 24 e pnpm 11.20.0. Instale as dependências e inicie o servidor:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Abra `http://localhost:3000` e escolha **Carregar cenário de demonstração** para criar quatro lotes. A **Central logística** mostra seis doadores e quatro pontos no mapa. Use **Otimizar fila por vencimento** para planejar as rotas, selecione um lote e confirme a entrega em **Recebimento**. No **Doador**, use o cenário de registro incompleto para ver a recusa. **Reiniciar demonstração** cria um cenário novo com os quatro lotes.

A demo roda sem credenciais. Quando o OSRM falha ou passa de quatro segundos, a Central logística exibe uma estimativa local. O estado da simulação fica na página de cada jurado.

Para gravar os eventos da demo no PostgreSQL, configure `DATABASE_URL` em um banco isolado e aplique as migrações com `pnpm db:migrate` antes de ativar a variável na hospedagem. Para ativar a classificação estruturada opcional dos dois exemplos de triagem, configure `GEMINI_API_KEY` e `GEMINI_MODEL` no servidor.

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
