# Tasks: Team Page

## Phase 1 — Route and navigation

- [x] Criar `app/(beta)/team/page.tsx` como rota fina.
- [x] Ativar `Time` no menu superior para `/team`.
- [x] Ativar `Time` no footer para `/team`.
- [x] Adicionar `/team` ao sitemap.

## Phase 2 — Feature implementation

- [x] Criar `features/team` com `components`, `server`, `services`, `types`, `mock` e `metadata`.
- [x] Implementar layout da página com duas seções:
  - `Team members` (backend),
  - `GitHub contributors` (mock).
- [x] Implementar card de perfil com foco em paridade de tema claro/escuro usando tokens.

## Phase 3 — Data integration

- [x] Integrar `GET /api/v1/public/team-members` no serviço da feature.
- [x] Mapear payload backend (`name`, `bio`, `podcastRole`, `jobTitle`, `gitHubUrl`, `linkedInUrl`, `profilePhotoUrl`, `isActive`) para o modelo de apresentação.
- [x] Manter contributors GitHub como fixture local até integração dedicada.

## Phase 4 — Validation

- [x] Atualizar testes de header/footer para o link de `Time`.
- [x] Adicionar testes focados da feature `team`.
- [ ] Executar `pnpm --filter @cafedebug/web run lint`.
- [ ] Executar `pnpm --filter @cafedebug/web run typecheck`.
- [ ] Executar `pnpm --filter @cafedebug/web run test`.
