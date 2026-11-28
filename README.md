# LastBite

MVP de hackathon para demonstrar redistribuição logística de excedentes alimentares com dados inteiramente sintéticos.

## Executar localmente

```bash
pnpm install
pnpm dev
```

Abra `http://localhost:3000`. Avalie uma oferta, planeje a rota na Central logística e confirme no painel de Recebimento. Escolha o cenário de registro incompleto para ver a recusa. Recarregar a página reinicia a simulação.

A demo roda sem credenciais. Quando o OSRM está indisponível, usa estimativa local. O estado da simulação fica na página de cada jurado.

## Verificações

```bash
pnpm check
pnpm db:generate
```

`pnpm db:generate` gera SQL sem conectar a um banco. `pnpm db:migrate` exige uma conexão PostgreSQL configurada e revisada.

## Documentação

- Escopo e critérios: [PRODUCT.md](PRODUCT.md)
- Arquitetura e dados: [docs/architecture.md](docs/architecture.md)
- Preparação local: [docs/onboarding.md](docs/onboarding.md)
- Qualidade e limites: [docs/quality.md](docs/quality.md)
- Evidências do bootstrap: [docs/setup.md](docs/setup.md)
- Texto, roteiro e checklist de entrega: [docs/submissao.md](docs/submissao.md)
- Referência consolidada da proposta: [arquitetura_pipeline_mvp_completo.md](arquitetura_pipeline_mvp_completo.md)

O material sanitário e o regulamento transcritos na referência não foram verificados. Esta demo não oferece orientação sanitária nem valida alimento para consumo ou distribuição real.
