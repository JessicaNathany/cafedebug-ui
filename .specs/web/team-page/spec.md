# Spec: Team Page

| Field | Value |
| --- | --- |
| **Status** | `Approved for implementation` |
| **Route** | `/team` |
| **Domain** | `web/team` |
| **Change class** | `Visual web` |
| **Design source** | `cafedebug.pen`; Team page nodes `n4YNV` (dark) and `a0eA8` (light), plus profile card `e3Drx` |

## Objective

Criar a página **Time** no website público para listar quem trabalha no projeto e, em uma seção separada, os contribuidores do GitHub (mockados nesta fase).

## Scope

- Ativar o item `Time` no menu superior com destino `/team`.
- Implementar página em `apps/web/src/app/(beta)/team/page.tsx` como rota fina.
- Implementar UI em `apps/web/src/features/team/*`.
- Carregar a seção `Team members` a partir do backend em `GET /api/v1/public/team-members`.
- Exibir duas seções:
  1. `Team members` (membros do projeto).
  2. `GitHub contributors` (mock local, sem integração real).
- Suportar temas claro/escuro com tokens existentes.

## Non-goals

- Integração real com GitHub API nesta entrega.
- Alterações de backend, auth, ou persistência.
- Mudanças no sistema de tradução nesta entrega (apenas textos preparados para futura internacionalização).

## Functional requirements

1. `/team` deve reutilizar layout `(beta)` existente (Header/Footer compartilhados).
2. O `main` deve conter:
   - Intro com eyebrow, `h1` e descrição.
   - Seções com título, descrição e contador alinhado ao tamanho da lista.
   - Grid responsivo de cards de perfil.
3. Cada card deve conter:
   - avatar circular (mock),
   - nome,
   - papel/função,
   - bio curta,
   - links sociais acessíveis.
4. Dados de `Team members` devem vir do endpoint backend e ser mapeados para o formato visual da feature.
5. Seção `GitHub contributors` permanece fixture local tipada nesta fase.
5. Sitemap deve incluir `/team`.

## Acceptance criteria

- AC-01: `Time` do menu superior navega para `/team`.
- AC-02: Rota `/team` é fina e delega para feature.
- AC-03: Página renderiza duas seções separadas (membros do projeto via backend e contribuidores GitHub mock).
- AC-04: Sem cores hardcoded; apenas tokens/classes semânticas.
- AC-05: Serviço consome o endpoint público (`/api/v1/public/team-members`) e trata erro de backend explicitamente.
- AC-06: Lint, typecheck e testes do app web passam.
