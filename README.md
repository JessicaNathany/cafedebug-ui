# Cafe Debug UI

![image](https://user-images.githubusercontent.com/11943572/234849730-c6b41618-6c13-4a87-9b5e-5b9d16ba4474.png)

<a href="README.md"><img src="https://flagcdn.com/w20/br.png" alt="Brasil" width="20" style="vertical-align: middle;" /> Português</a> | <a href="README.en-US.md"><img src="https://flagcdn.com/w20/us.png" alt="United States" width="20" style="vertical-align: middle;" /> English</a>

Este repositório é o espaço de planejamento e fundação para o esforço de modernização do Cafe Debug.

Cafe Debug é um projeto de podcast e comunidade sobre desenvolvimento de software, arquitetura de software, vida de desenvolvedor, gerenciamento de projetos e engenharia de software. O estado alvo para este repositório é um monorepo público que contém:

- o site público
- o backoffice administrativo
- a API REST .NET

## Status

O repositório está atualmente na fase de arquitetura e definição de projeto. O primeiro objetivo é documentar uma base sólida antes de estruturar o código.

## Contexto Atual

O plano de modernização é baseado nos assets públicos e repositórios atuais:

- site ao vivo: `https://cafedebug.com.br`
- frontend legado: [`JessicaNathany/cafedebug.legacy`](https://github.com/JessicaNathany/cafedebug.legacy)
- API backend: [`JessicaNathany/cafedebug-backend.api`](https://github.com/JessicaNathany/cafedebug-backend.api)

O que confirmamos dessas fontes:

- o site atual é um website ASP.NET Core legado com Bootstrap, jQuery, Owl Carousel e SCSS customizado
- a marca pública é construída em torno de um cabeçalho/rodapé escuro e acentos laranja quentes
- o backend já expõe preocupações públicas/administrativas para episódios, banners, imagens, auth, categorias, membros da equipe e usuários
- o site público é sensível ao SEO porque é orientado por conteúdo e as páginas de episódios precisam ser descobríveis

## Objetivos do Produto

- modernizar o site sem perder a identidade reconhecível do CafeDebug
- criar um aplicativo administrativo separado para episódios, banners, mídia e conteúdo relacionado
- manter o site responsivo em mobile e desktop
- suportar temas white-label para cores, logo e variações futuras da marca
- integrar com a API REST existente em vez de reconstruir o gerenciamento de conteúdo do zero
- manter SEO, analytics, testes e arquitetura limpa como preocupações de primeira classe
- manter o repositório amigável ao open-source e fácil de contribuir

## Decisão de Stack Tecnológica

| Área            | Decisão                                                                                        | Notas                                                                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Monorepo        | `pnpm` workspaces + `Turborepo`                                                                | Ótimo ajuste para os dois apps Next.js e pacotes compartilhados. A API .NET pode viver no mesmo repo sob `services/api` com seu próprio ciclo de vida. |
| Website         | `Next.js` App Router + `TypeScript`                                                            | Server Components primeiro, ISR/SSG para páginas de conteúdo, suporte SEO moderno.                                                                     |
| Admin           | `Next.js` App Router + `TypeScript`                                                            | App separado com fluxos de trabalho CRUD autenticados.                                                                                                 |
| Estilização     | `Tailwind CSS v4` + variáveis CSS                                                              | Melhor ajuste para tokens de design white-label e temas compartilhados.                                                                                |
| Componentes     | `shadcn/ui` + primitivos customizados                                                          | Usar como camada base, não como identidade visual.                                                                                                     |
| Contrato de API | `Orval` (cliente fetch)                                                                        | Gerar funções de endpoint da API tipadas e modelos a partir da saída Swagger/OpenAPI do backend.                                                       |
| Busca de dados  | `fetch` do servidor por padrão no website, `TanStack Query` em admin/fluxos pesados do cliente | Manter o site público SEO-primeiro e o admin produtividade-primeiro.                                                                                   |
| Formulários     | `React Hook Form` + `Zod`                                                                      | DX forte para formulários administrativos e validação.                                                                                                 |
| Testes          | `Vitest`, `React Testing Library`, `Playwright`, `MSW`                                         | Cobertura unitária, de componente, e2e e mock de API.                                                                                                  |
| Qualidade       | `ESLint`, `Prettier`, `Husky`, `lint-staged`, `commitlint`                                     | Bons padrões para um repo open-source.                                                                                                                 |
| Contêineres     | `Dockerfile` multi-estágio por app                                                             | Manter deployment consistente entre apps.                                                                                                              |
| Hospedagem      | Railway                                                                                        | Serviços persistentes para `web`, `admin`, API e MySQL no mesmo projeto de produção.                                                                   |

## Princípios de Arquitetura

- Páginas do site público devem ser renderizadas no servidor por padrão.
- SEO é parte da definição da rota, não uma reflexão tardia.
- O app administrativo deve otimizar para operações de conteúdo e fluxos de trabalho autenticados.
- Lógica compartilhada deve viver em pacotes, não ser copiada entre apps.
- Contratos de API devem ser gerados a partir do Swagger, não escritos à mão duas vezes.
- A identidade visual deve vir de tokens e configuração de tema, nunca de cores hardcoded espalhadas pelos componentes.
- Trabalho não trivial deve começar com uma especificação antes da implementação.

## Estrutura Alvo do Monorepo

```text
apps/
  web/                    # Site público
  admin/                  # Backoffice administrativo

packages/
  ui/                     # Shared components and primitives
  api-client/             # Generated API types + fetch client
  admin-design-tokens/    # Admin tokens and theme CSS
  web-design-tokens/      # Public-web tokens and theme CSS
  config/                 # Shared site/admin runtime config
  eslint-config/          # Shared lint config
  tsconfig/               # Shared TS config


infra/
  docker/                 # Dockerfiles e helpers de compose local
  swarm/                  # Manifestos de deploy do stack Docker
  scripts/                # Scripts de build/deploy/ops

docs/
  CONTRIBUTING.md
  design-system.md

.specs/
  README.md
  web/
  admin/

.github/
  copilot-instructions.md

AGENTS.md
README.md
```

## Formato de Pasta a Nível de App

Dentro de cada app Next.js, preferir estrutura baseada em feature com limites de domínio rigorosos:

```text
src/
  app/                    # Rotas, layouts, metadados, manipuladores de rota
  features/
    <domain>/
      components/
      hooks/
      services/
      server/
      schemas/
      types/
  lib/                    # Utilitários, adaptadores, helpers de config
```

Manter primitivos de design reutilizáveis em `packages/ui`, não duplicados em ambos os apps. Para restrições de implementação e anti-padrões, veja `.github/copilot-instructions.md`.

## Direção de Modernização do Website

O novo site deve preservar a sensação reconhecível do CafeDebug enquanto moderniza a UI:

- manter o cabeçalho/rodapé escuro e os acentos da marca laranja quente
- manter seções principais como banners, episódios mais recentes, equipe e contato/comunidade
- substituir interações pesadas de carrossel frágeis por layouts responsivos acessíveis quando possível
- melhorar espaçamento, hierarquia tipográfica e navegação mobile
- tornar a descoberta de episódios mais fácil com filtros mais fortes, cards e links internos
- preparar o layout para que banners e placements de patrocínio pareçam intencionais, não anexados

## Regras do Design System

- never hardcode visual values in feature components; use the app-specific token package from `packages/admin-design-tokens` or `packages/web-design-tokens`
- preserve the dark header/footer and warm orange accent palette unless design tokens are intentionally updated
- prefer `packages/ui` primitives before creating new feature-level components
- modernize via spacing, hierarchy, accessibility, and responsiveness while preserving brand identity

Para imposição a nível de execução e anti-padrões, use `.github/copilot-instructions.md`.
Para referências de implementação visual admin, use `.specs/admin/DESIGN_SYSTEM.md` e `.specs/admin/stitch/cafedebug-admin/*`.

## Estratégia White-Label

O suporte white-label deve ser baseado em configuração, não ramificação:

- brand tokens in the app-specific token package
- logo and site metadata in a brand config file
- Tailwind theme aliases that resolve to CSS variables
- no app component should hardcode a Cafe Debug-specific color or logo path

## Escopo do Website e Admin

### Site público

- página inicial
- listagem de episódios
- detalhes do episódio
- páginas da equipe/comunidade
- banners e placements de patrocínio
- metadados SEO, Open Graph, sitemap, robots, analytics

### Backoffice administrativo

- login/autenticação
- CRUD de episódio
- [gerenciamento de convidados e participações em episódios](docs/admin-guest-management.md)
- CRUD de banner
- gerenciamento de membros da equipe/conteúdo
- upload de imagem/mídia
- gerenciamento de categoria e conteúdo de suporte

## Estratégia de Conteúdo e API

O backend já separa controladores públicos e administrativos. Isso nos dá uma divisão limpa de frontend:

- `apps/web` consome apenas endpoints públicos
- `apps/admin` consome endpoints administrativos e fluxos autenticados
- `packages/api-client` torna-se o cliente tipado único compartilhado por ambos os apps

Como a API já expõe Swagger/OpenAPI, gere tipos de cliente a partir do contrato em vez de manter tipos de request/response manuais nos frontends.

### Contexto de Endpoint (de `.specs/admin/backend-openspec-api.json`)

Use essa divisão como limite de API padrão entre apps frontend:

- `apps/admin`: backoffice autenticado e fluxos de conta administrativa
- `apps/web`: fluxos públicos somente leitura do website

Para o catálogo de endpoints atual, veja `.specs/admin/backend-openspec-api.json`.

## Catálogo público de episódios

As rotas `/episodes` e `/episodes/[slug]` consultam a API pública no servidor. Configure `WEB_API_BASE_URL` para uma instância com suporte a paginação, slugs e créditos de convidados. Use `NEXT_PUBLIC_SITE_URL` como a origem pública dos links canônicos.

Ao sincronizar o Swagger, atualize as operações públicas de episódios e seus schemas em `.specs/admin/backend-openspec-api.json`. Execute `pnpm --filter @cafedebug/api-client run generate` e revise o diff do cliente gerado.

Acompanhe o volume, a taxa de falhas e o p95 de `durationMs` por operação usando `episode_catalog.read`. Use `traceId` para correlacionar a leitura e suas chamadas à API. Investigue falhas de conteúdo relacionado separadamente. Durante o rollout, valide o contrato no ambiente de destino antes de publicar a UI. Se for preciso reverter, restaure a versão anterior compatível da UI.

Consulte a [especificação e validação do catálogo](.specs/web/episode-catalog-api/spec.md).

## SEO e Analytics

Para o site público:

- use a API de Metadados do Next.js para título da página, descrição, Open Graph e URLs canônicas
- gere `sitemap.xml` e `robots.txt`
- adicione dados estruturados para páginas de podcast e episódio onde útil
- conecte Google Analytics ou Google Tag Manager através de configuração orientada por ambiente

Analytics devem permanecer opcionais por ambiente para que deployments locais e de preview permaneçam limpos.

## Direção de Deployment

O ambiente de pré-lançamento de produção usa o projeto Railway
`cafedebug-backend.api-railway`, no ambiente `production`:

- `web`: site público com fixtures, domínio HTTPS temporário do Railway e `NEXT_PUBLIC_SITE_URL` configurado no serviço
- `admin`: backoffice HTTPS autenticado, sem indexação e com cookies `Secure` host-only
- `cafedebug-backend.api`: API existente, preservada e usada pelo admin exclusivamente pela rede privada
- `cafedebugdb`: MySQL existente, sem domínio público ou credenciais nos frontends

Cada frontend é uma imagem Next.js standalone, multi-stage, sem volume, uma réplica em `ams` e health check em `/api/health`. Railway aguarda o CI em `main`, mantém o deploy anterior até a nova instância responder e aplica overlap/draining de 20/30 segundos.

As configurações de infraestrutura dos frontends vivem no partial `ui` em `.railway/railway.ts`. Execute `railway config plan` antes de qualquer `apply`; um plano que altere ou remova API, banco, volumes ou variáveis preservadas é inválido. O domínio `cafedebug.com.br`, integrações públicas de conteúdo, CORS da API e alterações de banco permanecem fora deste deploy.

### Executar `apps/admin` na Sua Máquina

Use esta seção quando quiser executar o app administrativo localmente como contribuidor.

#### Pré-requisitos

- Node.js `>= 22`
- pnpm `>= 12`
- uma API backend em execução acessível por `ADMIN_API_BASE_URL` (padrão `http://localhost:8080`)

#### 1. Install dependencies

From repository root:

```bash
pnpm install
```

#### 2. Criar seu arquivo de ambiente local

Da raiz do repositório:

```bash
cp .env.example .env
```

Se você executar admin diretamente no host (`pnpm --filter @cafedebug/admin dev`), também crie um arquivo env local do app:

```bash
cp apps/admin/.env.example apps/admin/.env.local
```

Por que isso é necessário:

- Docker Compose lê o `.env` da raiz.
- Next.js executado no host lê `apps/admin/.env.local` (diretório do app).

Confirme estes valores para **admin no host** (`pnpm --filter @cafedebug/admin dev`) em `apps/admin/.env.local`:

- `ADMIN_PUBLIC_URL=http://localhost:3001` (porta do servidor admin em dev)
- `ADMIN_API_BASE_URL=http://localhost:8080` (API local em HTTP)
- `ADMIN_COOKIE_DOMAIN=localhost`
- `ADMIN_COOKIE_SAMESITE=Lax`
- `ADMIN_COOKIE_SECURE=false`

Para **admin no Docker Compose**, confirme no `.env` da raiz:

- `ADMIN_PORT=3010` (porta host mapeada para o container admin)
- `ADMIN_CONTAINER_PORT=3000` (porta onde o Next.js escuta no container)
- `ADMIN_PUBLIC_URL=http://localhost:3010` (deve acompanhar `ADMIN_PORT`)
- `ADMIN_API_BASE_URL_DOCKER=http://host.docker.internal:8080`

Notas:

- Se sua API local usar HTTPS com certificado de desenvolvimento, use `pnpm --filter @cafedebug/admin dev:insecure-tls` (opt-in) ou descomente `NODE_TLS_REJECT_UNAUTHORIZED=0` em `apps/admin/.env.local` (veja `apps/admin/.env.example`).
- `ADMIN_API_BASE_URL_DOCKER` é usado apenas nas execuções Docker do admin.

#### 3. Start admin directly on host (recommended for daily coding)

From repository root:

```bash
pnpm --filter @cafedebug/admin dev
```

Abra `http://localhost:3001`.

**Notas de Plataforma:**

- **macOS/Linux/Windows:** `pnpm --filter @cafedebug/admin dev` funciona como fluxo padrão cross-platform.
- **HTTPS local com certificado de desenvolvimento:** use `pnpm --filter @cafedebug/admin dev:insecure-tls` (opt-in) ou descomente `NODE_TLS_REJECT_UNAUTHORIZED=0` em `apps/admin/.env.local` (veja `apps/admin/.env.example`).

**Por que `3001`?**

- O script do app é `next dev --port 3001` em `apps/admin/package.json`.
- `ADMIN_PORT` é usado pelo mapeamento do Docker Compose, não por esse comando do host.

#### 4. Alternativa: iniciar todos os apps no monorepo

Da raiz do repositório:

```bash
pnpm dev
```

Isso executa todos os scripts `dev` do workspace em paralelo via Turborepo.

#### 5. Executar admin no Docker (se você preferir dev local containerizado)

Da raiz do repositório:

```bash
pnpm docker:admin:config
pnpm docker:admin:dev
```

Abra `http://localhost:${ADMIN_PORT}` (padrão `http://localhost:3010`).

Para parar:

```bash
pnpm docker:admin:down
```

### Estratégia Docker Local + Produção do Admin

A estratégia Docker do app administrativo vive sob `infra/docker` e segue uma divisão dev/prod:

- `infra/docker/admin/Dockerfile`
  - estágio `dev`: desenvolvimento local com workspace montado com hot reload
  - estágio `production`: imagem de runtime imutável (`pnpm start`)
- `infra/docker/docker-compose.admin.yml`
  - fluxo de trabalho compose local apenas para admin
  - ponte de env host/container e mapeamento de porta previsível

#### Fluxo de trabalho local

1. Copiar contrato env:
   - `cp .env.example .env`
2. Validar configuração compose:
   - `pnpm docker:admin:config`
3. Iniciar container dev admin:
   - `pnpm docker:admin:dev`
4. Parar:
   - `pnpm docker:admin:down`

#### Build de sanidade de imagem de produção

- `pnpm docker:admin:build`

Este comando constrói o alvo de produção do Dockerfile multi-estágio sem executar um container.

#### Contrato de ambiente (focado em admin)

Use `.env.example` como fonte da verdade para variáveis relacionadas ao admin:

- `ADMIN_PORT` / `ADMIN_CONTAINER_PORT`: portas host/container e prevenção de colisão
- `ADMIN_PUBLIC_URL`: origem admin voltada ao navegador
- `ADMIN_API_BASE_URL`: URL da API executada no host
- `ADMIN_API_BASE_URL_DOCKER`: URL da API executada no container (padrão `host.docker.internal`)
- dicas de cookie/sessão:
  - `ADMIN_COOKIE_DOMAIN`
  - `ADMIN_COOKIE_SAMESITE`
  - `ADMIN_COOKIE_SECURE`

Expectativas dev vs prod:

- **Desenvolvimento (Compose):**
  - fonte montada + hot reload
  - instala dependências dentro do container na primeira inicialização se o volume `/app/node_modules` estiver vazio
  - servidor Next dev vincula `0.0.0.0:${ADMIN_CONTAINER_PORT}` dentro do container e é publicado em `localhost:${ADMIN_PORT}`
  - configurações de cookie locais permissivas são esperadas (geralmente `Secure=false` sobre HTTP)
- **Produção (imagem/runtime):**
  - sistema de arquivos de container imutável e comando de inicialização
  - runtime Next vincula `0.0.0.0:${PORT}` (padrão 3000), sem montagem de bind de fonte
  - configurações de cookie devem ser enrijecidas para deployments HTTPS (`Secure=true`, `SameSite` apropriado, alinhamento de domínio/caminho)
  - ambiente de runtime deve ser injetado pela plataforma de deployment, não assado em camadas de imagem

## Geração de Código e Coordenação Multi-Agente

Este projeto deve ser amigável à IA sem se tornar dependente de IA.

1. [AGENTS.md](./AGENTS.md) define governança, ciclo de vida e regras de handoff.
2. [.github/copilot-instructions.md](./.github/copilot-instructions.md) define restrições de codificação executáveis.
3. [.specs/README.md](./.specs/README.md) define o fluxo de trabalho orientado por spec e entregáveis necessários.

## Portões de Validação (Raiz + CI)

`Validation Gates` é o único check obrigatório de `main`. Ele roda em pull requests e em
`main`, possui apenas permissão de leitura e cancela somente execuções de pull request que foram
substituídas; uma validação de `main` em andamento nunca é cancelada, para que Railway Wait for
CI possa decidir o deploy.

Use estes comandos locais para espelhar a validação de aplicações:

- `pnpm ci:web:build`, `pnpm ci:web:test` e `pnpm ci:web:validate` → build, testes, lint e typecheck do site
- `pnpm ci:admin:build`, `pnpm ci:admin:test` e `pnpm ci:admin:validate` → build, testes, lint e typecheck do backoffice
- `pnpm ci:validation` → sequência do site seguida da sequência do backoffice
- `pnpm docker:web:smoke` → cria, inicia e verifica a imagem standalone do site, incluindo health, cache, sitemap e robots
- `pnpm docker:admin:build` → valida a imagem de produção do backoffice

Há dois fluxos operacionais protegidos e sem poder de deploy:

- `Railway IaC Plan` roda somente em alterações selecionadas de `main` ou por execução manual,
  usa um `RAILWAY_TOKEN` com escopo do projeto no ambiente GitHub `production`, cria um artefato
  de plano redigido por 14 dias e falha diante de diagnóstico, destruição ou remoção. Ele nunca
  executa `apply`, redeploy ou alteração de variáveis.
- `Production Smoke` só pode ser executado manualmente no mesmo ambiente e não recebe credencial
  Railway. Depois dos domínios temporários existirem, ele usa `WEB_BASE_URL`, `ADMIN_BASE_URL` e
  `API_PUBLIC_BASE_URL` para verificar saúde, cache, sitemap, robots, canonical e readiness.

A proprietária do repositório deve criar o ambiente GitHub `production` (somente branch `main`,
revisora Jessica, segredo `RAILWAY_TOKEN` e as três variáveis de URL) e a ruleset `protect-main`:
pull request, uma aprovação atual, conversas resolvidas, branch atualizada e o check
`application-gate`, sem force-push, deleção ou bypass. Fluxos de PR usam `pull_request`, nunca
`pull_request_target` e nunca recebem segredos.

## Plano Faseado

1. Fundação
   - finalizar estrutura do repo
   - estruturar raiz do monorepo
   - criar pacotes compartilhados de lint, TypeScript e tokens de design

2. Admin V1
   - implementar login, CRUD de episódios, CRUD de banners, upload de mídia
   - integrar endpoints de API autenticados

3. Website V1
   - implementar shell, página inicial, listagem de episódio, detalhe do episódio, SEO, analytics
   - integrar endpoints de API públicos

4. Consolidação da Plataforma
   - mover ou espelhar o backend para `services/api`
   - finalizar fluxo de deployment e CI/CD compartilhado

5. Enrijecimento de Produção
   - testes, observabilidade, passes de performance e automação de deployment

## Referências

- site ao vivo: `https://cafedebug.com.br`
- repo legado: `https://github.com/JessicaNathany/cafedebug.legacy`
- repo backend: `https://github.com/JessicaNathany/cafedebug-backend.api`

### Railway UI ownership

The named IaC partial `ui` manages only `web` and `admin`; the existing API, MySQL, volumes, and backend variables are external. Both sources explicitly track `main`. Use Railway CLI 5.71.0 and SDK 3.16.0. Run `pnpm ci:iac` for the compiled ownership boundary and fail-closed plan tests. The protected trusted-main workflow rejects changes outside those frontends and publishes only allowlisted review metadata. Ownership transfers and apply remain operator steps.

See [.railway/README.md](.railway/README.md) for ownership inspection, migration and rollback, and [Jessica’s deployment checklist](docs/railway-deployment-handoff.md) for GitHub/Railway variables and production acceptance. Earlier full-project plan evidence does not validate this partial; live planning remains pending until authentication is restored.
