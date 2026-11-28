# LastBite

Projeto da trilha **Logística & automação** do Hack Brasil 2026. O LastBite simula a redistribuição de excedentes alimentares, da avaliação de uma oferta à confirmação de recebimento.

[Abrir a demo pública do LastBite](https://lastbite-roan.vercel.app)

## Por que o LastBite

A estratégia brasileira de redução de perdas e desperdício incentiva a redistribuição de alimentos e a articulação de bancos e redes de alimentos. Na página do MDS, dados do PNUMA para 2022 atribuem 28% do desperdício global a serviços de alimentação. Esse número contextualiza o problema; não é uma medição nem um resultado do LastBite. [Fonte: MDS — Redução de Perdas e Desperdício de Alimentos](https://www.gov.br/mds/pt-br/acoes-e-programas/promocao-da-alimentacao-adequada-e-saudavel/reducao-de-perdas-e-desperdicio-de-alimentos)

O LastBite demonstra como coordenar oferta, demanda e janela de entrega. A aplicação não opera doações reais: empresas, ONGs, ofertas, coordenadas e indicadores do cenário são fictícios.

## Executar localmente

Use Node.js 24 e pnpm 11.20.0. Instale as dependências e inicie o servidor:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Abra `http://localhost:3000`. Na landing, escolha **Entrar na plataforma** e entre como jurado para acessar a Central sem cadastro. Use **Carregar cenário de demonstração** para criar quatro lotes. A Central logística mostra seis doadores e quatro pontos no mapa. Use **Otimizar fila por vencimento** para planejar as rotas, selecione um lote e confirme a entrega em **ONG / recebimento**. Em **Empresa doadora**, use o exemplo impróprio para ver a recusa demonstrativa. **Reiniciar demonstração** cria um cenário novo com os quatro lotes.

A demo roda sem credenciais. Quando o OSRM falha ou passa de quatro segundos, a Central logística exibe uma estimativa local. O estado da simulação fica na página de cada jurado.

Para gravar os eventos da demo no PostgreSQL, configure `DATABASE_URL` e `DATABASE_SSL_CA_BASE64` no servidor, e aplique as migrações com `pnpm db:migrate`. O script `scripts/connect-supabase.ps1` configura a conexão do projeto conectado na Vercel e exige a senha do banco no terminal. Nunca publique a senha nem grave credenciais no repositório. Para ativar a classificação estruturada opcional dos exemplos fixos de triagem, configure `GEMINI_API_KEY` e `GEMINI_MODEL` no servidor.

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
